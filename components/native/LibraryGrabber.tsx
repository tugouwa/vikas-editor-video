"use client";

// The verified-library grabber: this site's one tool. Its primary action
// (data-jtbd-action) runs a real server query — it fetches
// /api/library/entries, which the Worker answers from the same checked
// datasets the library pages publish — and lands on a terminal state on
// any response: rows on success, an honest error line otherwise. Pick a
// list, search, filter by trend; each row carries its own copy / open /
// scan action. Full-pack copying of a prompt trend is a Pro action checked
// server-side against the signed-in plan.
import { useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ENTRY_TYPES, type GrabEntry } from "@/lib/library";
import { Seal, fmtDate } from "./bits";
import type { UiStrings } from "@/lib/ui-strings";

type RunnerResult =
  | {
      status: "success";
      table: { columns: string[]; rows: { recordKey?: string }[] };      entries: GrabEntry[];
      week?: string;
    }
  | { status: "error"; message?: string };

type CopyAllState = { state: "idle" | "working" | "done" | "locked" | "error"; n?: number };

// Silent looping previews rendered by this site's own reel engine, one of
// three styles picked stably per entry id.
const REEL_PREVIEWS = [
  "/previews/new-year-countdown.mp4",
  "/previews/fireworks.mp4",
  "/previews/party.mp4",
];

function previewSrc(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return REEL_PREVIEWS[h % REEL_PREVIEWS.length];
}

function ExportSteps({ t }: { t: UiStrings }) {
  return (
    <ol className="entry-steps">
      <li>{t.entryStep1}</li>
      <li>{t.entryStep2}</li>
      <li>{t.entryStep3}</li>
      <li>{t.entryStep4}</li>
    </ol>
  );
}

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

