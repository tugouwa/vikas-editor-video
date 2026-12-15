import type { PageSection, PageTable } from "@/lib/content";
import { imageDerivatives, imageDimensions } from "@/lib/images";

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
      {table.lastCheckedAt ? (
        <figcaption className="page-table-note">
          Checked <time dateTime={table.lastCheckedAt.slice(0, 10)}>{table.lastCheckedAt.slice(0, 10)}</time>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A content image served in the modern formats the prebuild derives, with the
    size the manifest recorded so the page does not jump as it loads. */
export function PageImage({ src, alt, eager = false }: { src: string; alt: string; eager?: boolean }) {
  const derived = imageDerivatives(src);
  const dims = imageDimensions(src);
  return (
    <picture>
      {(derived?.sources ?? []).map((source) => (
        <source key={source.type} type={source.type} srcSet={source.srcSet} />
      ))}
      <img
        src={src}
        alt={alt}
        {...(dims ? { width: dims.width, height: dims.height } : {})}
        loading={eager ? "eager" : "lazy"}
        {...(eager ? { fetchPriority: "high" as const } : {})}
      />
    </picture>
  );
}

/** The one image a section carries, with the credit the copy gives it. */
function SectionImage({ image }: { image: NonNullable<PageSection["image"]> }) {
  return (
    <figure className="page-figure">
      <PageImage src={image.src} alt={image.alt} />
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
export function CopySection({ section, level = 2 }: { section: PageSection; level?: 1 | 2 | 3 }) {
  const hasAside = Boolean(section.image || section.table);
  return (
    <Section id={section.id} title={section.title} lead={section.body && !section.items && !section.table && !section.image ? undefined : undefined} level={level} aside={hasAside ? undefined : undefined} className="page-section">
      <p className="lead"><MarkdownText text={section.body} /></p>
      {section.image ? <SectionImage image={section.image} /> : null}
      {section.table ? <TableBlock table={section.table} /> : null}
      {section.items ? (
        <Cards>
          {section.items.map((item) => (
            <article key={item.title} className="page-card">
              <h3>{item.title}</h3>
              <p><MarkdownText text={item.body} /></p>
            </article>
          ))}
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

/** The page's questions and answers, from the approved copy. */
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

/** A text-and-questions page (privacy, terms, cookies, refunds): the page's own copy, nothing else. */
export function DocPage({ content, path, header, footer }: { content: { h1: string; heroText?: string; sections?: PageSection[]; faq?: PageFaq[] }; path?: string; header: ReactNode; footer: ReactNode }) {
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
        </div>
        {(content.sections ?? []).map((section) => (
          <CopySection key={section.id} section={section} />
        ))}
        <Faq items={content.faq} />
      </main>
      {footer}
    </>
  );
}


function renderCopy(value: string) {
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
