// Shared renderer for approved long-copy sections. Sections come from
// content.<key>.sections in array order and render in that order; the copy
// itself is never rewritten here.
import Prose from "./Prose";
import type { PageImage, PageSection } from "@/lib/content";

export function Figure({ image }: { image: PageImage }) {
  return (
    <figure className="figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
      {image.caption ? <figcaption>{image.caption}</figcaption> : null}
    </figure>
  );
}

function DataTable({ table }: { table: NonNullable<PageSection["table"]> }) {
  return (
    <div className="tbl-wrap">
      <table>
        {table.caption ? (
          <caption>
            {table.caption}
            {table.lastCheckedAt ? (
              <>
                {" "}
                <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
              </>
            ) : null}
          </caption>
        ) : null}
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
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => (
                <td key={j}>
                  <Prose text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SectionView({ section }: { section: PageSection }) {
  return (
    <section className="section" id={section.id} aria-labelledby={`${section.id}-title`}>
      <div className="container">
        <h2 id={`${section.id}-title`}>{section.title}</h2>
        {section.body ? (
          <div className="section-lede prose">
            <p>
              <Prose text={section.body} />
            </p>
          </div>
        ) : null}
        {section.table ? <DataTable table={section.table} /> : null}
        {section.image ? <Figure image={section.image} /> : null}
        {section.steps ? (
          <ol className="steps">
            {section.steps.map((step, i) => (
              <li key={i} className="step">
                <h3>{step.title}</h3>
                <p>
                  <Prose text={step.body} />
                </p>
                {step.image ? <Figure image={step.image} /> : null}
              </li>
            ))}
          </ol>
        ) : null}
        {section.items ? (
          <div className="duo">
            {section.items.map((item, i) => (
              <div key={i} className="prompt-card">
                <h3>{item.title}</h3>
                <div className="prose">
                  <p>
                    <Prose text={item.body} />
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {section.video ? (
          <p className="notice">
            <a href={section.video.src}>{section.video.title}</a>
          </p>
        ) : null}
      </div>
    </section>
  );
}

export function FaqView({ faq }: { faq: NonNullable<PageSection extends never ? never : PageContentFaq> }) {
  return (
    <section className="section" aria-labelledby="faq-title">
      <div className="container">
        <h2 id="faq-title">FAQ</h2>
        <div className="faq-list">
          {faq.map((entry, i) => (
            <details key={i} className="faq-item">
              <summary>{entry.question}</summary>
              <div className="prose">
                <p>
                  <Prose text={entry.answer} />
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

type PageContentFaq = { question: string; answer: string }[];
