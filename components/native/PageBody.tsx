import type { PageSection, PageTable } from "@/lib/content";

type PageFaq = { question: string; answer: string };
import type { ReactNode } from "react";
import { Cards, Points, Section } from "@/components/Layout";

/** A body paragraph with the copy's [markdown links](href) rendered as real anchors. */
export function MarkdownText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!m) return <span key={i}>{part}</span>;
        const external = /^https?:\/\//.test(m[2]);
        return (
          <a key={i} href={m[2]} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {m[1]}
          </a>
        );
      })}
    </>
  );
}

/** A data table from the page's copy, with its check date beside it when the copy carries one. */
export function TableBlock({ table }: { table: PageTable }) {
  return (
    <figure className="page-table">
      <div className="ss-scroll">
        <table>
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {table.columns.map((c, i) => (
              <th key={i} scope="col">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => (
                <td key={j}><MarkdownText text={cell} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      {table.lastCheckedAt ? (
        <figcaption className="page-table-note">
          Checked <time dateTime={table.lastCheckedAt.slice(0, 10)}>{table.lastCheckedAt.slice(0, 10)}</time>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** The one image a section carries, with the credit the copy gives it. */
function SectionImage({ image }: { image: NonNullable<PageSection["image"]> }) {
  return (
    <figure className="page-figure">
      <img src={image.src} alt={image.alt} loading="lazy" />
      <figcaption>
        {image.caption ? <span>{image.caption}</span> : null}
        {image.sourceUrl ? (
          <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">{image.credit ?? image.sourceUrl}</a>
        ) : image.credit ? (
          <span>{image.credit}</span>
        ) : null}
      </figcaption>
    </figure>
  );
}

/** One section of approved copy, in the page's own body styles. */
export function CopySection({ section, level = 2, cardClassName, cardMedia }: { section: PageSection; level?: 1 | 2 | 3; cardClassName?: string; cardMedia?: Record<string, { src: string; alt: string }> }) {
  const hasAside = Boolean(section.image || section.table);
  return (
    <Section id={section.id} title={section.title} lead={section.body && !section.items && !section.table && !section.image ? undefined : undefined} level={level} aside={hasAside ? undefined : undefined} className="page-section">
      <p className="lead"><MarkdownText text={section.body} /></p>
      {section.image ? <SectionImage image={section.image} /> : null}
      {section.table ? <TableBlock table={section.table} /> : null}
      {section.items ? (
        <Cards className={cardClassName}>
          {section.items.map((item) => {
            const media = cardMedia?.[item.title];
            return (
              <article key={item.title} className="page-card">
                {media ? <img className="page-card-media" src={media.src} alt={media.alt} loading="lazy" /> : null}
                <h3>{item.title}</h3>
                <p><MarkdownText text={item.body} /></p>
              </article>
            );
          })}
        </Cards>
      ) : null}
      {section.steps ? (
        <Points
          ordered
          items={section.steps.map((step) => ({ title: step.title, text: <MarkdownText text={step.body} /> }))}
        />
      ) : null}
    </Section>
  );
}

/** The page's questions and answers, from the approved copy, with an optional drawn figure beside them. */
export function Faq({ items, title, aside }: { items?: PageFaq[]; title?: string; aside?: ReactNode }) {
  if (!items?.length) return null;
  return (
    <Section id="faq" title={title ?? "Questions people ask"} className="page-section page-faq" aside={aside}>
      {items.map((item) => (
        <details key={item.question} className="faq-item">
          <summary>{item.question}</summary>
          <p><MarkdownText text={item.answer} /></p>
        </details>
      ))}
    </Section>
  );
}

/**
 * What the tool does, drawn in code (no photograph): pasted lyrics and an added song go in,
 * captions land on the beat, a vertical MP4 comes out. Sits beside the page's questions.
 */
export function FaqFigure() {
  return (
    <figure className="page-figure faq-figure">
      <svg viewBox="0 0 340 200" role="img" aria-label="From pasted lyrics and your song to a vertical MP4 with captions on the beat" style={{ inlineSize: "100%", maxInlineSize: "380px", height: "auto", display: "block", marginInline: "auto" }}>
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.85">
          {/* lyrics sheet in */}
          <rect x="8" y="34" width="58" height="76" rx="6" />
          <path d="M18 50h38M18 62h38M18 74h26" strokeOpacity="0.55" />
          <text x="37" y="130" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" style={{ fontFamily: "inherit" }}>Lyrics</text>
          {/* song note in */}
          <circle cx="128" cy="88" r="26" />
          <path d="M121 96V76l14-4v20" />
          <circle cx="121" cy="96" r="3.5" />
          <circle cx="135" cy="92" r="3.5" />
          <text x="128" y="130" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" style={{ fontFamily: "inherit" }}>Your song</text>
          {/* arrows */}
          <path d="M72 72h22m0 0-6-5m6 5-6 5M160 72h22m0 0-6-5m6 5-6 5M252 72h22m0 0-6-5m6 5-6 5" />
          {/* phone out: vertical frame with caption bars on a beat */}
          <rect x="192" y="26" width="52" height="92" rx="8" />
          <path d="M200 44h36M200 58h28M200 72h34" strokeWidth="4" strokeOpacity="0.6" />
          <path d="M200 102v-8m8 8V90m8 12V84m8 16V92m8 8v-6" />
          <text x="218" y="138" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" style={{ fontFamily: "inherit" }}>Captions on the beat</text>
          {/* MP4 out */}
          <rect x="284" y="40" width="48" height="64" rx="6" />
          <path d="M300 64l14 8-14 8z" fill="currentColor" stroke="none" />
          <text x="308" y="130" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" style={{ fontFamily: "inherit" }}>Vertical MP4</text>
        </g>
      </svg>
      <figcaption>One pass: paste the lyrics, add the song, get a vertical MP4 with captions landing on the beat.</figcaption>
    </figure>
  );
}

/** A text-and-questions page (privacy, terms, cookies, refunds): the page's own copy, nothing else. */
export function DocPage({ content, path, header, footer, related, closing }: { content: { h1: string; dateModified?: string; heroText?: string; ctas?: { label: string; href: string }[]; sections?: PageSection[]; faq?: PageFaq[] }; path?: string; header: ReactNode; footer: ReactNode; related?: ReactNode; closing?: ReactNode }) {
  void path;
  return (
    <>
      {header}
      <main id="main" className="doc-page">
        <div className="doc-head">
          <h1 className="text-display">{content.h1}</h1>
          {content.heroText
            ? content.heroText
                .split(/\n{2,}/)
                .filter((text) => text.trim())
                .map((text, index) => (
                  <p key={index} className="lead">
                    {renderCopy(text)}
                  </p>
                ))
            : null}
          {content.ctas?.length ? (
            <div className="doc-ctas">
              {content.ctas.map((cta, index) => (
                <a
                  key={index}
                  className={index === 0 && content.ctas!.length === 1 ? "btn btn-primary btn-wide" : "btn btn-secondary"}
                  href={cta.href}
                >
                  {cta.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>
        {(content.sections ?? []).map((section) => (
          <CopySection key={section.id} section={section} />
        ))}
        <Faq items={content.faq} />
        {related ?? null}
        {closing ?? null}
        {content.dateModified ? (
          <p className="page-updated">
            Last updated{" "}
            <time dateTime={content.dateModified}>
              {new Date(`${content.dateModified}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })}
            </time>
          </p>
        ) : null}
      </main>
      {footer}
    </>
  );
}


export function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
