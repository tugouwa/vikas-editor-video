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
            if (sec.id === "copy-ready-prompts") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} />
                    <div className="panel-grid">
                      {(sec.items ?? []).map((it) => (
                        <PromptCopyCard key={it.title} title={it.title} prompt={it.body} t={t} />
                      ))}
                    </div>
                  </div>
                </section>
              );
            }
            if (sec.id === "how-to-mobile") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} />
                    <Steps steps={sec.items ?? []} />
                  </div>
                </section>
              );
            }
            if (sec.id === "write-your-own") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} />
                    <dl className="data-list">
                      {(sec.items ?? []).map((it) => (
                        <div className="data-row" key={it.title}>
                          <dt>{it.title}</dt>
                          <dd>
                            <RichText text={it.body} as="span" />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </section>
              );
            }
            if (sec.id === "fixes") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} />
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
            // "prompt-vs-template" and "pair-with-reel": quiet prose sections.
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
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
