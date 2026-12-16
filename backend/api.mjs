// The site's API, dispatched by worker.mjs for every /api/* request.
// Paths are the fixed ones the plan's backend contract names: Google sign-in
// only (sessions in D1), the Pro-gated 365-day archive, the /api/pay/ routes
// (Waffo Pancake: checkout, return, webhook, plan and status routes — every
// checkout route answers 503 payments_not_connected until it is connected),
// the contact form store
// and the analytics event sink. No second auth method, no second pay path.

import { PLANS } from "./pricing.mjs";
import {
  createCheckoutSession,
  createPortalSession,
  paymentMode,
  productIds,
  verifyWebhookEvent,
} from "./waffo.mjs";

const SESSION_COOKIE = "shipsite_session";
const SESSION_DAYS = 30;
const ENTRY_TYPES = ["capcut_template", "vn_code", "prompt", "bio"];

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

function text(value) {
  return String(value ?? "");
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Hex(key, value) {
  const cryptoKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(value));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(bytes = 24) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function parseCookies(request) {
  const out = {};
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > -1) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

const sessionCookie = (token) =>
  `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
const clearSessionCookie = () =>
  `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

function googleReady(env) {
  return Boolean(text(env.GOOGLE_CLIENT_ID) && text(env.GOOGLE_CLIENT_SECRET));
}

function paymentsConnected(env) {
  return Boolean(text(env.PAYMENT_SECRET_KEY));
}

async function dbFirst(env, sql, params = []) {
  return (await env.DB.prepare(sql).bind(...params).first()) ?? null;
}

async function dbAll(env, sql, params = []) {
  return (await env.DB.prepare(sql).bind(...params).all()).results ?? [];
}

async function dbRun(env, sql, params = []) {
  return env.DB.prepare(sql).bind(...params).run();
}

// --- sessions ---------------------------------------------------------------

async function createSession(env, user) {
  const token = randomToken();
  const id = await sha256Hex(token);
  await dbRun(
    env,
    `INSERT INTO sessions (id, email, name, picture, google_sub, expires_at)
     VALUES (?1, ?2, ?3, ?4, ?5, datetime('now', '+${SESSION_DAYS} days'))`,
    [id, user.email, user.name ?? null, user.picture ?? null, user.sub ?? null]
  );
  return token;
}

async function getSession(request, env) {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;
  return dbFirst(
    env,
    `SELECT id, email FROM sessions WHERE id = ?1 AND expires_at > datetime('now')`,
    [await sha256Hex(token)]
  );
}

async function activeSubscription(env, email) {
  return dbFirst(
    env,
    `SELECT tier, status, current_period_end FROM subscriptions
     WHERE email = ?1 AND status = 'active'
     ORDER BY current_period_end DESC LIMIT 1`,
    [email]
  );
}

// --- auth routes ------------------------------------------------------------

function authConfig(env) {
  return json({ sign_in_ready: googleReady(env) });
}

function wantsHtml(request) {
  const accept = request.headers.get("Accept") ?? "";
  return accept.includes("text/html");
}

async function googleStart(request, env) {
  if (!googleReady(env)) {
    // A browser never gets a raw error body: send it to the site's own
    // "sign-in is not set up yet" page. API callers keep the JSON answer.
    if (wantsHtml(request)) {
      return new Response(null, {
        status: 302,
        headers: { Location: "/sign-in-required/", "Cache-Control": "no-store" },
      });
    }
    return json({ error: "google_auth_not_configured" }, 409);
  }
  const state = randomToken(16);
  await dbRun(env, `INSERT INTO auth_states (state, expires_at) VALUES (?1, datetime('now', '+10 minutes'))`, [state]);
  const redirectUri = `${requestOrigin(request)}/api/auth/google/callback`;
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.searchParams.set("client_id", text(env.GOOGLE_CLIENT_ID));
  auth.searchParams.set("redirect_uri", redirectUri);
  auth.searchParams.set("response_type", "code");
  auth.searchParams.set("scope", "openid email profile");
  auth.searchParams.set("state", state);
  auth.searchParams.set("prompt", "select_account");
  return new Response(null, { status: 302, headers: { Location: auth.toString(), "Cache-Control": "no-store" } });
}

async function googleCallback(request, env) {
  if (!googleReady(env)) return json({ error: "google_auth_not_configured" }, 409);
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return json({ error: "oauth_invalid_request" }, 400);
  const stored = await dbFirst(env, `SELECT state FROM auth_states WHERE state = ?1 AND expires_at > datetime('now')`, [state]);
  if (!stored) return json({ error: "oauth_state_invalid" }, 400);
  await dbRun(env, `DELETE FROM auth_states WHERE state = ?1`, [state]);

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: text(env.GOOGLE_CLIENT_ID),
      client_secret: text(env.GOOGLE_CLIENT_SECRET),
      code,
      grant_type: "authorization_code",
      redirect_uri: `${requestOrigin(request)}/api/auth/google/callback`,
    }).toString(),
  });
  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) return json({ error: "oauth_exchange_failed" }, 502);
  const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await profileRes.json();
  if (!profileRes.ok || !profile.email) return json({ error: "oauth_profile_failed" }, 502);
  const token = await createSession(env, {
    email: profile.email,
    name: profile.name,
    picture: profile.picture,
    sub: profile.sub,
  });
  // Free first: the account page is not on the site yet, so a fresh session
  // lands on the home page. It returns to the account page when sign-in and
  // that page turn on together.
  return new Response(null, {
    status: 302,
    headers: { Location: "/", "Set-Cookie": sessionCookie(token), "Cache-Control": "no-store" },
  });
}

