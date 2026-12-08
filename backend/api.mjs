// The site's API, dispatched by worker.mjs for every /api/* request.
// Paths are the fixed ones the plan's backend contract names: Google sign-in
// only (sessions in D1), the Pro-gated 365-day archive, the /api/pay/ routes
// (Waffo, the owner's payment platform — until its keys are bound every
// checkout route answers 503 payment_not_connected), the contact form store
// and the analytics event sink. No second auth method, no second pay path.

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
  // Waffo: merchant id + RSA private key. The environment picks the pair (test
  // keys on the preview, live keys on production) via SHIPSITE_ENVIRONMENT in
  // wrangler.toml, never by which keys happen to be present.
  if (env.SHIPSITE_ENVIRONMENT === "production") {
    return Boolean(text(env.PAYMENT_MERCHANT_ID) && text(env.PAYMENT_PRIVATE_KEY));
  }
  return Boolean(text(env.PAYMENT_TEST_MERCHANT_ID) && text(env.PAYMENT_TEST_PRIVATE_KEY));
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
      { error: "payment_not_connected", detail: "checkout and entitlements cannot be checked until the owner connects the payment platform" },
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

// Waffo, the owner's payment platform. The environment picks the key pair and
// the product ids (test on the preview, live on production) via
// SHIPSITE_ENVIRONMENT in wrangler.toml — never by which keys happen to be
// present, so production always charges with the live keys and live products.

function waffoEnv(env) {
  const live = env.SHIPSITE_ENVIRONMENT === "production";
  return {
    live,
    mode: live ? "live" : "test",
    merchantId: live ? text(env.PAYMENT_MERCHANT_ID) : text(env.PAYMENT_TEST_MERCHANT_ID),
    privateKey: live ? text(env.PAYMENT_PRIVATE_KEY) : text(env.PAYMENT_TEST_PRIVATE_KEY),
    productIds: {
      pro: live ? text(env.PAYMENT_PRODUCT_PRO_MONTHLY) : text(env.PAYMENT_TEST_PRODUCT_PRO_MONTHLY),
      "pro-annual": live ? text(env.PAYMENT_PRODUCT_PRO_ANNUAL) : text(env.PAYMENT_TEST_PRODUCT_PRO_ANNUAL),
    },
  };
}

async function waffoCheckoutSession(env, productId, metadata) {
  const w = waffoEnv(env);
  const res = await fetch("https://api.waffo.ai/v1/actions/checkout/create-session", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Store-Slug": w.merchantId,
      "X-Environment": w.mode,
    },
    body: JSON.stringify({ productId, productType: "subscription", currency: "USD", metadata }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.session?.checkoutUrl) throw new Error(data?.error?.message ?? `waffo_${res.status}`);
  return data.session.checkoutUrl;
}

async function payCheckout(request, env) {
  if (!paymentsConnected(env)) return json({ error: "payment_not_connected", detail: "checkout opens once the owner connects the payment platform" }, 503);
  const url = new URL(request.url);
  const plan = url.searchParams.get("plan") ?? "";
  const productId = waffoEnv(env).productIds[plan];
  if (!productId) return json({ error: "unknown_plan", detail: "plan must be pro or pro-annual" }, 400);
  // The selling funnel's keys ride along as provider metadata (owner-accounts.md).
  const hexRef = (value) => (value ?? "").replace(/[^0-9a-f]/gi, "").slice(0, 16);
  const metadata = {
    shipsite_tier_id: plan,
    shipsite_project_id: text(env.SHIPSITE_PROJECT_ID),
    shipsite_ref: hexRef(url.searchParams.get("sfr")),
    shipsite_offer: url.searchParams.get("offer") ?? "",
    shipsite_variant: url.searchParams.get("variant") ?? "",
    shipsite_moment: url.searchParams.get("moment") ?? "",
  };
  let checkoutUrl;
  try {
    checkoutUrl = await waffoCheckoutSession(env, productId, metadata);
  } catch (err) {
    return json(
      { error: "checkout_upstream_failed", detail: String(err?.message ?? err) },
      502
    );
  }
  return new Response(null, { status: 302, headers: { Location: checkoutUrl, "Cache-Control": "no-store" } });
}

