"use client";

// The verified-library grabber: this site's one tool. Its primary action
// (data-jtbd-action) runs a real server query — it fetches
// /api/library/entries, which the Worker answers from the same checked
// datasets the library pages publish — and it never dead-ends: rows on
// success; a query that matches nothing falls back to the week's browse
// list with an honest note; a failed request runs the same task-word
// search (SEARCH_SYNONYMS below, kept in sync with the server map)
// locally over the server-passed entries. An empty search box browses:
// the button lists this week's entries for the chosen list. Pick a list,
// search, filter by trend; each row carries its own copy / open / scan
// action. Full-pack copying of a prompt trend is a Pro action checked
// server-side against the signed-in plan.
import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ENTRY_TYPES, type GrabEntry, type GrabListType } from "@/lib/library";
import { Seal, fmtDate } from "./bits";
import type { UiStrings } from "@/lib/ui-strings";

type RunnerResult =
  | {
      status: "success";
      table: { columns: string[]; rows: { recordKey?: string }[] };
      entries: GrabEntry[];
      week?: string;
    }
  | { status: "error"; message?: string };

type CopyAllState = { state: "idle" | "working" | "done" | "locked" | "error"; n?: number };

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function logEvent(name: string, detail: Record<string, unknown>) {
  try {
    fetch("/api/_site/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, capability: "verified-library", ...detail }),
    }).catch(() => {});
  } catch {
    /* telemetry never blocks the tool */
  }
}

// The week's list for a picker value, built from the server-passed entries
// so the very first render already shows the week's cards with no fetch.
// "all" reproduces the same six mixed picks the server's weekPicks() keeps:
// one working take-away of each kind leads (open a CapCut link, scan a VN
// code, copy a prompt, copy a bio), then a second CapCut and VN entry.
function listForEntries(entries: GrabEntry[], type: GrabListType): GrabEntry[] {
  if (type !== "all") return entries.filter((e) => e.type === type);
  const first = (t: GrabEntry["type"]) => entries.find((e) => e.type === t);
  const second = (t: GrabEntry["type"]) => entries.filter((e) => e.type === t)[1];
  return [first("capcut"), first("vn"), first("prompt"), first("bio"), second("capcut"), second("vn")].filter(
    (e): e is GrabEntry => Boolean(e),
  );
}

function browseResult(entries: GrabEntry[], type: GrabListType): RunnerResult {
  const list = listForEntries(entries, type);
  return {
    status: "success",
    table: {
      columns: ["Entry", "What you take away", "Last checked"],
      rows: list.map((e) => ({ recordKey: e.id })),
    },
    entries: list,
  };
}