async function authMe(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ signed_in: false });
  const plan = await activeSubscription(env, session.email);
  return json({
    signed_in: true,
    email: session.email,
    plan: plan ? { tier: plan.tier, status: plan.status, current_period_end: plan.current_period_end } : null,
  });
}

async function authLogout(request, env) {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (token) await dbRun(env, `DELETE FROM sessions WHERE id = ?1`, [await sha256Hex(token)]);
  return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
}

// --- the Pro archive ---------------------------------------------------------

const archiveHits = new Map();
function archiveRateLimited(key) {
  const now = Date.now();
  const hits = (archiveHits.get(key) ?? []).filter((t) => now - t < 60000);
  hits.push(now);
  archiveHits.set(key, hits);
  if (archiveHits.size > 5000) archiveHits.clear();
  return hits.length > 60;
}

async function archiveEntries(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ error: "auth_required", detail: "sign in to browse the archive" }, 401);
  if (archiveRateLimited(session.id)) return json({ error: "rate_limited", detail: "too many requests, slow down" }, 429);
  if (!paymentsConnected(env)) {
    return json(
      { error: "payments_not_connected", detail: "checkout and entitlements cannot be checked until the owner connects the payment platform" },
      503
    );
  }
  const plan = await activeSubscription(env, session.email);
  if (!plan) return json({ error: "pro_required", detail: "the 365-day archive is part of Pro" }, 402);

  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  if (type && !ENTRY_TYPES.includes(type)) return json({ error: "bad_request", detail: `type must be one of ${ENTRY_TYPES.join(", ")}` }, 400);
  const clamp = (raw, def, lo, hi) => {
    const n = Number.parseInt(raw ?? "", 10);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
  };
  const olderThanDays = clamp(url.searchParams.get("older_than_days"), 7, 0, 365);
  const limit = clamp(url.searchParams.get("limit"), 100, 1, 500);
  const offset = clamp(url.searchParams.get("offset"), 0, 0, 1_000_000);

  const where = [`verified_date <= date('now', ?1)`, `verified_date >= date('now', '-365 days')`];
  const params = [`-${olderThanDays} days`];
  if (type) {
    where.push(`type = ?2`);
    params.push(type);
  }
  const rows = await dbAll(
    env,
    `SELECT id, type, title, source_url, verified_date, status, usage_count, duration_seconds, notes
     FROM verified_entries WHERE ${where.join(" AND ")}
     ORDER BY verified_date DESC, id ASC LIMIT ${limit + 1} OFFSET ${offset}`,
    params
  );
  const hasMore = rows.length > limit;
  return json({ entries: rows.slice(0, limit), count: Math.min(rows.length, limit), has_more: hasMore });
}

// --- payments ----------------------------------------------------------------

// The absolute origin of this request — checkout success/return URLs must be
// absolute. Cloudflare's request URL already carries the public host; the
// forwarded headers win when a proxy rewrites it.
function requestOrigin(request) {
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return "";
  }
  const host = text(request.headers.get("X-Forwarded-Host")) || url.host;
  const proto = text(request.headers.get("X-Forwarded-Proto")) || url.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

