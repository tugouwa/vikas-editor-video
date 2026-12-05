// The verified-entry finder's one shared template. Two callers render the
// exact same markup from it:
//   - the static home page at build time (components/native/
//     LibraryGrabber.tsx) — the browse state: the chosen list's full week;
//   - the Worker at run time for GET /?type=…&q=… (backend/home-query.mjs) —
//     the plain form GET round trip, with the query's values kept and the
//     matched cards rendered server-side.
// The task-word keyword map lives here too (backend/api.mjs imports
// matchEntries), so a visitor's word reaches the same cards through the
// page and through the API. Nothing in the finder depends on client
// JavaScript: the root is a real GET <form>, trend chips are submit buttons
// that carry their filter in the query, and copy / QR toggle / the weekly
// take-away count are progressive enhancements (public/grabber-actions.js).
import { renderSVG } from "uqr";

// The finder's English strings. lib/ui-strings.ts keeps the same words for
// the page components; this object is what both finder states render from —
// the built home page (LibraryGrabber) and the Worker-rendered search
// results (backend/home-query.mjs) — so a result page says exactly what the
// home page says. One source, no drift.
export const GRABBER_STRINGS_EN = {
  grabTitle: "Verified entry finder",
  grabTypeLabel: "Which list?",
  grabSearchLabel: "Search",
  grabSearchPlaceholder: "Search a style, occasion or trend",
  grabIdle: "Every entry below was checked and dated this week — search or just browse.",
  grabAction: "Show this week's entries",
  grabNoMatch: "No entry matches “{q}” in this week's list. Try another style or name.",
  grabCountOne: "1 entry shown",
  grabCountMany: "{n} entries shown",
  grabChecked: "last checked {date}",
  grabWeekly: "{n} grabs this week",
  grabArchiveLine: "Free covers the last 7 days; the 365-day archive is Pro.",
  grabArchiveLink: "See what Pro adds",
  archiveLink: "Browse the archive",
  trendFilterLabel: "Filter by trend",
  trendFilterAll: "All trends",
  trendLabel: "Trend",
  copied: "Copied ✓",
  showPrompt: "Show the full prompt",
  copyPrompt: "Copy prompt",
  copyBio: "Copy bio",
  openCapcut: "Open in CapCut",
  capcutNote: "Every CapCut link on this page opens that template's official page in the CapCut mobile app — not on desktop.",
  openVn: "Open VN's template page",
  vnNote: "Opens VN’s official template page — tap Use template and the edit drops straight into your VN app.",
  qrShow: "Show QR",
  qrHide: "Hide QR",
  qrCaption: "Scan to open this exact template in VN",
  qrNote: "This QR carries the template's own official VN share page — scan it with your phone camera and the template opens; tap “Use template” to drop it into your VN edit.",
  copyAllPro: "Copy all {n} prompts (Pro)",
  copyAllDone: "Pack copied — {n} prompts",
  copyAllCheck: "Checking your plan…",
  copyAllError: "Could not copy the pack — try again.",
  copyAllLocked: "Full-pack copy unlocks with Pro",
  copyAllPlansLink: "See Pro plans",
  stepsGuide: "Follow the 3-step export guide",
  stepsCapcut: [
    "Open the link on your phone — the CapCut app takes over",
    "Tap “Use template” and pick your own photos or clips for each slot",
    "Export from CapCut — watermark and export settings follow your app, not this site",
  ],
  stepsVn: [
    "Scan the QR with your phone camera or inside the VN app",
    "The template opens in VN with placeholder clips",
    "Swap in your clips and export — VN adds no forced watermark and keeps full quality",
  ],
  stepsPrompt: [
    "Copy the prompt with the Copy button",
    "Paste it into Gemini with your photo attached",
    "Save the image Gemini returns and post it",
  ],
  stepsBio: [
    "Copy the bio with the Copy button",
    "Open your Instagram profile and paste it into the bio field",
    "Save — your new bio is live",
  ],
};

