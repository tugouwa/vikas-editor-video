// Shared document building blocks, safe to call from both server and client
// pages (no "use client" — plain rendering helpers only).

import Link from "next/link";
import type { ReactNode } from "react";

// Renders the copy's [text](url) links inline.
export function inlineCopy(body: string, keyPrefix: string): ReactNode[] {
  const parts = body.split(/(\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!m) return part;
    return (
      <a key={`${keyPrefix}-${i}`} href={m[2]}>
        {m[1]}
      </a>
    );
  });
}

export function CtaLink({
  cta,
  className,
}: {
  cta: { label: string; href: string; primary?: boolean };
  className?: string;
}) {
  return (
    <Link href={cta.href} className={cta.primary ? "btn btn-primary" : "btn btn-secondary"}>
      {cta.label}
    </Link>
  );
}

type Item = { title?: string; body?: string };

export function ItemCards({ items, sectionId }: { items?: Item[]; sectionId: string }) {
  if (!items?.length) return null;
  return (
    <div className="cards">
      {items.map((item, i) => (
        <div key={`${sectionId}-item-${i}`} className="card">
          {item.title ? <h3>{item.title}</h3> : null}
          {item.body ? <p>{inlineCopy(item.body, `${sectionId}-${i}`)}</p> : null}
        </div>
      ))}
    </div>
  );
}

export function SectionBlock({
  section,
}: {
  section: { id: string; title?: string; body?: string; items?: Item[]; steps?: Item[] };
}) {
  return (
    <section className="section" id={section.id} aria-labelledby={`${section.id}-title`}>
      {section.title ? <h2 id={`${section.id}-title`}>{section.title}</h2> : null}
      {section.body ? (
        <p className="prose prose-muted" style={{ marginTop: 12 }}>
          {inlineCopy(section.body, `${section.id}-body`)}
        </p>
      ) : null}
      {section.steps?.length ? (
        <ol className="steps">
          {section.steps.map((step, i) => (
            <li key={`${section.id}-step-${i}`}>
              {step.title ? <h3>{step.title}</h3> : null}
              {step.body ? <p>{inlineCopy(step.body, `${section.id}-s-${i}`)}</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
      <ItemCards items={section.items} sectionId={section.id} />
    </section>
  );
}
