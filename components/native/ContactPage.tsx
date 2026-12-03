import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { CtaRow, fmtDate, RichText, SectionHead } from "./bits";
import { ContactForm } from "./ContactForm";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const updated = (content.schema as { dateModified?: string } | undefined)?.dateModified ?? "";

  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
        <section className="hero">
          <div className="container">
            <h1 className="display">{content.h1}</h1>
            <RichText text={content.heroText} className="lead muted" />
            {updated ? (
              <p className="small muted" style={{ marginTop: "var(--s3)" }}>
                {t.legalUpdated}: <time dateTime={updated}>{fmtDate(updated)}</time>
              </p>
            ) : null}
            <CtaRow ctas={content.ctas ?? []} t={t} quietAll />
          </div>
        </section>

        <section className="section-tight">
          <div className="container split split-form">
            <ContactForm t={t} />
            <div className="contact-guides">
              {sections.map((sec) => (
                <div className="panel guide-panel" id={sec.id} key={sec.id}>
                  <h2 className="subhead">{sec.title}</h2>
                  <RichText text={sec.body ?? ""} className="muted" />
                  {sec.items?.map((it) => (
                    <p className="guide-item" key={it.title}>
                      <strong>{it.title}</strong> — <RichText text={it.body} as="span" />
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
