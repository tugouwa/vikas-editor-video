"use client";

// The verified-library grabber: this site's one tool. It serves this week's
// dated entries through the platform's dataset-query capability runner —
// pick a list, search, and each row carries its own copy / open / scan action.
import { useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { capabilityRunners } from "@/lib/capabilities";
import { ENTRY_TYPES, toDatasetRows, type GrabEntry } from "@/lib/library";
import { Seal, fmtDate } from "./bits";
import type { UiStrings } from "@/lib/ui-strings";

type RunnerResult =
  | { status: "success"; table: { columns: string[]; rows: { recordKey?: string }[] } }
  | { status: "empty" | "error"; message?: string };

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
  entries,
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
  const started = useRef(false);

  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const rowsById = result?.status === "success" ? result.table.rows : [];
  const shown = rowsById.map((r) => byId.get(r.recordKey ?? "")).filter((e): e is GrabEntry => Boolean(e));
  const lastChecked = shown.length ? shown.map((e) => e.checkedAt).sort().at(-1)! : "";

  async function run(nextType: GrabEntry["type"], nextQuery: string) {
    setTouched(true);
    if (!started.current) {
      started.current = true;
      logEvent("task-start", { type: nextType });
    }
    try {
      const dataset = toDatasetRows(entries.filter((e) => e.type === nextType));
      const res = (await capabilityRunners["verified-library"](
        { search: nextQuery },
        {
          params: { source: "latest-additions", pageSize: 25, searchColumns: ["0", "1", "2"], statusFilter: true },
          dataset,
        },
      )) as RunnerResult;
      setResult(res);
      if (res.status === "success") {
        logEvent("task-complete", { type: nextType, rows: res.table.rows.length });
      }
    } catch {
      setResult({ status: "error" });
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

  return (
    <div
      className="grabber"
      id={id}
      data-tool="verified-library"
      data-capability="verified-library"
      data-operation="dataset-query"
      data-state={touched ? (result?.status === "success" ? "success" : result?.status === "empty" ? "empty" : result?.status === "error" ? "error" : "working") : "idle"}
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

      {!touched ? (
        <>
          <button type="button" className="btn btn-primary grab-start" data-action="run" onClick={() => void run(type, query)}>
            {t.grabAction}
          </button>
          <p className="grab-hint" data-state="idle">
            {t.grabIdle}
          </p>
        </>
      ) : result?.status === "empty" ? (
        <p className="grab-hint" data-state="empty">
          {t.grabEmpty}
        </p>
      ) : result?.status === "error" ? (
        <p className="grab-error" data-state="error" role="alert">
          {t.grabError}
        </p>
      ) : result?.status === "success" ? (
        <div data-state="success" data-result-role="table">
          <p className="grab-meta">
            <span>{shown.length === 1 ? t.grabCountOne : t.grabCountMany.replace("{n}", String(shown.length))}</span>
            {lastChecked ? <span>{t.grabChecked.replace("{date}", fmtDate(lastChecked))}</span> : null}
          </p>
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
        {entry.stats.length ? (
          <div className="entry-stats">
            {entry.stats.map((s, i) => (
              <span className="chip" key={i}>
                {s}
              </span>
            ))}
          </div>
        ) : null}
        {entry.action.kind === "copy" ? (
          <details className="entry-details">
            <summary>{t.showPrompt}</summary>
            <pre className="entry-prompt">{entry.action.text}</pre>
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
        {entry.action.kind === "capcut-link" ? <span className="entry-note">{t.capcutNote}</span> : null}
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
