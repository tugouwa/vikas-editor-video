import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { CtaRow, Faq, RichText, SectionHead, fmtDate } from "./bits";
import { capcutEntries, type GrabEntry } from "@/lib/library";

// The six templates this week's copy describes, in the order the copy walks
// through them: slow motion's two picks, beat sync, before-and-after,
// festival, birthday. Names, blurbs, usage figures, authors and official
// deep links come from the same verified dataset the library finder renders,
// so the numbers here always match /capcut-templates/ and the grabber.
const TREND_IDS = [
  "capcut-slowmo-new",
  "capcut-slowmo-viral",
  "capcut-trend-edit",
  "capcut-before-after-gym",
  "capcut-festival-recap",
  "capcut-birthday-flashbacks",
];

function trendingEntries(): GrabEntry[] {
  const byId = new Map(capcutEntries().map((e) => [e.id, e]));
  return TREND_IDS.flatMap((id) => {
    const entry = byId.get(id);
    return entry ? [entry] : [];
  });
}

export default function NewTrendPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const trending = trendingEntries();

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

          {sections.map((sec) => {
            if (sec.id === "trend-list") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} prose />
                    <div className="grid-auto">
                      {trending.map((entry, i) => (
                        <div className="stamped-card" key={entry.id}>
                          <p className="stamp-row">
                            <span className="stamp-tag">
                              <time dateTime={entry.checkedAt}>Checked {fmtDate(entry.checkedAt)}</time>
                            </span>
                            {entry.trend && entry.trend !== trending[i - 1]?.trend ? (
                              <span className="chip">{entry.trend}</span>
                            ) : null}
                          </p>
                          <h3>{entry.name}</h3>
                          <p className="muted">{entry.blurb}</p>
                          <p className="small muted">{entry.stats.join(" · ")}</p>
                          <div className="card-links">
                            <a
                              className="quiet-link entry-open"
                              data-action="open"
                              target="_blank"
                              rel="noopener noreferrer"
                              href={entry.action.kind === "capcut-link" ? entry.action.href : entry.sourceUrl}
                            >
                              {t.openCapcut}
                            </a>
                          </div>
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
            if (sec.id === "before-after") {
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
            if (sec.id === "spot-early" || sec.id === "posting-time" || sec.id === "get-the-full-list") {
              return (
                <section id={sec.id} className="section" key={sec.id}>
                  <div className="container">
                    <SectionHead section={sec} prose />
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
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
