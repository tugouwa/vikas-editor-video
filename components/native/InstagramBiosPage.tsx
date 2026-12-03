import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, CtaRow, Faq, MediaCard, RichText, SectionHead, Steps } from "./bits";
import { bioEntries } from "@/lib/library";
import { LibraryGrabber } from "./LibraryGrabber";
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

        <section className="section-tight" aria-label="Verified bio finder">
          <div className="container">
            <LibraryGrabber id="library" entries={bioEntries()} initialType="bio" t={t} />
            <AdSlot t={t} id="ad-instagram-bios" />
          </div>
        </section>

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
                          <span className="stamp-tag"><time dateTime="2026-12-02">Checked 2 Dec 2026</time></span>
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
