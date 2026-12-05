// The site's Worker: it answers /api/* itself (backend/api.mjs) and serves
// the built pages from ASSETS with the platform's transport rules.
//
// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The default used to be Content-Security-Policy-Report-Only with no report
// endpoint: it enforced nothing, reported nowhere, and every browser logged a
// console error about it on every page, which the QA tester reported as the
// site's defect (Mashup Creator run_0a7bd2d5-2e9-infra-qa, 2026-11-14).
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts. A missing manifest or an
// unmapped route fails open: no script-src is sent for that response.
import { handleApiRequest } from "./backend/api.mjs";
import { applyHomeQuery, homeQueryParams } from "./backend/home-query.mjs";
import { sendWeeklyDigest } from "./backend/digest.mjs";

// GET /?type=…&q=…&trend=… is the home finder's server-side round trip (the
// finder on the home page is a plain GET form, so this is how a visitor's
// task word — "Diwali", "romantic" — or a trend chip reaches the week's
// entries with no client-side matching anywhere). The baked home page
// already carries the browse state; this swaps the grabber <form> inside it
// for the query state rendered from the same template
// (backend/home-query.mjs). Every other request goes straight to the
// assets layer.
async function withHomeQuery(request, env, asset) {
  const homeQuery = homeQueryParams(new URL(request.url));
  if (!homeQuery) return asset;
  const method = request.method;
  if (method !== "GET" && method !== "HEAD") return asset;
  const contentType = (asset.headers.get("Content-Type") ?? "").toLowerCase();
  if (!asset.ok || !contentType.includes("text/html")) return asset;
  const baked = await asset.text();
  const swapped = applyHomeQuery(baked, homeQuery);
  if (swapped === null) return asset;
  const headers = new Headers(asset.headers);
  headers.delete("Content-Length");
  headers.delete("ETag");
  headers.delete("Last-Modified");
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(method === "HEAD" ? null : swapped, { status: 200, headers });
}

const cspManifestCache = new WeakMap();

function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// A page on workers.dev (previews, dev Workers, a site with no domain yet)
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy. Must stay behavior-identical to referrerPolicyFor in
// worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// http -> https once, permanently; local hosts keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// A webhook or form POST sent to http keeps its method and body: 308.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// The assets layer's trailing-slash redirect (/pricing -> /pricing/) becomes
// a 308: the slash URL is the canonical one.
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

// In production the Worker answers a request on its workers.dev host with a
// 301 to the same path on NEXT_PUBLIC_SITE_URL whenever that is another host,
// so connecting a domain later moves visitors and search ranking to it. It
// never redirects when the configured origin is itself a workers.dev or
// preview address (that would send production at the preview), and never for
// local hosts. API routes are moved the same way: an absolute endpoint's host
// follows the site's own origin.
export function productionHostRedirect(requestUrl, configuredOrigin, environment) {
  if (environment !== "production" || !configuredOrigin) return null;
  let url;
  let target;
  try {
    url = new URL(requestUrl);
    target = new URL(configuredOrigin);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const targetHost = target.hostname.toLowerCase();
  if (!targetHost || host === targetHost) return null;
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  if (targetHost.endsWith(".workers.dev") || targetHost.endsWith(".shipsite-preview.dev")) return null;
  url.protocol = target.protocol === "http:" ? "http:" : "https:";
  url.hostname = targetHost;
  url.port = target.port || "";
  return url.toString();
}

export default {
  async fetch(request, env) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) {
      return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secureUrl, "Cache-Control": "public, max-age=3600" } });
    }
    const moved = productionHostRedirect(request.url, env.NEXT_PUBLIC_SITE_URL, env.SHIPSITE_ENVIRONMENT);
    if (moved) {
      return new Response(null, { status: 301, headers: { Location: moved, "Cache-Control": "public, max-age=3600" } });
    }

    const url = new URL(request.url);
    const isApi = url.pathname === "/api" || url.pathname.startsWith("/api/");
    let response = isApi ? await handleApiRequest(request, env) : await env.ASSETS.fetch(request);
    if (!isApi) response = await withHomeQuery(request, env, response);
    const headers = new Headers(response.headers);
    const cacheControl = cacheControlFor(url.pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // HTML is never edge-cached: a cached page carries the previous deploy's
    // version header and content (run found "expected version marker" after a
    // deploy while the CDN still served the old HTML), so visitors and checks
    // would read a stale page until the cache revalidated. Immutable build
    // files keep their year-long cache above.
    else if ((headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      headers.set("Cache-Control", "no-store");
    }
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as a MIME mismatch; an honest type
    // keeps the 404 diagnosable (run_2873ca24-9c0-infra, 2026-08-12).
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
    const preview = env.SHIPSITE_ENVIRONMENT === "preview";
    headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com`);
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    headers.set("X-Content-Type-Options", "nosniff");
    if (!preview) headers.set("X-Frame-Options", "DENY");
    else headers.delete("X-Frame-Options");
    headers.set("Referrer-Policy", referrerPolicyFor(request.url));
    headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    // A preview keeps every address out of search, API answers included.
    if (isApi && preview) headers.set("X-Robots-Tag", "noindex, nofollow");
    if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
    const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
    if (!isApi && enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      // Unknown paths serve the exported 404 page, so its hashes are the
      // right ones for every 404 response regardless of the requested path.
      const routeKey = response.status === 404 ? "/404" : cspRouteKey(url.pathname);
      const hashes = manifest?.routes?.[routeKey];
      if (Array.isArray(hashes)) {
        const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
        const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...hashes.map((hash) => `'${hash}'`)].join(" ");
        headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
      } else if (manifest) {
        console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
      }
    }
    const status = permanentRedirectStatus(response.status);
    return new Response(response.body, { status, statusText: status === response.status ? response.statusText : "Permanent Redirect", headers });
  },
  // The Pro weekly verified digest: Monday 13:00 UTC (wrangler.toml triggers).
  // Without the owner's mail settings (MAIL_API_KEY, MAIL_API_URL, MAIL_FROM)
  // it answers "not connected" and sends nothing.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendWeeklyDigest(env));
  },
};