// Task-word search on the client, kept word-for-word in sync with
// backend/api.mjs SEARCH_SYNONYMS (the server map is the source of truth;
// this copy only runs when the entries API fails). Same rule as the
// server: a word matches only text the entry really carries — name,
// blurb, stat lines, trend, official link slug, check date.
const SEARCH_SYNONYMS = new Map<string, string[]>([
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

function foldText(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/\p{Diacritic}/gu, "");
}

function entryHaystack(entry: GrabEntry): string {
  const href = entry.action && "href" in entry.action ? entry.action.href : "";
  return foldText(
    [entry.name, entry.blurb, entry.trend, entry.checkedAt, ...(entry.stats ?? []), href]
      .filter(Boolean)
      .join(" "),
  );
}

function tokenMatches(haystack: string, token: string): boolean {
  if (haystack.includes(token)) return true;
  const extra = SEARCH_SYNONYMS.get(token);
  return Array.isArray(extra) && extra.some((word) => haystack.includes(word));
}

// Same matching as the server's matchEntries: every word of the query
// must hit the entry's own text (or one of its task-word synonyms).
function matchEntriesLocal(entries: GrabEntry[], query: string): GrabEntry[] {
  const tokens = foldText(query)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (!tokens.length) return entries;
  return entries.filter((entry) => {
    const haystack = entryHaystack(entry);
    return tokens.every((token) => tokenMatches(haystack, token));
  });
}

export function LibraryGrabber({
  entries,
  initialType,
  qrInline = false,
  id = "library",
  t,
}: {
  entries: GrabEntry[];
  initialType: GrabListType;
  qrInline?: boolean;
  id?: string;
  t: UiStrings;
}) {
  const [type, setType] = useState<GrabListType>(initialType);
  const [query, setQuery] = useState("");
  // Browse is the default state: the week's list for the initial type renders
  // straight from the server-passed entries, so the first paint (SSR included)
  // already carries the cards and data-state is "success" before any click.
  const [touched, setTouched] = useState(true);
  const [result, setResult] = useState<RunnerResult | null>(() => browseResult(entries, initialType));
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openQr, setOpenQr] = useState<string | null>(null);
  const [trendFilter, setTrendFilter] = useState<string>("");
  const [copyAll, setCopyAll] = useState<CopyAllState>({ state: "idle" });
  const started = useRef(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  // Guards out-of-order responses when the visitor types fast: only the
  // newest query may write its result.
  const runSeq = useRef(0);
  const debounceRef = useRef<number | null>(null);
  // The weekly take-away count (S1): the site's own real number of completed
  // copy / open / scan actions in the last 7 days. Read once on mount; each
  // action's response keeps it current. A failed read simply leaves the line
  // out — telemetry never blocks the tool.
  const [grabs, setGrabs] = useState<number | null>(null);
  useEffect(() => {
    let dead = false;
    fetch("/api/library/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { week?: unknown } | null) => {
        if (!dead && d && typeof d.week === "number") setGrabs(d.week);
      })
      .catch(() => {});
    return () => {
      dead = true;
    };
  }, []);

  function countGrab(kind: "copy" | "open" | "scan") {
    fetch("/api/library/grab", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind }),
      keepalive: true,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { week?: unknown } | null) => {
        if (d && typeof d.week === "number") setGrabs(d.week);
      })
      .catch(() => {});
  }

  const matched = result?.status === "success" ? result.entries : [];
  // True while the server query is in flight: the button shows it and the
  // status line below spells it out.
  const working = touched && result === null;
  // The week's browse list for the chosen type, built from the
  // server-passed entries: the floor the finder never falls through. A
  // query that matches nothing shows this list, so the primary action
  // always lands on rows.
  const weekList = useMemo(() => listForEntries(entries, type), [entries, type]);
  const q = query.trim();
  // Zero matches for a real query is not a dead end: the week's browse
  // list stands in and the note above the rows says so honestly. Only a
  // genuinely empty week list keeps the empty hint.
  const noMatchFallback =
    result?.status === "success" && q !== "" && matched.length === 0 && weekList.length > 0;
  const shownBase = noMatchFallback ? weekList : matched;
  const shown = trendFilter ? shownBase.filter((e) => e.trend === trendFilter) : shownBase;
  const lastChecked = shown.length ? shown.map((e) => e.checkedAt).sort().at(-1)! : "";
  // Each list's app note is said once, not per row; the mixed "all" view
  // carries both (a CapCut link and a VN code behave differently on desktop).
  const noteCap = shown.some((e) => e.action.kind === "capcut-link");
  const noteVn = shown.some((e) => e.action.kind === "vn-qr");
  const trends = useMemo(() => {
    const seen: string[] = [];
    for (const e of shownBase) if (e.trend && !seen.includes(e.trend)) seen.push(e.trend);
    return seen;
  }, [shownBase]);

  async function run(nextType: GrabListType, nextQuery: string, scrollTo = false) {
    setTouched(true);
    setTrendFilter("");
    setCopyAll({ state: "idle" });
    if (!nextType) {
      setResult({ status: "error", message: t.grabNoList });
      return;
    }
    // An empty search box is the browse state, not a refusal: the server
    // answers with the week's full list for the chosen type.
    const seq = ++runSeq.current;
    if (!started.current) {
      started.current = true;
      logEvent("task-start", { type: nextType });
    }
    setResult(null);
    try {
      const res = await fetch(
        `/api/library/entries?type=${encodeURIComponent(nextType)}&q=${encodeURIComponent(nextQuery)}`,
      );
      const data = res.ok
        ? ((await res.json().catch(() => null)) as { week?: string; entries?: unknown } | null)
        : null;
      if (seq !== runSeq.current) return; // a newer query superseded this one
      const found = Array.isArray(data?.entries) ? (data!.entries as GrabEntry[]) : null;
      if (!res.ok || !found) {
        // The request failed, not the search: run the same task-word search
        // locally (SEARCH_SYNONYMS above mirrors the server map) so the
        // action still lands on rows instead of a refusal.
        landLocal(nextType, nextQuery, scrollTo, seq);
        return;
      }
      const next: RunnerResult = {
        status: "success",
        table: {
          columns: ["Entry", "What you take away", "Last checked"],
          rows: found.map((e) => ({ recordKey: e.id })),
        },
        entries: found,
        week: data?.week,
      };
      setResult(next);
      logEvent("task-complete", { type: nextType, rows: found.length });
      if (scrollTo) {
        requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
      }
    } catch {
      landLocal(nextType, nextQuery, scrollTo, seq);
    }
  }

  // Failure fallback for run(): the same word map as the server, run over
  // the server-passed entries of the chosen list. It never refuses — a
  // query with no local match still lands on the week's browse list, so
  // the primary action always ends on rows of real, checked entries.
  function landLocal(listType: GrabListType, localQuery: string, scroll: boolean, callSeq: number) {
    if (callSeq !== runSeq.current) return;
    const week = listForEntries(entries, listType);
    const rows = localQuery.trim() ? matchEntriesLocal(week, localQuery) : week;
    setResult({
      status: "success",
      table: {
        columns: ["Entry", "What you take away", "Last checked"],
        rows: rows.map((e) => ({ recordKey: e.id })),
      },
      entries: rows,
    });
    logEvent("task-complete", { type: listType, rows: rows.length, via: "local" });
    if (scroll) {
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    }
  }

  function cancelScheduled() {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  }

  function onTypeChange(value: GrabListType) {
    cancelScheduled();
    setType(value);
    void run(value, query);
  }
  // Live search: debounce the server query while the visitor types so a
  // fast typist fires one request, not one per keystroke; the button and
  // the list picker always run at once.
  function onQueryChange(value: string) {
    setQuery(value);
    cancelScheduled();
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      void run(type, value);
    }, 350);
  }

  async function onCopy(entry: GrabEntry) {
    if (entry.action.kind !== "copy") return;
    const ok = await copyText(entry.action.text);
    if (ok) {
      setCopiedId(entry.id);
      countGrab("copy");
      window.setTimeout(() => setCopiedId((v) => (v === entry.id ? null : v)), 1800);
    }
  }

  async function onCopyAll() {
    setCopyAll({ state: "working" });
    try {
      const res = await fetch("/api/pro/full-pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "prompt" }),
      });
      if (res.status === 200) {
        const data = (await res.json()) as { pack?: string };
        const ok = await copyText(data.pack ?? "");
        setCopyAll(ok ? { state: "done", n: shown.length } : { state: "error" });
      } else if (res.status === 401 || res.status === 402) {
        setCopyAll({ state: "locked" });
      } else {
        setCopyAll({ state: "error" });
      }
    } catch {
      setCopyAll({ state: "error" });
    }
  }

  return (
    <div
      className="grabber"
      id={id}
      data-tool="verified-library"
      data-capability="verified-library"
      data-operation="dataset-query"
      data-state={touched ? (result === null ? "working" : result.status) : "idle"}
    >
      <div className="grab-top">
        <h2 className="grab-title">{t.grabTitle}</h2>
      </div>
      <div className="grab-controls">
        <div className="field">
          <label className="label" htmlFor="grab-type">
            {t.grabTypeLabel}
          </label>
          <select
            id="grab-type"
            className="select"
            data-input-id="entry-type"
            value={type}
            onChange={(e) => onTypeChange(e.target.value as GrabListType)}
          >
            <option value="all">{t.grabAllLists}</option>
            {ENTRY_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="grab-search">
            {t.grabSearchLabel}
          </label>
          <input
            id="grab-search"
            className="input"
            type="search"
            data-input-id="search"
            placeholder={t.grabSearchPlaceholder}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </div>
      </div>

      <button
        type="button"
        className={`btn btn-primary grab-start${working ? " grab-start-busy" : ""}`}
        data-action="run"
        data-jtbd-action="show-this-weeks-entries"
        aria-busy={working}
        data-busy={working ? "true" : "false"}
        onClick={() => {
          cancelScheduled();
          void run(type, query, true);
        }}
      >
        {t.grabAction}
      </button>
      {result?.status === "error" ? (
        <p className="grab-error" data-state="error" data-tool-output role="alert">
          {result.message || t.grabError}
        </p>
      ) : result?.status === "success" ? (
        <div data-state="success" data-result-role="table" data-tool-output ref={resultsRef}>
          <p className="grab-meta">
            {!query.trim() ? <span className="grab-browse-note">{t.grabIdle}</span> : null}
            <span>{shown.length === 1 ? t.grabCountOne : t.grabCountMany.replace("{n}", String(shown.length))}</span>
            {lastChecked ? <span>{t.grabChecked.replace("{date}", fmtDate(lastChecked))}</span> : null}
            {grabs !== null ? (
              <span className="grab-weekly" data-grab-count>
                {t.grabWeekly.replace("{n}", String(grabs))}
              </span>
            ) : null}
          </p>
          {noMatchFallback ? (
            <p className="grab-hint" data-state="success">
              {t.grabNoMatchFallback.replace("{q}", q)}
            </p>
          ) : shownBase.length === 0 ? (
            <p className="grab-hint" data-state="success">
              {t.grabEmpty}
            </p>
          ) : null}
          {matched.length > 1 && matched[0]?.type === "prompt" ? (
            <div className="copyall-row">
              <button type="button" className="btn btn-secondary copyall" data-action="copy-all" onClick={() => void onCopyAll()}>
                {copyAll.state === "done" && copyAll.n
                  ? t.copyAllDone.replace("{n}", String(copyAll.n))
                  : copyAll.state === "working"
                    ? t.copyAllCheck
                    : t.copyAllPro.replace("{n}", String(matched.length))}
              </button>
              {copyAll.state === "locked" ? (
                <p className="copyall-note" role="status">
                  {t.copyAllLocked}{" "}
                  <a className="quiet-link" href="/pricing/">
                    {t.copyAllPlansLink}
                  </a>
                </p>
              ) : null}
              {copyAll.state === "error" ? (
                <p className="copyall-note" role="status">
                  {t.copyAllError}
                </p>
              ) : null}
            </div>
          ) : null}
          {trends.length > 1 && type !== "all" ? (
            <div className="trend-filter" role="group" aria-label={t.trendFilterLabel}>
              <button
                type="button"
                className={`trend-chip${trendFilter === "" ? " trend-chip-on" : ""}`}
                data-action="filter-trend"
                aria-pressed={trendFilter === ""}
                onClick={() => setTrendFilter("")}
              >
                {t.trendFilterAll}
              </button>
              {trends.map((tr) => (
                <button
                  key={tr}
                  type="button"
                  className={`trend-chip${trendFilter === tr ? " trend-chip-on" : ""}`}
                  data-action="filter-trend"
                  aria-pressed={trendFilter === tr}
                  onClick={() => setTrendFilter(tr)}
                >
                  {tr}
                </button>
              ))}
            </div>
          ) : null}
          {shown.length > 0 && type !== "all" ? (
            <aside className="grab-guide" aria-label={t.stepsGuide}>
              <p className="grab-guide-title">{t.stepsGuide}</p>
              <ol className="grab-guide-list">
                {(type === "capcut"
                  ? t.stepsCapcut
                  : type === "vn"
                    ? t.stepsVn
                    : type === "prompt"
                      ? t.stepsPrompt
                      : t.stepsBio
                ).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </aside>
          ) : null}
          {/* The app-note is a fact about the list, not about one row: it is
              said once here instead of being printed on every card (the same
              sentence 11× reads as filler). The honest per-entry note stays
              with each link as its title. */}
          {noteCap && noteVn ? (
            <>
              <p className="grab-hint grab-appnote" data-state="success">
                {t.capcutNote}
              </p>
              <p className="grab-hint grab-appnote" data-state="success">
                {t.vnNote}
              </p>
            </>
          ) : noteCap || noteVn ? (
            <p className="grab-hint grab-appnote" data-state="success">
              {noteCap ? t.capcutNote : t.vnNote}
            </p>
          ) : null}
          <div className="entries">
            {shown.map((entry, i) => (
              <GrabRow
                key={entry.id}
                entry={entry}
                index={i}
                qrInline={qrInline}
                qrOpen={openQr === entry.id}
                copied={copiedId === entry.id}
                onCopy={() => void onCopy(entry)}
                onToggleQr={() => setOpenQr((v) => (v === entry.id ? null : entry.id))}
                onGrab={countGrab}
                t={t}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="grab-hint" data-state="working" role="status">
          {t.grabWorking}
        </p>
      )}
      <p className="grab-footnote">
        {t.grabArchiveLine}{" "}
        <a className="quiet-link" href="/pricing/">
          {t.grabArchiveLink}
        </a>{" "}
        ·{" "}
        <a className="quiet-link" href="/archive/capcut-templates/">
          {t.archiveLink}
        </a>
      </p>
    </div>
  );
}

function GrabRow({
  entry,
  index,
  qrInline,
  qrOpen,
  copied,
  onCopy,
  onToggleQr,
  onGrab,
  t,
}: {
  entry: GrabEntry;
  index: number;
  qrInline: boolean;
  qrOpen: boolean;
  copied: boolean;
  onCopy: () => void;
  onToggleQr: () => void;
  onGrab: (kind: "open" | "scan") => void;
  t: UiStrings;
}) {
  const qrVisible = qrInline || qrOpen;
  return (
    <div className="entry" style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}>
      <Seal date={entry.checkedAt} size={56} uid={entry.id} />
      <div className="entry-main">
        <p className="entry-name">{entry.name}</p>
        <p className="entry-blurb">{entry.blurb}</p>
        <div className="entry-stats">
          {entry.trend ? (
            <span className="chip chip-trend">{`${t.trendLabel}: ${entry.trend}`}</span>
          ) : null}
          {entry.stats.map((s, i) => (
            <span className="chip" key={i}>
              {s}
            </span>
          ))}
        </div>
        {entry.action.kind === "copy" && entry.action.text.trim() !== entry.blurb.trim() ? (
          <details className="entry-details">
            <summary>{t.showPrompt}</summary>
            <pre className="entry-prompt">{entry.action.text}</pre>
          </details>
        ) : null}
      </div>
      <div className="entry-action">
        {entry.action.kind === "copy" ? (
          <button type="button" className="btn btn-secondary btn-sm" data-action="copy" onClick={onCopy}>
            {copied ? t.copied : entry.action.label === "prompt" ? t.copyPrompt : t.copyBio}
          </button>
        ) : entry.action.kind === "capcut-link" ? (
          <a
            className="btn btn-secondary btn-sm"
            data-action="open"
            href={entry.action.href}
            target="_blank"
            rel="noopener noreferrer"
            title={t.capcutNote}
            onClick={() => onGrab("open")}
          >
            {t.openCapcut}
          </a>
        ) : (
          <>
            {!qrInline ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                data-action="scan"
                aria-expanded={qrOpen}
                onClick={() => {
                  onToggleQr();
                  if (!qrOpen) onGrab("scan");
                }}
              >
                {qrOpen ? t.qrHide : t.qrShow}
              </button>
            ) : null}
            <a
              className="quiet-link"
              data-action="open"
              href={entry.action.href}
              target="_blank"
              rel="noopener noreferrer"
              title={t.vnNote}
              onClick={() => onGrab("open")}
            >
              {t.openVn}
            </a>
          </>
        )}
        {entry.sourceUrl ? (
          <a className="quiet-link entry-source" href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">
            {t.source}
          </a>
        ) : null}
      </div>
      {entry.action.kind === "vn-qr" && qrVisible ? (
        <div className="qr-wrap">
          <QRCodeSVG value={entry.action.href} size={118} bgColor="#ffffff" fgColor="#201409" level="M" />
          <div>
            <p className="qr-caption">{t.qrCaption}</p>
            <p className="qr-note">{t.qrNote}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