// Task-word search. Visitors arrive with the word on their mind —
// "Diwali", "romantic", a trend name — which the entry text may spell
// differently, so each query token also accepts the words that trend is
// actually written in (the festival trend for Diwali, the couple/love
// trends for romantic). Matching stays inside the entry's own text —
// name, blurb, stat lines, trend, official link slug, check date — so a
// card is only ever found by words it really carries.
export const SEARCH_SYNONYMS = new Map([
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

export function foldText(s) {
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

export function matchEntries(entries, q) {
  const tokens = foldText(q)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (!tokens.length) return entries;
  return entries.filter((entry) => {
    const haystack = entryHaystack(entry);
    return tokens.every((token) => tokenMatches(haystack, token));
  });
}

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
}

// The checked seal and the date format, ported 1:1 from components/native/
// bits.tsx (fmtDate + Seal) so Worker-rendered cards carry the identical
// signature element as the built pages.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDateString(iso) {
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : String(iso);
}

export function sealSvg(date, size, uid) {
  const m = String(date).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const label = m ? `Checked ${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : "Checked";
  const pid = `${escapeHtml(uid)}-seal-ring`;
  const ring =
    size >= 72
      ? `<defs><path id="${pid}" d="M50,50 m-38.5,0 a38.5,38.5 0 1,1 77,0 a38.5,38.5 0 1,1 -77,0" fill="none"/></defs><text fontSize="13.5" fontWeight="700" fill="#8a1c2e" fontFamily="'Nunito Sans','Segoe UI',sans-serif"><textPath href="#${pid}" startOffset="50">${escapeHtml(label)}</textPath></text>`
      : "";
  return `<span class="seal" role="img" aria-label="${escapeHtml(label)}" style="width:${Number(size)}px;height:${Number(size)}px"><svg viewBox="0 0 100 100" width="${Number(size)}" height="${Number(size)}" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="47" fill="rgba(255,255,255,0.92)" stroke="#8a1c2e" stroke-width="4"/><circle cx="50" cy="50" r="31" fill="none" stroke="#8a1c2e" stroke-width="2"/>${ring}<path d="M36 50l9 9l19 -21" fill="none" stroke="#0b6e4f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
}

// VN QR as SVG — the static page bakes it at build time, the Worker page
// renders it per query — same library-level result as the old qrcode.react
// block: 118px, white ground, level M.
export function qrSvg(href) {
  const svg = renderSVG(href, { ecc: "M", border: 2 });
  return svg
    .replace("<svg ", '<svg width="118" height="118" class="qr-svg" ')
    .replace(/fill="black"/g, 'fill="#201409"');
}

function entryRow(entry, index, s) {
  const delay = Math.min(index * 40, 320);
  const out = [];
  out.push(`      <div class="entry" style="animation-delay:${delay}ms">`);
  out.push(`        ${sealSvg(entry.checkedAt, 56, entry.id)}`);
  out.push(`        <div class="entry-main">`);
  out.push(`          <p class="entry-name">${escapeHtml(entry.name)}</p>`);
  out.push(`          <p class="entry-blurb">${escapeHtml(entry.blurb)}</p>`);
  out.push(`          <div class="entry-stats">`);
  if (entry.trend) out.push(`            <span class="chip chip-trend">${escapeHtml(`${s.trendLabel}: ${entry.trend}`)}</span>`);
  for (const stat of entry.stats ?? []) out.push(`            <span class="chip">${escapeHtml(stat)}</span>`);
  out.push(`          </div>`);
  if (entry.action?.kind === "copy") {
    out.push(`          <details class="entry-details"><summary>${escapeHtml(s.showPrompt)}</summary><pre class="entry-prompt">${escapeHtml(entry.action.text)}</pre></details>`);
  }
  out.push(`        </div>`);
  out.push(`        <div class="entry-action">`);
  if (entry.action?.kind === "copy") {
    out.push(
      `          <button type="button" class="btn btn-primary btn-sm" data-action="copy" data-copy-text="${escapeHtml(entry.action.text)}">${escapeHtml(entry.action.label === "bio" ? s.copyBio : s.copyPrompt)}</button>`,
    );
  } else if (entry.action?.kind === "capcut-link") {
    out.push(
      `          <a class="btn btn-secondary btn-sm" data-action="open" href="${escapeHtml(entry.action.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.openCapcut)}</a>`,
    );
  } else {
    out.push(
      `          <button type="button" class="btn btn-secondary btn-sm qr-toggle" data-action="scan" data-qr-show="${escapeHtml(s.qrShow)}" data-qr-hide="${escapeHtml(s.qrHide)}">${escapeHtml(s.qrShow)}</button>`,
    );
    out.push(
      `          <a class="quiet-link" data-action="open" href="${escapeHtml(entry.action.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.openVn)}</a>`,
    );
  }
  if (entry.action?.kind === "capcut-link") out.push(`          <span class="entry-note">${escapeHtml(s.capcutNote)}</span>`);
  if (entry.action?.kind === "vn-qr") out.push(`          <span class="entry-note">${escapeHtml(s.vnNote)}</span>`);
  if (entry.sourceUrl) {
    out.push(
      `          <a class="quiet-link entry-source" href="${escapeHtml(entry.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.source)}</a>`,
    );
  }
  out.push(`        </div>`);
  if (entry.action?.kind === "vn-qr") {
    out.push(`        <details class="qr-details">`);
    out.push(`          <summary class="qr-toggle-btn" data-qr-summary>${escapeHtml(s.qrShow)}</summary>`);
    out.push(
      `          <div class="qr-wrap">${qrSvg(entry.action.href)}<div><p class="qr-caption">${escapeHtml(s.qrCaption)}</p><p class="qr-note">${escapeHtml(s.qrNote)}</p></div></div>`,
    );
    out.push(`        </details>`);
  }
  out.push(`      </div>`);
  return out.join("\n");
}

export function renderGrabber({ entries, type, q = "", trend = "", weekly = null, titleTag = "h2", rootId = "library", s, entryTypes }) {
  const query = String(q ?? "").trim();
  const searching = query.length > 0;
  const list = entries.filter((entry) => entry.type === type);
  const matched = searching ? matchEntries(list, query) : list;
  const noMatch = searching && matched.length === 0;
  // An honest dead end is still a dead end: when nothing matches the word,
  // say so and keep the week's full list on the page ("search or just
  // browse" — the promise the finder's copy makes).
  const result = noMatch ? list : matched;
  const shown = trend ? result.filter((entry) => entry.trend === trend) : result;
  const lastChecked = shown.length ? shown.map((entry) => entry.checkedAt).sort().at(-1) : "";
  const trends = [];
  for (const entry of result) if (entry.trend && !trends.includes(entry.trend)) trends.push(entry.trend);

  const out = [];
  out.push(
    `<form class="grabber" id="${escapeHtml(rootId)}" data-tool="verified-library" data-capability="verified-library" data-operation="dataset-query" data-state="success" data-copied="${escapeHtml(s.copied)}" data-weekly-template="${escapeHtml(s.grabWeekly)}" method="get" action="/">`,
  );
  out.push(`  <div class="grab-top"><${titleTag} class="grab-title">${escapeHtml(s.grabTitle)}</${titleTag}></div>`);
  out.push(`  <div class="grab-controls">`);
  out.push(
    `    <div class="field"><label class="label" for="grab-type">${escapeHtml(s.grabTypeLabel)}</label><select id="grab-type" class="select" name="type" data-input-id="entry-type" autocomplete="off">`,
  );
  for (const option of entryTypes) {
    out.push(
      `      <option value="${escapeHtml(option.value)}"${option.value === type ? " selected" : ""}>${escapeHtml(option.label)}</option>`,
    );
  }
  out.push(`    </select></div>`);
  out.push(
    `    <div class="field"><label class="label" for="grab-search">${escapeHtml(s.grabSearchLabel)}</label><input id="grab-search" class="input" type="search" name="q" data-input-id="search" placeholder="${escapeHtml(s.grabSearchPlaceholder)}" value="${escapeHtml(query)}" autocomplete="off" /></div>`,
  );
  out.push(`  </div>`);
  out.push(
    `  <button type="submit" class="btn btn-primary grab-start" data-action="run" data-jtbd-action="show-this-weeks-entries">${escapeHtml(s.grabAction)}</button>`,
  );
  out.push(`  <div data-state="success" data-result-role="table" data-tool-output>`);
  out.push(`    <p class="grab-meta">`);
  if (!searching) out.push(`      <span class="grab-browse-note">${escapeHtml(s.grabIdle)}</span>`);
  out.push(
    `      <span>${shown.length === 1 ? escapeHtml(s.grabCountOne) : escapeHtml(String(s.grabCountMany).replace("{n}", String(shown.length)))}</span>`,
  );
  if (lastChecked) {
    out.push(`      <span>${escapeHtml(String(s.grabChecked).replace("{date}", fmtDateString(lastChecked)))}</span>`);
  }
  out.push(
    `      <span class="grab-weekly" data-grab-count${weekly === null ? " hidden" : ""}>${weekly === null ? "" : escapeHtml(String(s.grabWeekly).replace("{n}", String(weekly)))}</span>`,
  );
  out.push(`    </p>`);
  if (noMatch) {
    out.push(`    <p class="grab-hint" data-state="success">${escapeHtml(String(s.grabNoMatch).replace("{q}", query))}</p>`);
  }
  if (result.length > 1 && result[0]?.type === "prompt") {
    out.push(`    <div class="copyall-row">`);
    out.push(
      `      <button type="button" class="btn btn-secondary copyall" data-action="copy-all" data-pack-count="${Number(result.length)}" data-done-label="${escapeHtml(String(s.copyAllDone).replace("{n}", String(result.length)))}">${escapeHtml(String(s.copyAllPro).replace("{n}", String(result.length)))}</button>`,
    );
    out.push(
      `      <p class="copyall-note" role="status" data-copyall-status hidden data-note-working="${escapeHtml(s.copyAllCheck)}" data-note-error="${escapeHtml(s.copyAllError)}"></p>`,
    );
    out.push(
      `      <p class="copyall-note" role="status" data-copyall-locked hidden>${escapeHtml(s.copyAllLocked)} <a class="quiet-link" href="/pricing/">${escapeHtml(s.copyAllPlansLink)}</a></p>`,
    );
    out.push(`    </div>`);
  }
  if (trends.length > 1) {
    out.push(`    <div class="trend-filter" role="group" aria-label="${escapeHtml(s.trendFilterLabel)}">`);
    out.push(
      `      <button type="submit" name="trend" value="" class="trend-chip${trend ? "" : " trend-chip-on"}" data-action="filter-trend" aria-pressed="${trend ? "false" : "true"}">${escapeHtml(s.trendFilterAll)}</button>`,
    );
    for (const name of trends) {
      out.push(
        `      <button type="submit" name="trend" value="${escapeHtml(name)}" class="trend-chip${trend === name ? " trend-chip-on" : ""}" data-action="filter-trend" aria-pressed="${trend === name ? "true" : "false"}">${escapeHtml(name)}</button>`,
      );
    }
    out.push(`    </div>`);
  }
  if (shown.length > 0) {
    const steps =
      type === "capcut" ? s.stepsCapcut : type === "vn" ? s.stepsVn : type === "prompt" ? s.stepsPrompt : s.stepsBio;
    out.push(
      `    <aside class="grab-guide" aria-label="${escapeHtml(s.stepsGuide)}"><p class="grab-guide-title">${escapeHtml(s.stepsGuide)}</p><ol class="grab-guide-list">`,
    );
    for (const step of steps ?? []) out.push(`      <li>${escapeHtml(step)}</li>`);
    out.push(`    </ol></aside>`);
  }
  out.push(`    <div class="entries">`);
  shown.forEach((entry, index) => out.push(entryRow(entry, index, s)));
  out.push(`    </div>`);
  out.push(`  </div>`);
  out.push(
    `  <p class="grab-footnote">${escapeHtml(s.grabArchiveLine)} <a class="quiet-link" href="/pricing/">${escapeHtml(s.grabArchiveLink)}</a> · <a class="quiet-link" href="/archive/capcut-templates/">${escapeHtml(s.archiveLink)}</a></p>`,
  );
  out.push(`  <script src="/grabber-actions.js" defer></script>`);
  out.push(`</form>`);
  return out.join("\n");
}
