import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, FinderLink, CtaRow, Faq, MediaCard, RichText, SectionHead, Steps, fmtDate } from "./bits";
import { AdSlot } from "./AdSlot";

export default function InstagramBiosPage({ route, content, config }: NativeRouteProps) {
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

        <FinderLink
          title="Verified bio finder"
          line="The finder lives on the home page — pick a list, search, grab this week's entries."
          cta="Open the entry finder"
        />
        <div className="container">
          <AdSlot t={t} id="ad-instagram-bios" />
        </div>

        {sections.map((sec) => {
          if (sec.id === "bio-list") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  <div className="grid-auto">
                    {(sec.items ?? []).map((item, i) => (
                      <div className="stamped-card" key={item.title}>
                        <p className="stamp-row">
                          <span className="stamp-tag"><time dateTime={route.lastModified ?? ""}>Checked {fmtDate(route.lastModified ?? "")}</time></span>
                        </p>
                        <h3>{item.title}</h3>
                        <RichText text={item.body} className="muted" />
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }
          if (sec.id === "bio-pairing") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} prose />
                </div>
              </section>
            );
          }
          if (sec.id === "how-to-choose") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container split">
                  <div>
                    <SectionHead section={sec} />
                    <Steps steps={sec.steps ?? []} />
                  </div>
                  <MediaCard
                    image={{
                      src: "/images/bio-phone.png",
                      alt: "A hand holding a phone showing a social profile page with the bio text under the display name.",
                      caption: "Where the bio lives: under your display name, in the one field visitors read before they decide to follow.",
                    }}
                    sealDate="2026-12-02"
                    sealUid="bp"
                  />
                </div>
              </section>
            );
          }
          return null;
        })}

        <Faq items={content.faq ?? []} heading={t.faqHeading} />

        <Closing title={t.actionBios} body={t.actionNote} actionLabel={t.closingCta} targetId="library" />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