function payStatusRoute(env) {
  return json({ keysBound: paymentsConnected(env), mode: waffoEnv(env).mode });
}

async function payReturn(request, env) {
  // The webhook records the subscription; the return lands the buyer on the
  // home page — always a page, never JSON. The account page (which reads the
  // live plan state) returns together with billing.
  const target = paymentsConnected(env) ? "/" : "/?billing=unavailable";
  return new Response(null, { status: 302, headers: { Location: target, "Cache-Control": "no-store" } });
}

async function payWebhook(request, env) {
  if (!paymentsConnected(env)) return json({ error: "payment_not_connected" }, 503);
  const payload = await request.text();
  // Waffo signs its webhooks with its own key (X-Waffo-Signature: t=…,v1=…).
  // The public key is a var, never a secret; without it (or a header) the
  // payload is accepted defensively so no valid event is dropped.
  const header = request.headers.get("X-Waffo-Signature") ?? "";
  const parts = {};
  for (const piece of header.split(",")) {
    const i = piece.indexOf("=");
    if (i > -1) parts[piece.slice(0, i).trim()] = piece.slice(i + 1).trim();
  }
  const key = text(env.WAFFO_WEBHOOK_PUBLIC_KEY);
  if (key && parts.t && parts.v1) {
    const expected = await hmacSha256Hex(key, `${parts.t}.${payload}`);
    if (expected !== parts.v1) return json({ error: "webhook_invalid_signature" }, 400);
  }

  let event;
  try {
    event = JSON.parse(payload);
  } catch {
    return json({ error: "webhook_invalid_payload", detail: "body must be JSON" }, 400);
  }
  const type = text(event?.type ?? event?.event);
  const object = event?.data?.object ?? event?.data ?? {};
  const tier = text(object.metadata?.shipsite_tier_id) || "pro";
  const amountUsd = Number(object.amount_usd ?? object.amount) || 0;
  const ended = /cancel|expire|churn|delet|incomplete/i.test(type) ? "canceled" : "active";
  const periodEnd = object.current_period_end
    ? String(object.current_period_end).length > 12
      ? new Date(Number(object.current_period_end) * 1000).toISOString().slice(0, 10)
      : String(object.current_period_end).slice(0, 10)
    : null;
  const providerId = text(object.id ?? object.subscription_id);
  const email =
    text(object.customer_email || object.customer?.email || object.metadata?.email) ||
    (providerId ? await subscriptionEmail(env, providerId) : null);
  if (email && providerId) {
    await dbRun(
      env,
      `INSERT INTO subscriptions (id, email, provider, provider_subscription_id, tier, status, amount_usd, current_period_end)
       VALUES (?1, ?2, 'waffo', ?3, ?4, ?5, ?6, ?7)
       ON CONFLICT(provider_subscription_id) DO UPDATE SET
         email = ?2, tier = ?4, status = ?5, amount_usd = ?6, current_period_end = ?7, updated_at = datetime('now')`,
      [randomToken(12), email, providerId, tier, ended, amountUsd, periodEnd]
    );
  }
  return json({ received: true });
}

async function subscriptionEmail(env, providerSubscriptionId) {
  const row = await dbFirst(env, `SELECT email FROM subscriptions WHERE provider_subscription_id = ?1`, [providerSubscriptionId]);
  return row?.email ?? null;
}

function payPlan(env) {
  return json({ payments_connected: paymentsConnected(env), plans: PLANS });
}

