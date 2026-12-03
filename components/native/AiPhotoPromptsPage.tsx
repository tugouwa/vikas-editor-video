import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, CtaRow, DataTable, Faq, MediaCard, RichText, SectionHead, Steps, slimDirectory } from "./bits";
import { promptEntries } from "@/lib/library";
import { LibraryGrabber } from "./LibraryGrabber";
import { AdSlot } from "./AdSlot";

export default function AiPhotoPromptsPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];

  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
        <section className="hero">
          <div className="container">
            <h1 className="display">{content.h1}</h1>
            <RichText text={content.heroText} className="lead muted" />
            <CtaRow ctas={content.ctas ?? []} t={t} quietAll />
          </div>
        </section>

        <section className="section-tight" aria-label="Verified prompt finder">
          <div className="container">
            <LibraryGrabber id="library" entries={promptEntries()} initialType="prompt" t={t} />
            <AdSlot t={t} id="ad-ai-photo-prompts" />
          </div>
        </section>

        {sections.map((sec) => {
          if (sec.id === "prompt-library") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  <div className="split">
                    <div>
                      {sec.table ? <DataTable table={sec.table} compact t={t} /> : null}
                      {sec.items?.length ? (
                        <div className="panel-grid" style={{ marginTop: "var(--s4)" }}>
                          {sec.items.map((it) => (
                            <div className="panel" key={it.title}>
                              <h3>{it.title}</h3>
                              <RichText text={it.body} className="muted" />
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <MediaCard image={{ src: "/images/prompt-portrait.png", alt: "A close-up portrait lit by warm orange light at golden hour, one eye in sharp focus against a blurred sky.", caption: "What the prompts aim at: your face, real skin texture, one clear kind of light — never a filter over a stranger." }} sealDate="2026-12-02" sealUid="mc" />
                  </div>
                </div>
              </section>
            );
          }
          if (sec.id === "how-to-use") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  <Steps steps={sec.steps ?? []} />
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
          if (sec.id.endsWith("-directory")) {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  <DataTable table={sec.table!} compact t={t} />
                </div>
              </section>
            );
          }
          return (
            <section id={sec.id} className="section" key={sec.id}>
              <div className="container">
                <SectionHead section={sec} />
              </div>
            </section>
          );
        })}

        <Faq items={content.faq ?? []} heading={t.faqHeading} />

        <Closing title={t.actionPrompts} body={t.actionNote} actionLabel={t.closingCta} targetId="library" />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
