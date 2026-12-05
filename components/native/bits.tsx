// Shared server-side page primitives: the dated stamp seal, rich text with
// approved inline links, section heads, steps, real data tables, FAQ lists,
// media cards and CTA rows. Every page composes from these.
import type { ReactNode } from "react";
import type { PageContent, PageCta, PageSection, PageTable } from "@/lib/content";
import type { UiStrings } from "@/lib/ui-strings";
import { CheckoutLink } from "./PricingBits";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

/** The site's signature stamp: a maroon double ring, the check date around
 * it, a green check at the centre, tilted like a rubber stamp. */
export function Seal({ date, size = 72, uid }: { date: string; size?: number; uid: string }) {
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const label = m ? `Checked ${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : "Checked";
  const pid = `seal-path-${uid}`;
  return (
    <span className="seal" role="img" aria-label={label} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" focusable="false">
        <circle cx="50" cy="50" r="47" fill="rgba(255,255,255,0.92)" stroke="#8a1c2e" strokeWidth="4" />
        <circle cx="50" cy="50" r="31" fill="none" stroke="#8a1c2e" strokeWidth="2" />
        {size >= 72 ? (
          <>
            <path id={pid} d="M50,50 m-38.5,0 a38.5,38.5 0 1,1 77,0 a38.5,38.5 0 1,1 -77,0" fill="none" />
            <text fontSize="13.5" fontWeight="700" fill="#8a1c2e" fontFamily="'Nunito Sans','Segoe UI',sans-serif">
              <textPath href={pid} startOffset="50">{label}</textPath>
            </text>
          </>
        ) : null}
        <path d="M36 50l9 9l19 -21" fill="none" stroke="#0b6e4f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** Approved body text with its inline markdown links rendered as anchors. */
export function RichText({ text, className, as: Tag = "p" }: { text: string; className?: string; as?: "p" | "div" | "span" }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return (
    <Tag className={className}>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (m) {
          const external = /^https?:/i.test(m[2]);
          return (
            <a
              key={i}
              className="quiet-link"
              href={m[2]}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {m[1]}
            </a>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </Tag>
  );
}

/** A long body (the disclaimer, 100+ words) set as sentence-grouped paragraphs a visitor can scan. */
export function Prose({ text, className = "lead muted" }: { text: string; className?: string }) {
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z["])/);
  const paras: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) {
    paras.push(sentences.slice(i, i + 2).join(" "));
  }
  return (
    <>
      {paras.map((para, i) => (
        <RichText key={i} text={para} className={className} />
      ))}
    </>
  );
}

export function SectionHead({ section, leadClass = "lead muted", prose = false }: { section: PageSection; leadClass?: string; prose?: boolean }) {
  return (
    <div className="section-head">
      <h2 className="title">{section.title}</h2>
      {section.body ? (
        prose ? (
          <Prose text={section.body} className={leadClass} />
        ) : (
          <RichText text={section.body} className={leadClass} />
        )
      ) : null}
    </div>
  );
}

export function Steps({ steps }: { steps: NonNullable<PageSection["steps"]> }) {
  return (
    <ol className="steps">
      {steps.map((step, i) => (
        <li className="step" key={i}>
          <div>
            <h3>{step.title}</h3>
            <RichText text={step.body} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function DataTable({
  table,
  compact = false,
  t,
  dated = true,
}: {
  table: PageTable;
  compact?: boolean;
  t: UiStrings;
  dated?: boolean;
}) {
  const nCols = table.columns.length;
  const flat = table.rows.every((r) => r.cells.length === nCols);
  return (
    <div>
      <div className="table-scroll">
        <table className="data" style={compact ? { fontSize: ".85rem" } : undefined}>
          <thead>
            <tr>
              {table.columns.map((c, i) => (
                <th key={i} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, ri) => {
              return (
              <tr key={ri}>
                {row.cells.map((cell, ci) => {
                  const cellContent =
                    ci === 0 && row.sourceUrl ? (
                      <a className="quiet-link" href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                        {cell}
                      </a>
                    ) : (
                      cell
                    );
                  return ci === 0 && (!flat || table.columns[0].trim() === "") ? (
                    <th key={ci} scope="row" className="rowhead">
                      {cellContent}
                    </th>
                  ) : (
                    <td key={ci} style={compact ? { padding: "6px 10px" } : undefined}>
                      {row.status && cell.trim() === "" ? (
                        <span className={row.status === "working" ? "status-working" : "status-removed"}>
                          {row.status === "working"
                            ? t.statusWorking
                            : row.status === "expired"
                              ? t.statusExpired
                              : t.statusUnconfirmed}
                        </span>
                      ) : null}
                      {cellContent}
                    </td>
                  );
                })}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {dated && table.lastCheckedAt ? (
        <p className="table-note">
          {t.tableChecked} <time dateTime={table.lastCheckedAt}>{fmtDate(table.lastCheckedAt)}</time>.
        </p>
      ) : null}
    </div>
  );
}

export function Faq({ items, heading }: { items: { question: string; answer: string }[]; heading: string }) {
  if (!items?.length) return null;
  return (
    <section className="section-tight">
      <div className="container">
        <h2 className="title">{heading}</h2>
        <div className="faq">
          {items.map((item, i) => (
            <details key={i} data-copy="faq">
              <summary>{item.question}</summary>
              <RichText text={item.answer} />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function MediaCard({
  image,
  sealDate,
  sealUid,
  className,
}: {
  image: { src: string; alt: string; caption?: string };
  sealDate?: string;
  sealUid?: string;
  className?: string;
}) {
  return (
    <figure className={`media-card ${className ?? ""}`}>
      {sealDate && sealUid ? <Seal date={sealDate} size={78} uid={sealUid} /> : null}
      <img src={image.src} alt={image.alt} width={867} height={1300} loading="lazy" />
      {image.caption ? <figcaption>{image.caption}</figcaption> : null}
    </figure>
  );
}

export function CtaRow({ ctas, t, quietAll = false }: { ctas: PageCta[]; t: UiStrings; quietAll?: boolean }) {
  if (!ctas?.length) return null;
  return (
    <div className="cta-row">
      {ctas.map((cta, i) => {
        if (cta.action === "checkout" && cta.product) {
          return <CheckoutLink key={i} t={t} />;
        }
        return (
          <a key={i} className={cta.primary && !quietAll ? "btn btn-primary" : "quiet-link"} href={cta.href}>
            {cta.label}
          </a>
        );
      })}
    </div>
  );
}

/** The finder lives on the home page; a guide page hands the reader there
 * with one short card instead of embedding the whole tool again. */
export function FinderLink({
  title,
  line,
  cta,
  id = "library",
}: {
  title: string;
  line: string;
  cta: string;
  id?: string;
}) {
  return (
    <section id={id} className="section-tight" aria-label={title}>
      <div className="container">
        <div className="closing">
          <div>
            <h2>{title}</h2>
            <p className="muted">{line}</p>
          </div>
          <a className="btn btn-primary" href="/">
            {cta}
          </a>
        </div>
      </div>
    </section>
  );
}

export function Closing({
  title,
  body,
  actionLabel,
  targetId,
  id,
}: {
  title: string;
  body?: string;
  actionLabel: string;
  targetId: string;
  id?: string;
}) {
  return (
    <section className="section-tight" id={id}>
      <div className="container">
        <div className="closing">
          <div>
            <h2>{title}</h2>
            {body ? <RichText text={body} /> : null}
          </div>
          <a className="btn btn-primary" href={`#${targetId}`}>
            {actionLabel}
          </a>
        </div>
      </div>
    </section>
  );
}