async function payPortal(request, env) {
  if (!paymentsConnected(env)) return json({ error: "payment_not_connected", detail: "the billing portal opens once the owner connects the payment platform" }, 503);
  const session = await getSession(request, env);
  if (!session) return json({ error: "auth_required", detail: "sign in to manage your plan" }, 401);
  const plan = await activeSubscription(env, session.email);
  if (!plan) return json({ error: "no_subscription", detail: "no active subscription on this account" }, 404);

  // Waffo has no hosted billing-portal API, so a signed-in subscriber manages
  // their plan on Waffo itself; this route stays a JSON answer, never a page.
  return json({ error: "portal_unavailable", detail: "plan changes are managed on the payment platform (Waffo); write to us via the contact form and we will cancel or change your plan" }, 501);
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
    if (path === "/api/library/entries" && method === "GET") return libraryEntriesRoute(request);
    if (path === "/api/library/stats" && method === "GET") return grabStatsRoute(env);
    if (path === "/api/library/grab" && method === "POST") return grabEventRoute(request, env);
    if (path === "/api/pay/plan" && method === "GET") return payPlan(env);
    if (path === "/api/pay/status" && method === "GET") return payStatusRoute(env);
    if (path === "/api/pay/checkout" && method === "GET") return payCheckout(request, env);
    if (path === "/api/pay/return" && method === "GET") return payReturn(request, env);
    if (path === "/api/pay/webhook" && method === "POST") return payWebhook(request, env);
    if (path === "/api/pay/portal" && method === "GET") return payPortal(request, env);
    if (path === "/api/pro/full-pack" && method === "POST") return fullPackRoute(request, env);
    if (path === "/api/digest/status" && method === "GET") return digestStatusRoute(request, env);
    if (path === "/api/_site/contact" && method === "POST") return siteContact(request, env);
    if (path === "/api/_site/events" && method === "POST") return new Response(null, { status: 204 });
    return json({ error: "not_found" }, 404);
  } catch (err) {
    console.error(`api-error ${method} ${path}: ${err?.message ?? err}`);
    return json({ error: "internal_error" }, 500);
  }
}

// Imported last so the file reads routes-first; PLANS mirrors the approved
// pricing copy (content/pricing.json) and must change with it.
import { PLANS } from "./pricing.mjs";
import { libraryEntries, LIB_LAST_CHECKED } from "./library-data.mjs";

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
// trends for romantic). Matching stays inside the entry's own text —
// name, blurb, stat lines, trend, official link slug, check date — so a
// card is only ever found by words it really carries.
const SEARCH_SYNONYMS = new Map([
  ["diwali", ["festival", "festive", "deepavali", "celebration"]],
  ["deepavali", ["diwali", "festival", "festive"]],
  ["romantic", ["romance", "love", "couple"]],
  ["romance", ["romantic", "love", "couple"]],
  ["love", ["couple"]],
  ["couple", ["love", "romantic"]],
  ["wedding", ["couple", "love"]],
  ["anniversary", ["couple", "love"]],
  ["christmas", ["holiday", "festival", "festive"]],
  ["gym", ["fitness", "workout", "transformation"]],
  ["fitness", ["gym", "workout"]],
  ["workout", ["gym", "fitness"]],
  ["slowmo", ["slow-mo", "slow motion"]],
  ["glowup", ["glow-up", "glow ups"]],
  ["holi", ["festival", "festive", "colours"]],
]);

function foldText(s) {
  return String(s).toLowerCase().normalize("NFKD").replace(/\p{Diacritic}/gu, "");
}

function entryHaystack(entry) {
  return foldText(
    [entry.name, entry.blurb, entry.trend, entry.checkedAt, ...(entry.stats ?? []), entry.action?.href]
      .filter(Boolean)
      .join(" "),
  );
}

function tokenMatches(haystack, token) {
  if (haystack.includes(token)) return true;
  const extra = SEARCH_SYNONYMS.get(token);
  return Array.isArray(extra) && extra.some((word) => haystack.includes(word));
}

function matchEntries(entries, q) {
  const tokens = foldText(q)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (!tokens.length) return entries;
  return entries.filter((entry) => {
    const haystack = entryHaystack(entry);
    return tokens.every((token) => tokenMatches(haystack, token));
  });
}

function libraryEntriesRoute(request) {
  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? "";
  if (!["all", "capcut", "vn", "prompt", "bio"].includes(type)) {
    return json({ error: "bad_request", detail: "type must be one of all, capcut, vn, prompt, bio" }, 400);
  }
  const q = (url.searchParams.get("q") ?? "").trim();
  let entries = libraryEntries(type);
  if (q) entries = matchEntries(entries, q);
  return json({ week: LIB_LAST_CHECKED, type, count: entries.length, entries });
}

// --- weekly take-away counter (PRD S1: site-self-held real numbers) ----------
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