export function LibraryGrabber({
  initialType,
  qrInline = false,
  id = "library",
  t,
}: {
  entries: GrabEntry[];
  initialType: GrabEntry["type"];
  qrInline?: boolean;
  id?: string;
  t: UiStrings;
}) {
  const [type, setType] = useState<GrabEntry["type"]>(initialType);
  const [query, setQuery] = useState("");
  const [touched, setTouched] = useState(false);
  const [result, setResult] = useState<RunnerResult | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openQr, setOpenQr] = useState<string | null>(null);
  const [trendFilter, setTrendFilter] = useState<string>("");
  const [copyAll, setCopyAll] = useState<CopyAllState>({ state: "idle" });
  const started = useRef(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const matched = result?.status === "success" ? result.entries : [];
  // True while the server query is in flight: the button shows it and the
  // status line below spells it out.
  const working = touched && result === null;
  const shown = trendFilter ? matched.filter((e) => e.trend === trendFilter) : matched;
  const lastChecked = shown.length ? shown.map((e) => e.checkedAt).sort().at(-1)! : "";
  const trends = useMemo(() => {
    const seen: string[] = [];
    for (const e of matched) if (e.trend && !seen.includes(e.trend)) seen.push(e.trend);
    return seen;
  }, [matched]);

  async function run(nextType: GrabEntry["type"], nextQuery: string, scrollTo = false) {
    setTouched(true);
    setTrendFilter("");
    setCopyAll({ state: "idle" });
    if (!nextType) {
      setResult({ status: "error", message: t.grabNoList });
      return;
    }
    if (!nextQuery.trim()) {
      setResult({ status: "error", message: t.grabNoQuery });
      return;
    }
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
      const found = Array.isArray(data?.entries) ? (data!.entries as GrabEntry[]) : null;
      if (!res.ok || !found) {
        setResult({ status: "error", message: t.grabError });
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
      setResult({ status: "error", message: t.grabError });
    }
  }

  function onTypeChange(value: GrabEntry["type"]) {
    setType(value);
    void run(value, query);
  }
  function onQueryChange(value: string) {
    setQuery(value);
    void run(type, value);
  }

  async function onCopy(entry: GrabEntry) {
    if (entry.action.kind !== "copy") return;
    const ok = await copyText(entry.action.text);
    if (ok) {
      setCopiedId(entry.id);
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
            onChange={(e) => onTypeChange(e.target.value as GrabEntry["type"])}
          >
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
        onClick={() => void run(type, query, true)}
      >
        {t.grabAction}
      </button>
      {!touched ? (
        <p className="grab-hint" data-state="idle">
          {t.grabIdle}
        </p>
      ) : result?.status === "error" ? (
        <p className="grab-error" data-state="error" data-tool-output role="alert">
          {result.message || t.grabError}
        </p>
      ) : result?.status === "success" ? (
        <div data-state="success" data-result-role="table" data-tool-output ref={resultsRef}>
          <p className="grab-meta">
            <span>{shown.length === 1 ? t.grabCountOne : t.grabCountMany.replace("{n}", String(shown.length))}</span>
            {lastChecked ? <span>{t.grabChecked.replace("{date}", fmtDate(lastChecked))}</span> : null}
          </p>
          {result.entries.length === 0 ? (
            <p className="grab-hint" data-state="success">
              {t.grabNoMatch.replace("{q}", query.trim())}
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
          {trends.length > 1 ? (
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
  t,
}: {
  entry: GrabEntry;
  index: number;
  qrInline: boolean;
  qrOpen: boolean;
  copied: boolean;
  onCopy: () => void;
  onToggleQr: () => void;
  t: UiStrings;
}) {
  const qrVisible = qrInline || qrOpen;
  return (
    <div className="entry" style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}>
      <Seal date={entry.checkedAt} size={56} uid={entry.id} />
      <div className="entry-main">
        <p className="entry-name">{entry.name}</p>
        <p className="entry-blurb">{entry.blurb}</p>
        <figure className="entry-media">
          {entry.type === "prompt" ? (
            <img src="/images/gemini-selfie.png" alt={t.previewAlt} loading="lazy" />
          ) : entry.type === "bio" ? (
            <img src="/images/bio-phone.png" alt={t.previewAlt} loading="lazy" />
          ) : (
            <video src={previewSrc(entry.id)} muted loop autoPlay playsInline preload="metadata" aria-label={t.previewAlt} />
          )}
          <figcaption className="entry-stats entry-stats-over">
            {entry.trend ? (
              <span className="chip chip-trend">{`${t.trendLabel}: ${entry.trend}`}</span>
            ) : null}
            {entry.stats.map((s, i) => (
              <span className="chip" key={i}>
                {s}
              </span>
            ))}
          </figcaption>
        </figure>
        {entry.action.kind === "copy" ? (
          <>
            <details className="entry-details">
              <summary>{t.showPrompt}</summary>
              <pre className="entry-prompt">{entry.action.text}</pre>
            </details>
            <details className="entry-details">
              <summary>{t.stepsTitle}</summary>
              <ExportSteps t={t} />
            </details>
          </>
        ) : null}
        {entry.action.kind === "capcut-link" ? (
          <details className="entry-details">
            <summary>{t.stepsTitle}</summary>
            <ExportSteps t={t} />
          </details>
        ) : null}
      </div>
      <div className="entry-action">
        {entry.action.kind === "copy" ? (
          <button type="button" className="btn btn-primary btn-sm" data-action="copy" onClick={onCopy}>
            {copied ? t.copied : entry.action.label === "prompt" ? t.copyPrompt : t.copyBio}
          </button>
        ) : entry.action.kind === "capcut-link" ? (
          <a
            className="btn btn-secondary btn-sm"
            data-action="open"
            href={entry.action.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.openCapcut}
          </a>
        ) : (
          <>
            {!qrInline ? (
              <button type="button" className="btn btn-secondary btn-sm" data-action="scan" aria-expanded={qrOpen} onClick={onToggleQr}>
                {qrOpen ? t.qrHide : t.qrShow}
              </button>
            ) : null}
            <a className="quiet-link" data-action="open" href={entry.action.href} target="_blank" rel="noopener noreferrer">
              {t.openVn}
            </a>
          </>
        )}
        {entry.action.kind === "vn-qr" ? <span className="entry-note">{t.vnNote}</span> : null}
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
