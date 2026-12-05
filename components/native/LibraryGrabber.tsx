// The verified-library grabber: this site's one tool. The finder is a plain
// GET form (method GET, action "/"): "Show this week's entries" and every
// trend chip round-trip to the Worker, which answers with a full page of
// matched cards (backend/home-query.mjs). Search and browse are decided on
// the server, through the same task-word keyword map the
// /api/library/entries route uses — nothing in the finder depends on client
// JavaScript. This component renders the browse state (the chosen list's
// full week) as JSX children, mirroring lib/grabber-html.mjs — the one
// shared markup the Worker re-renders for the query state — so the first
// paint already carries real cards; copy, the QR toggle and the weekly
// take-away count stay progressive enhancements from /grabber-actions.js.
import { QRCodeSVG } from "qrcode.react";
import { Seal, fmtDate } from "./bits";
import { uiStringsFor } from "@/lib/ui-strings";
import { ENTRY_TYPES, type GrabEntry } from "@/lib/library";

type UiStrings = ReturnType<typeof uiStringsFor>;

export function LibraryGrabber({
  entries,
  initialType,
  id = "library",
}: {
  entries: GrabEntry[];
  initialType: GrabEntry["type"];
  id?: string;
}) {
  const t = uiStringsFor("en");
  const list = entries.filter((entry) => entry.type === initialType);
  const lastChecked = list.length ? (list.map((entry) => entry.checkedAt).sort().at(-1) ?? "") : "";
  const trends: string[] = [];
  for (const entry of list) if (entry.trend && !trends.includes(entry.trend)) trends.push(entry.trend);
  const steps =
    initialType === "capcut" ? t.stepsCapcut : initialType === "vn" ? t.stepsVn : initialType === "prompt" ? t.stepsPrompt : t.stepsBio;
  return (
    <form
      className="grabber"
      id={id}
      data-tool="verified-library"
      data-capability="verified-library"
      data-operation="dataset-query"
      data-state="success"
      data-copied={t.copied}
      data-weekly-template={t.grabWeekly}
      method="get"
      action="/"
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
            name="type"
            data-input-id="entry-type"
            autoComplete="off"
            defaultValue={initialType}
          >
            {ENTRY_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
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
            name="q"
            data-input-id="search"
            placeholder={t.grabSearchPlaceholder}
            defaultValue=""
            autoComplete="off"
          />
        </div>
      </div>
      <button type="submit" className="btn btn-primary grab-start" data-action="run" data-jtbd-action="show-this-weeks-entries">
        {t.grabAction}
      </button>
      <div data-state="success" data-result-role="table" data-tool-output>
        <p className="grab-meta">
          <span className="grab-browse-note">{t.grabIdle}</span>{" "}
          <span>{list.length === 1 ? t.grabCountOne : t.grabCountMany.replace("{n}", String(list.length))}</span>
          {lastChecked ? (
            <span>
              {" "}
              {t.grabChecked.replace("{date}", fmtDate(lastChecked))}
            </span>
          ) : null}{" "}
          <span className="grab-weekly" data-grab-count="" hidden></span>
        </p>
        {list.length > 1 && list[0]?.type === "prompt" ? (
          <div className="copyall-row">
            <button
              type="button"
              className="btn btn-secondary copyall"
              data-action="copy-all"
              data-pack-count={String(list.length)}
              data-done-label={t.copyAllDone.replace("{n}", String(list.length))}
            >
              {t.copyAllPro.replace("{n}", String(list.length))}
            </button>
            <p
              className="copyall-note"
              role="status"
              data-copyall-status
              hidden
              data-note-working={t.copyAllCheck}
              data-note-error={t.copyAllError}
            ></p>
            <p className="copyall-note" role="status" data-copyall-locked hidden>
              {t.copyAllLocked} <a className="quiet-link" href="/pricing/">{t.copyAllPlansLink}</a>
            </p>
          </div>
        ) : null}
        {trends.length > 1 ? (
          <div className="trend-filter" role="group" aria-label={t.trendFilterLabel}>
            <button type="submit" name="trend" value="" className="trend-chip trend-chip-on" data-action="filter-trend" aria-pressed="true">
              {t.trendFilterAll}
            </button>
            {trends.map((name) => (
              <button key={name} type="submit" name="trend" value={name} className="trend-chip" data-action="filter-trend" aria-pressed="false">
                {name}
              </button>
            ))}
          </div>
        ) : null}
        {list.length > 0 ? (
          <aside className="grab-guide" aria-label={t.stepsGuide}>
            <p className="grab-guide-title">{t.stepsGuide}</p>
            <ol className="grab-guide-list">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </aside>
        ) : null}
        <div className="entries">
          {list.map((entry, index) => (
            <GrabRow key={entry.id} entry={entry} index={index} t={t} />
          ))}
        </div>
      </div>
      <p className="grab-footnote">
        {t.grabArchiveLine} <a className="quiet-link" href="/pricing/">{t.grabArchiveLink}</a> ·{" "}
        <a className="quiet-link" href="/archive/capcut-templates/">{t.archiveLink}</a>
      </p>
      <script src="/grabber-actions.js" defer></script>
    </form>
  );
}

function GrabRow({ entry, index, t }: { entry: GrabEntry; index: number; t: UiStrings }) {
  return (
    <div className="entry" style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}>
      <Seal date={entry.checkedAt} size={56} uid={entry.id} />
      <div className="entry-main">
        <p className="entry-name">{entry.name}</p>
        <p className="entry-blurb">{entry.blurb}</p>
        <div className="entry-stats">
          {entry.trend ? <span className="chip chip-trend">{`${t.trendLabel}: ${entry.trend}`}</span> : null}
          {(entry.stats ?? []).map((stat, i) => (
            <span className="chip" key={`${stat}-${i}`}>
              {stat}
            </span>
          ))}
        </div>
        {entry.action.kind === "copy" ? (
          <details className="entry-details">
            <summary>{t.showPrompt}</summary>
            <pre className="entry-prompt">{entry.action.text}</pre>
          </details>
        ) : null}
      </div>
      <div className="entry-action">
        {entry.action.kind === "copy" ? (
          <button type="button" className="btn btn-primary btn-sm" data-action="copy" data-copy-text={entry.action.text}>
            {entry.action.label === "bio" ? t.copyBio : t.copyPrompt}
          </button>
        ) : entry.action.kind === "capcut-link" ? (
          <a className="btn btn-secondary btn-sm" data-action="open" href={entry.action.href} target="_blank" rel="noopener noreferrer">
            {t.openCapcut}
          </a>
        ) : (
          <a className="quiet-link" data-action="open" href={entry.action.href} target="_blank" rel="noopener noreferrer">
            {t.openVn}
          </a>
        )}
        {entry.action.kind === "capcut-link" ? <span className="entry-note">{t.capcutNote}</span> : null}
        {entry.action.kind === "vn-qr" ? <span className="entry-note">{t.vnNote}</span> : null}
        {entry.sourceUrl ? (
          <a className="quiet-link entry-source" href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">
            {t.source}
          </a>
        ) : null}
      </div>
      {entry.action.kind === "vn-qr" ? (
        <details className="qr-details">
          <summary className="qr-toggle-btn" data-action="scan" data-qr-show={t.qrShow} data-qr-hide={t.qrHide}>
            {t.qrShow}
          </summary>
          <div className="qr-wrap">
            <QRCodeSVG value={entry.action.href ?? ""} size={118} bgColor="#ffffff" fgColor="#201409" level="M" />
            <div>
              <p className="qr-caption">{t.qrCaption}</p>
              <p className="qr-note">{t.qrNote}</p>
            </div>
          </div>
        </details>
      ) : null}
    </div>
  );
}
