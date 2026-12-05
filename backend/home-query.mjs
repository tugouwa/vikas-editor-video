// The home finder's server-side round trip. The finder on / is a plain GET
// form (method GET, action "/"): pressing "Show this week's entries" or a
// trend chip navigates to /?type=…&q=…&trend=…, and worker.mjs hands that
// request here. This module re-renders the grabber <form> inside the baked
// home page with the query's state — matched cards for a task word, the
// chosen list's full week for an empty box — so search and browse are
// decided on the server and a visitor's word ("Diwali", "romantic") reaches
// this week's entries with no client-side matching anywhere.
//
// The markup, the task-word keyword map and the strings all come from the
// one shared template (lib/grabber-html.mjs), so the result page carries the
// exact cards and words the built home page carries.
import { renderGrabber, GRABBER_STRINGS_EN } from "../lib/grabber-html.mjs";
import { allLibraryEntries, ENTRY_TYPES } from "./library-data.mjs";

// Returns the finder's query values when this request is a finder round
// trip, or null when the baked page should be served as-is (plain "/", or a
// URL whose only params are unrelated ones like fbclid).
export function homeQueryParams(url) {
  if (url.pathname !== "/") return null;
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 200);
  const trend = (url.searchParams.get("trend") ?? "").trim().slice(0, 120);
  const rawType = url.searchParams.get("type") ?? "";
  const known = ENTRY_TYPES.some((t) => t.value === rawType);
  if (!q && !trend && !known) return null;
  return { q, trend, type: known ? rawType : "capcut" };
}

// Swaps the baked grabber form inside the home page's HTML for its query
// state, returning the full new page HTML (or null when there is nothing to
// swap — e.g. a 404 page has no grabber). The form is the page's only
// top-level <form> and the template never nests one, so the first
// `</form>` after the anchor closes it.
// The query page ships as a plain document, without the framework runtime:
// React never sees it, so hydration cannot re-render the swapped form back
// to the baked browse state and wipe a visitor's server-rendered results on
// a reload or a shared link. Everything interactive on this page stays
// progressive enhancement (public/grabber-actions.js — copy, the QR toggle,
// the weekly count, the in-place finder swap and the header's menu). Only
// the round-trip response is stripped; the baked page keeps its runtime and
// hydrates as usual.
const RUNTIME_SCRIPT = /<script\b[^>]*src="\/_next\/[^"]*"[^>]*>\s*<\/script>/g;
const RUNTIME_FLIGHT = /<script\b[^>]*>\s*\(?\s*self\.__next_f[\s\S]*?<\/script>/g;
const RUNTIME_BOOT = /<script\b[^>]*>\s*\(?\s*globalThis\["TURBOPACK"\][\s\S]*?<\/script>/g;
const RUNTIME_PRELOAD = /<link\b(?=[^>]*rel="preload")[^>]*\bas="script"[^>]*>/g;

function withoutFrameworkRuntime(html) {
  return html.replace(RUNTIME_SCRIPT, "").replace(RUNTIME_FLIGHT, "").replace(RUNTIME_BOOT, "").replace(RUNTIME_PRELOAD, "");
}

export function applyHomeQuery(html, query) {
  // The built page renders the form as JSX (LibraryGrabber.tsx) while the
  // template renders it as a string, so anchor on the form's class wherever
  // React puts its other attributes. The form is the page's only top-level
  // <form> and the template never nests one, so the first `</form>` after
  // the anchor closes it.
  const opening = /<form\b[^>]*class="grabber"[^>]*>/.exec(html);
  if (!opening) return null;
  const start = opening.index;
  const close = html.indexOf("</form>", start);
  if (close < 0) return null;
  const form = renderGrabber({
    entries: allLibraryEntries(),
    type: query.type,
    q: query.q,
    trend: query.trend,
    weekly: null,
    titleTag: "h2",
    rootId: "library",
    s: GRABBER_STRINGS_EN,
    entryTypes: ENTRY_TYPES,
  });
  return withoutFrameworkRuntime(html.slice(0, start) + form + html.slice(close + "</form>".length));
}
