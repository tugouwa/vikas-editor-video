import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, Faq, MediaCard, RichText, SectionHead, Seal, Steps, fmtDate } from "./bits";
import { ENTRY_TYPES, LIB_LAST_CHECKED, allEntries } from "@/lib/library";
import { LibraryGrabber } from "./LibraryGrabber";

const LIST_ROUTES: Record<string, string> = {
  capcut: "/capcut-templates/",
  vn: "/vn-codes/",
  prompt: "/ai-photo-prompts/",
  bio: "/instagram-bios/",
};

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const latest = sections.find((s) => s.id === "latest-additions");
  const entries = allEntries();

  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
          <section className="hero">
            <div className="container hero-grid">
              <div>
                <h1 className="display">{content.h1}</h1>
              </div>
              <div className="hero-stamp" aria-hidden="true">
                <Seal date={LIB_LAST_CHECKED} size={104} uid="home-hero" />
              </div>
            </div>
          </section>

          <section className="section-tight" aria-label="Verified entry finder">
            <div className="container">
              <LibraryGrabber id="library" entries={entries} initialType="capcut" t={t} />
            </div>
          </section>

          {sections.map((sec) => {
            if (sec.id === "how-it-works") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container split">
                    <div>
                      <RichText text={content.heroText} className="lead muted" />
                      <SectionHead section={sec} />
                      <Steps steps={sec.steps ?? []} />
                    </div>
                    <MediaCard
                      image={{ src: "/images/how-it-works.png", alt: "Hands using a video editing app on a phone", caption: "The work these lists feed: a template filled with your own photos, finished inside the app." }}
                    />
                  </div>
                </section>
              );
            }
            if (sec.id === "latest-additions" && latest) {
              const firstItem = latest.items?.[0];
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={latest} />
                    {firstItem ? (
                      <p className="panel intro-panel">
                        <strong>{firstItem.title}</strong> {firstItem.body}
                      </p>
                    ) : null}
                    <div className="grid-auto">
                      {(latest.table?.rows ?? []).map((row) => (
                        <div className="stamped-card" key={row.cells[0]}>
                          <h3>{row.cells[0]}</h3>
                          <p>{row.cells[1]}</p>
                          <p className="stamp-row">
                            <span className="stamp-tag">
                              <time dateTime={row.cells[2]}>Checked {fmtDate(row.cells[2])}</time>
                            </span>
                          </p>
                          <div className="card-actions">
                            <a className="quiet-link" href={LIST_ROUTES[row.recordKey?.replace("home-", "") ?? ""] ?? "#"}>
                              Open the list
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );
            }
            if (sec.id === "disclaimer") {
              return (
                <section id={sec.id} className="section band" key={sec.id}>
                  <div className="container split">
                    <div>
                      <SectionHead section={sec} prose />
                    </div>
                    <figure className="stamp-board">
                      <p className="stamp-board-title">Checked {fmtDate(LIB_LAST_CHECKED)}</p>
                      {ENTRY_TYPES.map((tp) => (
                        <p className="stamp-board-row" key={tp.value}>
                          <strong>{tp.label}</strong>
                          <span>{entries.filter((e) => e.type === tp.value).length} entries re-verified</span>
                        </p>
                      ))}
                      <figcaption>
                        Every entry in this week's lists carries this check date; the ones that fail are removed.
                      </figcaption>
                    </figure>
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

          <Closing title={t.actionHome} body={t.actionNote} actionLabel={t.closingCta} targetId="library" />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
