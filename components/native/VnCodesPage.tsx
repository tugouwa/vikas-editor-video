import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, CtaRow, DataTable, Faq, MediaCard, RichText, SectionHead, Steps } from "./bits";
import { vnEntries } from "@/lib/library";
import { LibraryGrabber } from "./LibraryGrabber";
import { AdSlot } from "./AdSlot";

export default function VnCodesPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const lastSec = sections[sections.length - 1];
  const bodySecs = lastSec?.id === "closing" ? sections.slice(0, -1) : sections;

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

        <section className="section-tight" aria-label="Verified VN code finder">
          <div className="container">
            <LibraryGrabber id="library" entries={vnEntries()} initialType="vn" qrInline t={t} />
            <AdSlot t={t} id="ad-vn-codes" />
          </div>
        </section>

        {bodySecs.map((sec) => {
          if (sec.id === "code-list") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  {sec.table ? <DataTable table={sec.table} t={t} /> : null}
                </div>
              </section>
            );
          }
          if (sec.id === "how-to-scan") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container split">
                  <div>
                    <SectionHead section={sec} />
                    <Steps steps={sec.steps ?? []} />
                  </div>
                  <MediaCard image={{ src: "/images/vn-scan.png", alt: "A smartphone scanning a printed QR code on a green wall display; the camera app frames the code.", caption: "Scanning works exactly like this: VN's scanner reads the code, and the edit opens in the app." }} sealDate="2026-12-02" sealUid="mc" />
                </div>
              </section>
            );
          }
          if (sec.id === "export-steps") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  <Steps steps={sec.steps ?? []} />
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

        {lastSec?.id === "closing" ? (
          <Closing
            id="closing"
            title={lastSec.title}
            body={lastSec.body || t.actionNote}
            actionLabel={t.closingCta}
            targetId="library"
          />
        ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