// Server-side funnel events (selling-funnel contract, experiment meas-paywall-events-20261216): written where the
// server itself knows the fact — a checkout session opened, a verified webhook granted a paid plan — so the
// measurement does not depend on the visitor's browser reporting it. Never breaks the request it rides on.
async function recordEvent(env, name, path, props = {}) {
  try {
    await dbRun(
      env,
      `INSERT INTO shipsite_events (id, name, path, props, sid) VALUES (?1, ?2, ?3, ?4, NULL)`,
      ["evt_" + randomToken(8), name, path, JSON.stringify(props)]
    );
  } catch {
    // The event log is measurement only; a failed write must not fail the checkout or webhook.
  }
}

async function payCheckout(request, env) {
  if (!paymentsConnected(env)) return json({ error: "payments_not_connected", detail: "checkout opens once the owner connects the payment platform" }, 503);
  const plan = new URL(request.url).searchParams.get("plan") ?? "";
  const productId = productIds(env)[plan];
  if (!productId) return json({ error: "unknown_plan", detail: `plan must be pro or pro-annual` }, 400);
  const origin = requestOrigin(request);
  let session;
  try {
    session = await createCheckoutSession(env, {
      productId,
      currency: "USD",
      successUrl: `${origin}/api/pay/return`,
      metadata: {
        shipsite_tier_id: plan,
        shipsite_project_id: text(env.SHIPSITE_PROJECT_ID),
      },
    });
  } catch (err) {
    return json(
      { error: "checkout_upstream_failed", detail: String(err?.message ?? err) },
      502
    );
  }
  const query = new URL(request.url).searchParams;
  await recordEvent(env, "checkout_started", "/api/pay/checkout", {
    plan_id: plan,
    offer_id: query.get("offer") || plan,
    order_id: text(session?.sessionId) || null,
    provider: "waffo",
    ...(query.get("variant") ? { variant: query.get("variant") } : {}),
    ...(query.get("moment") ? { moment: query.get("moment") } : {}),
    ...(query.get("sfr") ? { sfr: query.get("sfr") } : {}),
  });
  const checkoutUrl = text(session?.checkoutUrl ?? session?.url);
  if (!checkoutUrl) return json({ error: "checkout_upstream_failed", detail: "the payment platform returned no checkout url" }, 502);
  return new Response(null, { status: 302, headers: { Location: checkoutUrl, "Cache-Control": "no-store" } });
}

async function payReturn(request, env) {
  // The webhook records the subscription; the return lands the buyer on the
  // home page — always a page, never JSON. The account page (which reads the
  // live plan state) returns together with billing.
  const target = paymentsConnected(env) ? "/" : "/?billing=unavailable";
  return new Response(null, { status: 302, headers: { Location: target, "Cache-Control": "no-store" } });
}

