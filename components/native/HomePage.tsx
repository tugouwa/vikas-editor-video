import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, Faq, MediaCard, RichText, SectionHead, Seal, Steps, fmtDate } from "./bits";
import { ENTRY_TYPES, LIB_LAST_CHECKED, allEntries } from "@/lib/library";
import { LibraryGrabber } from "./LibraryGrabber";
import { ReelMakerTool } from "./ReelMakerTool";
import { AdSlot } from "./AdSlot";

const LIST_ROUTES: Record<string, string> = {
  capcut: "/capcut-templates/",
  vn: "/vn-codes/",
  prompt: "/ai-photo-prompts/",
  bio: "/instagram-bios/",
};

function routeFor(row: { recordKey?: string; cells: string[] }): string {
  const key = `${row.recordKey ?? ""} ${row.cells.join(" ")}`.toLowerCase();
  if (key.includes("capcut")) return LIST_ROUTES.capcut;
  if (key.includes("vn ") || key.includes("vn code") || key.includes("template code")) return LIST_ROUTES.vn;
  if (key.includes("prompt")) return LIST_ROUTES.prompt;
  if (key.includes("bio")) return LIST_ROUTES.bio;
  return "#";
}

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
            <div className="container">
              <h1 className="display">{content.h1}</h1>
              <p className="tagline">{t.homeTagline}</p>
            </div>
          </section>

          <section id="reel-maker" className="section-tight" aria-label="Reel maker">
            <div className="container">
              <h2 className="title">Four photos in, one reel out</h2>
              <ReelMakerTool id="reel-maker-tool" t={t} />
            </div>
          </section>

          <section className="section-tight" aria-label="Verified entry finder">
            <div className="container">
              <h2 className="grab-title">{t.grabTitle}</h2>
              <LibraryGrabber id="library" entries={entries} initialType="capcut" t={t} />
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
                            {row.cells[2] ? (
                              <time dateTime={row.cells[2]}>Checked {fmtDate(row.cells[2])}</time>
                            ) : null}
                          </span>
                          </p>
                          <div className="card-actions">
                            <a className="quiet-link" href={routeFor(row)}>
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
            if (sec.id === "new-year-reel") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container split">
                    <div>
                      <SectionHead section={sec} prose />
                    </div>
                    <aside className="aside-facts" aria-label="What the reel maker gives you">
                      <p className="aside-facts-title">The reel you get</p>
                      <ul>
                        <li>9:16 MP4, 720 × 1280, 30 fps</li>
                        <li>4 to 12 of your own photos</li>
                        <li>Renders in your browser — nothing is uploaded</li>
                        <li>No watermark, no sign-in to export</li>
                      </ul>
                    </aside>
                  </div>
                </section>
              );
            }
            if (sec.id === "why-here") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container split">
                    <div>
                      <SectionHead section={sec} prose />
                    </div>
                    <aside className="aside-facts" aria-label="App-store standing">
                      <p className="aside-facts-title">App-store standing, checked 2 December 2026</p>
                      <ul>
                        <li>
                          <a href="https://play.google.com/store/apps/details?id=com.frontrow.vlog" target="_blank" rel="noopener noreferrer">
                            VN Video Editor 4.7★
                          </a>{" "}
                          on Google Play
                        </li>
                        <li>
                          <a href="https://play.google.com/store/apps/details?id=com.lemon.lvoverseas" target="_blank" rel="noopener noreferrer">
                            CapCut 3.6★
                          </a>{" "}
                          on Google Play
                        </li>
                      </ul>
                    </aside>
                  </div>
                </section>
              );
            }
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  {sec.items?.length ? (
                    <div className="grid-auto">
                      {sec.items.map((it) => (
                        <div className="card" key={it.title}>
                          <h3>{it.title}</h3>
                          <RichText text={it.body} className="muted" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </section>
            );
          })}

          <Faq items={content.faq ?? []} heading={t.faqHeading} />

          <Closing title={t.actionHome} body={t.actionNote} actionLabel={t.reelReady} targetId="reel-maker" />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
