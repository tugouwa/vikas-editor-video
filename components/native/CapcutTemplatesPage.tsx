import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, CtaRow, DataTable, Faq, MediaCard, RichText, SectionHead, Steps, fmtDate, slimDirectory } from "./bits";
import { capcutEntries } from "@/lib/library";
import { LibraryGrabber } from "./LibraryGrabber";
import { AdSlot } from "./AdSlot";

export default function CapcutTemplatesPage({ route, content, config }: NativeRouteProps) {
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

        <section className="section-tight" aria-label="Verified CapCut template finder">
          <div className="container">
            <LibraryGrabber id="library" entries={capcutEntries()} initialType="capcut" t={t} />
            <AdSlot t={t} id="ad-capcut-templates" />
          </div>
        </section>

        {sections.map((sec) => {
          if (sec.id === "template-list") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  <div className="grid-auto">
                    {(sec.table?.rows ?? []).map((row, i) => (
                      <div className="stamped-card" key={row.cells[0]}>
                          <p className="stamp-row">
                          <span className="stamp-tag"><time dateTime={row.observedAt ?? "2026-12-01"}>Checked {fmtDate(row.observedAt ?? "2026-12-01")}</time></span>
                        </p>
                        <h3>{row.cells[0]}</h3>
                        <p className="muted">{row.cells[1]}</p>
                        <p className="small muted">{row.cells[2]}</p>
                        {row.sourceUrl?.trim() ? (
                          <div className="card-links">
                            <a className="quiet-link entry-open" data-action="open" target="_blank" rel="noopener noreferrer" href={row.sourceUrl}>
                              {t.openCapcut}
                            </a>
                            <span className="entry-note">{t.capcutNote}</span>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  {sec.items?.length ? (
                    <div className="panel-grid">
                      {sec.items.map((it) => (
                        <div className="panel" key={it.title}>
                          <h3>{it.title}</h3>
                          <RichText text={it.body} className="muted" />
                        </div>
                      ))}
                    </div>
                  ) : null}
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
          if (sec.id === "troubleshooting") {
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
          if (sec.id === "go-beyond") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container split">
                  <div>
                    <SectionHead section={sec} />
                  </div>
                  <MediaCard
                    image={{
                      src: "/images/creator-gallery.png",
                      alt: "A finished short video playing full-screen on a phone, cut together from a template.",
                      caption: "What “finished” looks like: the cuts, captions and music already sit in the template — your clips drop in and the video comes out like this.",
                    }}
                    sealDate="2026-12-02"
                    sealUid="cg"
                  />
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

        <Closing title={t.actionCapcut} body={t.actionNote} actionLabel={t.closingCta} targetId="library" />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