async function payWebhook(request, env) {
  if (!paymentsConnected(env)) return json({ error: "payments_not_connected" }, 503);
  const payload = await request.text();
  const signature = request.headers.get("X-Waffo-Signature") ?? "";
  let event;
  try {
    event = verifyWebhookEvent(payload, signature, paymentMode(env));
  } catch (err) {
    return json({ error: "webhook_invalid_signature", detail: String(err?.message ?? err) }, 400);
  }

  const data = event?.data ?? {};
  const eventType = text(event?.eventType);
  const eventKey = `${eventType}:${text(event?.eventId)}`;
  const seen = await dbFirst(
    env,
    `SELECT id FROM shipsite_events WHERE name = 'webhook_event' AND json_extract(props, '$.event_key') IS ?1 LIMIT 1`,
    [eventKey]
  );
  if (seen) return json({ received: true, duplicate: true });

  const email = text(data.buyerEmail).trim().toLowerCase();
  const tierFromMetadata = text(data.orderMetadata?.shipsite_tier_id);
  const amount = Number(text(data.chargedAmount ?? data.amount)) || 0;
  const periodEnd = text(data.currentPeriodEnd).trim();
  let tier = tierFromMetadata === "pro" || tierFromMetadata === "pro-annual"
    ? tierFromMetadata
    : amount >= 100 ? "pro-annual" : amount > 0 ? "pro" : null;

  // A paid order grants the plan on the events that say the subscription is
  // in good standing (the first payment, renewals, status recoveries). The
  // grant is keyed on the Waffo order, so later events for the same order
  // update that row instead of stacking new ones.
  if (email && tier && GRANTING_EVENTS.includes(eventType)) {
    await dbRun(
      env,
      `INSERT INTO subscriptions (id, email, provider, provider_subscription_id, tier, status, amount_usd, current_period_end)
       VALUES (?1, ?2, 'waffo', ?3, ?4, 'active', ?5, ?6)
       ON CONFLICT(provider_subscription_id) DO UPDATE SET email = ?2, tier = ?4, status = 'active', amount_usd = ?5, current_period_end = ?6, updated_at = datetime('now')`,
      [
        randomToken(12),
        email,
        text(data.orderId),
        tier,
        amount,
        periodEnd ? periodEnd.slice(0, 10) : null,
      ]
    );
    // The signature-verified first payment of this customer is the funnel's
    // first_paid_use; recorded once per customer email.
    if (amount > 0) {
      const paid = await dbFirst(
        env,
        `SELECT id FROM shipsite_events WHERE name = 'first_paid_use' AND json_extract(props, '$.customer_email') IS ?1 LIMIT 1`,
        [email]
      );
      if (!paid) {
        await recordEvent(env, "first_paid_use", "/api/pay/webhook", {
          plan_id: tier,
          offer_id: tier,
          order_id: text(data.orderId),
          provider: "waffo",
          customer_email: email,
          amount_usd: amount,
        });
      }
    }
  }
  if (eventType === "subscription.past_due" && email) {
    await dbRun(
      env,
      `UPDATE subscriptions SET status = 'past_due', updated_at = datetime('now') WHERE provider = 'waffo' AND provider_subscription_id = ?1`,
      [text(data.orderId)]
    );
  }
  if (eventType === "subscription.canceled" && email) {
    await dbRun(
      env,
      `UPDATE subscriptions SET status = 'canceled', current_period_end = ?1, updated_at = datetime('now') WHERE provider = 'waffo' AND provider_subscription_id = ?2`,
      [periodEnd ? periodEnd.slice(0, 10) : null, text(data.orderId)]
    );
  }
  await recordEvent(env, "webhook_event", "/api/pay/webhook", {
    event_key: eventKey,
    event_type: eventType,
    order_id: text(data.orderId) || null,
  });
  return json({ received: true });
}

// The event types that say the subscription is paid and in good standing.
// checkout.session.completed fires for the first payment (order paid or
// subscription activated, per the Waffo SDK docs); subscription.* for the
// renewals and status changes after it.
const GRANTING_EVENTS = [
  "checkout.session.completed",
  "order.completed",
  "subscription.activated",
  "subscription.renewed",
  "subscription.recovered",
  "subscription.uncanceled",
  "subscription.plan_changed",
];

function payPlan(env) {
  return json({ payments_connected: paymentsConnected(env), plans: PLANS });
}

// The owner-accounts contract: what checkout charges with, in one answer.
function payStatus(env) {
  const connected = paymentsConnected(env);
  return json({
    keysBound: connected,
    mode: connected ? (paymentMode(env) === "prod" ? "live" : "test") : null,
    project: text(env.SHIPSITE_PROJECT_ID),
    products: connected ? productIds(env) : null,
  });
}

async function payPortal(request, env) {
  if (!paymentsConnected(env)) return json({ error: "payments_not_connected", detail: "the billing portal opens once the owner connects the payment platform" }, 503);
  const session = await getSession(request, env);
  if (!session) return json({ error: "auth_required", detail: "sign in to manage your plan" }, 401);
  const plan = await activeSubscription(env, session.email);
  if (!plan) return json({ error: "no_subscription", detail: "no active subscription on this account" }, 404);
  const order = await dbFirst(
    env,
    `SELECT provider_subscription_id FROM subscriptions WHERE email = ?1 AND provider = 'waffo' AND status = 'active' ORDER BY current_period_end DESC LIMIT 1`,
    [session.email]
  );
  let portal;
  try {
    portal = await createPortalSession(env, order?.provider_subscription_id ?? null, session.email);
  } catch (err) {
    return json(
      { error: "portal_upstream_failed", detail: String(err?.message ?? err) },
      502
    );
  }
  const portalUrl = text(portal?.url ?? portal?.portalUrl ?? portal?.token);
  if (!portalUrl) return json({ error: "portal_upstream_failed", detail: "the payment platform returned no portal url" }, 502);
  return new Response(null, { status: 302, headers: { Location: portalUrl, "Cache-Control": "no-store" } });
}

// --- contact + events ---------------------------------------------------------

