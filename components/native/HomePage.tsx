import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, DataTable, Faq, MediaCard, RichText, SectionHead, Seal, Steps, fmtDate } from "./bits";
import { ENTRY_TYPES, LIB_LAST_CHECKED, allEntries } from "@/lib/library";
import { LibraryGrabber } from "./LibraryGrabber";
import { AdSlot } from "./AdSlot";

const LIST_ROUTES: Record<string, string> = {
  capcut: "/capcut-templates/",
  vn: "/vn-codes/",
  prompt: "/ai-photo-prompts/",
  bio: "/instagram-bios/",
};

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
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
              <LibraryGrabber id="library" entries={entries} initialType="all" t={t} />
              <AdSlot t={t} id="ad-home" />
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
            if (sec.id === "latest-additions") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container split">
                    <div>
                      <SectionHead section={sec} />
                      {(sec.items ?? []).map((it) => (
                        <p className="guide-item" key={it.title}>
                          <strong>{it.title}</strong> — <RichText text={it.body} as="span" />
                        </p>
                      ))}
                      {sec.table ? <DataTable table={sec.table} t={t} /> : null}
                    </div>
                    <MediaCard
                      image={{
                        src: "/images/latest-list.png",
                        alt: "A thumb scrolling a short-video feed on a phone",
                        caption: "This week's verified list, heading straight to the feed.",
                      }}
                      sealDate={LIB_LAST_CHECKED}
                      sealUid="home-latest"
                    />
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
                          <a className="quiet-link" href={LIST_ROUTES[tp.value]}>
                            Open the list
                          </a>
                        </p>
                      ))}
                      <figcaption>
                        Every entry in this week's lists carries this check date; the ones that fail are removed.
                      </figcaption>
                      <p className="ratings-line">
                        App-store standing, checked 2 December 2026:{" "}
                        <a href="https://play.google.com/store/apps/details?id=com.frontrow.vlog" target="_blank" rel="noopener noreferrer">
                          VN Video Editor 4.7★
                        </a>{" "}
                        and{" "}
                        <a href="https://play.google.com/store/apps/details?id=com.lemon.lvoverseas" target="_blank" rel="noopener noreferrer">
                          CapCut 3.6★
                        </a>{" "}
                        on Google Play.
                      </p>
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