/** The auto-generated *-directory tables carry a name plus row metadata only;
 * render them as an honest two-column index instead of half-empty grid. */
export function slimDirectory(table: PageTable): PageTable {
  return {
    columns: ["Entry", "Verified"],
    rows: table.rows.map((r) => ({
      cells: [r.cells[0] ?? "", r.observedAt ? fmtDate(r.observedAt) : ""],
      sourceUrl: r.sourceUrl,
    })),
    lastCheckedAt: table.lastCheckedAt,
  };
}

/** A page's opening section: display headline, one lead line, the page's
 * seal (or any other aside) on the right. */
export function Hero({ h1, lead, aside, children }: { h1: string; lead?: string; aside?: ReactNode; children?: ReactNode }) {
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <h1 className="display">{h1}</h1>
          {lead ? (
            <RichText text={lead} className="lead muted" />
          ) : null}
          {children}
        </div>
        {aside}
      </div>
    </section>
  );
}

/** Legal and policy documents: h1, heroText, the update date once, then each
 * section in the approved order. */
export function LegalDoc({ content, t }: { content: PageContent; t: UiStrings }) {
  const updated = (content.schema as { dateModified?: string } | undefined)?.dateModified ?? "";
  return (
    <>
      <Hero h1={content.h1} lead={content.heroText}>
        {updated ? (
          <p className="small muted" style={{ marginTop: "var(--s3)" }}>
            {t.legalUpdated}: <time dateTime={updated}>{fmtDate(updated)}</time>
          </p>
        ) : null}
      </Hero>
      <section className="section-tight">
        <div className="container prose">
          {content.sections?.map((sec) => (
            <div id={sec.id} key={sec.id} className="legal-section">
              <h2 className="heading">{sec.title}</h2>
              {sec.body ? <RichText text={sec.body} /> : null}
              {sec.items?.map((item, i) => (
                <div className="legal-item" key={i}>
                  <h3>{item.title}</h3>
                  <RichText text={item.body} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="container">
          <CtaRow ctas={content.ctas ?? []} t={t} quietAll />
        </div>
      </section>
    </>
  );
}