async function siteContact(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request", detail: "a JSON body with email and message" }, 400);
  }
  const email = text(body.email).trim();
  const message = text(body.message).trim();
  const subject = text(body.subject).trim().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "bad_request", detail: "a valid reply email is required" }, 400);
  if (!message || message.length > 5000) return json({ error: "bad_request", detail: "a message of 1-5000 characters is required" }, 400);
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const ipHash = await sha256Hex(`${ip}:${text(env.RATE_LIMIT_SALT)}`);
  const recent = await dbFirst(
    env,
    `SELECT COUNT(*) AS n FROM shipsite_contact_messages WHERE ip_hash = ?1 AND created_at > datetime('now', '-1 hour')`,
    [ipHash]
  );
  if ((recent?.n ?? 0) >= 5) return json({ error: "rate_limited", detail: "too many messages from this address, try again later" }, 429);
  let path = text(body.path).trim();
  if (!path.startsWith("/")) {
    try {
      path = new URL(request.headers.get("Referer") ?? "").pathname;
    } catch {
      path = "";
    }
  }
  const name = text(body.name).trim().slice(0, 200);
  const payload = JSON.stringify({ name, email, message });
  await dbRun(
    env,
    `INSERT INTO shipsite_contact_messages (id, path, email, subject, message, ip_hash, payload) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
    ["msg_" + randomToken(8), path || null, email, subject || null, message, ipHash, payload]
  );
  return json({ ok: true });
}

// The site's own event record: the page reports each key event the moment it
// happens (page_view with entrance on the visit's first page, task_start,
// task_complete/task_error, export) so the visit, the run and the take-away
// are countable afterwards. One row per event in D1.
async function siteEvents(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request", detail: "a JSON body with name and path" }, 400);
  }
  const name = text(body.name).trim().slice(0, 64);
  if (!/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)?$/.test(name)) return json({ error: "bad_request", detail: "an event name is required" }, 400);
  let path = text(body.path).trim().slice(0, 200);
  if (!path.startsWith("/")) {
    try {
      path = new URL(request.headers.get("Referer") ?? "").pathname;
    } catch {
      path = "";
    }
  }
  let props = null;
  if (body.props != null) {
    try {
      props = JSON.stringify(body.props).slice(0, 2000);
    } catch {
      props = null;
    }
  }
  const sid = text(body.sid).trim().slice(0, 64) || null;
  await dbRun(
    env,
    `INSERT INTO shipsite_events (id, name, path, props, sid) VALUES (?1, ?2, ?3, ?4, ?5)`,
    ["evt_" + randomToken(8), name, path || null, props, sid]
  );
  return new Response(null, { status: 204 });
}

// The trust figures the pricing page shows beside the offer, counted from the
// site's own event record over the last 7 days: entrances (a visit's first
// page_view, props.entrance=true) and results (an export of a finished lyric
// video). A 0 is a real answer and is sent as one; no number is ever filled in.
async function siteSummary(env) {
  if (!env.DB) return json({ week: null });
  try {
    const [visits, results] = await Promise.all([
      // Probe/QA traffic marks itself props.probe:1; it is not a visitor, so the
      // public 7-day figure counts real visits and real exports only.
      dbFirst(env, `SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'page_view' AND props LIKE '%"entrance":true%' AND props NOT LIKE '%"probe":1%' AND created_at >= datetime('now', '-7 days')`, []),
      dbFirst(env, `SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'export' AND props NOT LIKE '%"probe":1%' AND created_at >= datetime('now', '-7 days')`, []),
    ]);
    return json({
      week: {
        visits: visits ? Number(visits.n) : 0,
        results: results ? Number(results.n) : 0,
      },
    });
  } catch {
    return json({ week: null });
  }
}

// --- Pro entitlements: full-pack copy + digest status ------------------------

import { fullPackText, promptPackCount } from "./fullpack.mjs";
import { digestStatus } from "./digest.mjs";

// Full-pack copy: grab every prompt of a trend in one tap. The server checks
// the session and the active Pro subscription before it hands out the pack.
async function fullPackRoute(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ error: "auth_required", detail: "sign in to use full-pack copy" }, 401);
  const plan = await activeSubscription(env, session.email);
  if (!plan) return json({ error: "pro_required", detail: "full-pack copy is part of Pro" }, 402);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request", detail: "body must be JSON" }, 400);
  }
  const type = text(body?.type) || "prompt";
  const pack = fullPackText(type);
  if (!pack) return json({ error: "bad_request", detail: "type must be \"prompt\"" }, 422);
  return json({ granted: true, count: promptPackCount(), pack });
}

async function digestStatusRoute(request, env) {
  return json(await digestStatus(env));
}

// --- router -------------------------------------------------------------------

export async function handleApiRequest(request, env) {
  const path = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();
  try {
    if (path === "/api/auth/config" && method === "GET") return authConfig(env);
    if (path === "/api/auth/google/start" && method === "GET") return googleStart(request, env);
    if (path === "/api/auth/google/callback" && method === "GET") return googleCallback(request, env);
    if (path === "/api/auth/me" && method === "GET") return authMe(request, env);
    if (path === "/api/auth/logout" && method === "POST") return authLogout(request, env);
    if (path === "/api/archive/entries" && method === "GET") return archiveEntries(request, env);
    if (path === "/api/library/stats" && method === "GET") return grabStatsRoute(env);
    if (path === "/api/library/grab" && method === "POST") return grabEventRoute(request, env);
    if (path === "/api/pay/plan" && method === "GET") return payPlan(env);
    if (path === "/api/pay/checkout" && method === "GET") return payCheckout(request, env);
    if (path === "/api/pay/return" && method === "GET") return payReturn(request, env);
    if (path === "/api/pay/webhook" && method === "POST") return payWebhook(request, env);
    if (path === "/api/pay/portal" && method === "GET") return payPortal(request, env);
    if (path === "/api/pay/status" && method === "GET") return payStatus(env);
    if (path === "/api/pro/full-pack" && method === "POST") return fullPackRoute(request, env);
    if (path === "/api/digest/status" && method === "GET") return digestStatusRoute(request, env);
    if (path === "/api/_site/contact" && method === "POST") return siteContact(request, env);
    if (path === "/api/_site/events" && method === "POST") return siteEvents(request, env);
    if (path === "/api/_site/summary" && method === "GET") return siteSummary(env);
    return json({ error: "not_found" }, 404);
  } catch (err) {
    console.error(`api-error ${method} ${path}: ${err?.message ?? err}`);
    return json({ error: "internal_error" }, 500);
  }
}

// The grabber's primary action ("Show this week's entries"): a public,
// sessionless query over the same checked entries the library pages
// publish. This is the free list the pages promise, so no plan gate.
// Every response is terminal for the client: 200 with entries, 400 on a
// bad type, and any thrown failure surfaces as the Worker's error path.
//
// Task-word search. Visitors arrive with the word on their mind —
// "Diwali", "romantic", a trend name — which the entry text may spell
// differently, so each query token also accepts the words that trend is
// actually written in (the festival trend for Diwali, the couple/love
// The finder counts completed take-away actions — a prompt copied, an
// official deep link opened, a VN QR shown — and displays the last-7-days
// total beside the check date. Rows only ever come from real visitor
// actions, never a made-up number (memory m9j0en).
const GRAB_KINDS = ["copy", "open", "scan"];
const grabHits = new Map();
function grabRateLimited(key) {
  const now = Date.now();
  const hits = (grabHits.get(key) ?? []).filter((t) => now - t < 60000);
  hits.push(now);
  grabHits.set(key, hits);
  if (grabHits.size > 5000) grabHits.clear();
  return hits.length > 60;
}
async function weeklyGrabs(env) {
  const row = await dbFirst(env, `SELECT COUNT(*) AS n FROM grab_events WHERE created_at >= datetime('now', '-7 days')`, []);
  return row ? Number(row.n) : 0;
}
async function grabStatsRoute(env) {
  if (!env.DB) return json({ week: null });
  try {
    return json({ week: await weeklyGrabs(env) });
  } catch {
    return json({ week: null });
  }
}
async function grabEventRoute(request, env) {
  if (!env.DB) return json({ error: "unavailable", detail: "the take-away counter needs the D1 binding" }, 503);
  let body = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const kind = body && typeof body.kind === "string" ? body.kind : "";
  if (!GRAB_KINDS.includes(kind)) {
    return json({ error: "bad_kind", detail: `kind must be one of ${GRAB_KINDS.join(", ")}` }, 400);
  }
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (grabRateLimited(`grab:${ip}`)) {
    return json({ error: "rate_limited", detail: "too many events from one address, slow down" }, 429);
  }
  try {
    await dbRun(env, `INSERT INTO grab_events (kind, day) VALUES (?1, ?2)`, [kind, new Date().toISOString().slice(0, 10)]);
    return json({ ok: true, week: await weeklyGrabs(env) });
  } catch {
    return json({ error: "unavailable", detail: "the take-away counter is not writable right now" }, 503);
  }
}
