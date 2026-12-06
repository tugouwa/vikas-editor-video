import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { CtaRow, Faq, fmtDate, Hero, RichText, SectionHead, Steps } from "./bits";
import { PromptCopyCard } from "./PromptCopyCard";

/** The entity-detail lane under /ai-photo-prompts/: the trending Gemini
 * photo editing prompts with copy boxes, rendered with the same chrome,
 * type, palette and section components as the rest of the library family
 * (hero with the copy CTAs, sections, FAQ — the library page shape).
 * No tool, sign-in, upload or price — content only. */
export default function GeminiPhotoEditingPromptPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];

  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
          <Hero h1={content.h1} lead={content.heroText}>
            {route.lastModified ? (
              <p className="small muted" style={{ marginTop: "var(--s3)" }}>
                {t.legalUpdated}: <time dateTime={route.lastModified}>{fmtDate(route.lastModified)}</time>
              </p>
            ) : null}
            <CtaRow ctas={content.ctas ?? []} t={t} />
          </Hero>

          {sections.map((sec) => {
            if (sec.id === "prompt-examples") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} />
                    <div className="panel-grid">
                      {(sec.table?.rows ?? []).map((row, i) => (
                        <PromptCopyCard
                          key={i}
                          title={row.cells[0]}
                          prompt={row.cells[1]}
                          t={t}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              );
            }
            if (sec.id === "how-it-works") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} />
                    <Steps steps={sec.steps ?? []} />
                  </div>
                </section>
              );
            }
            if (sec.id === "prompts-vs-templates") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} prose />
                    <div className="panel-grid">
                      {(sec.items ?? []).map((it) => (
                        <div className="panel" key={it.title}>
                          <h3>{it.title}</h3>
                          <RichText text={it.body} className="muted" />
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );
            }
            // Any quiet prose section.
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} prose />
                </div>
              </section>
            );
          })}

          <Faq items={content.faq ?? []} heading={t.faqHeading} />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
