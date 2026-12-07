import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, CtaRow, Faq, fmtDate, RichText, SectionHead, Steps } from "./bits";
import { ReelMakerTool } from "./ReelMakerTool";

export default function ReelMakerPage({ route, content, config }: NativeRouteProps) {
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
              <p className="small muted" style={{ marginTop: "var(--s3)" }}>
                {t.legalUpdated}:{" "}
                <time dateTime={(content.schema as { dateModified?: string })?.dateModified ?? ""}>
                  {fmtDate((content.schema as { dateModified?: string })?.dateModified ?? "")}
                </time>
              </p>
            </div>
          </section>

          <section id="reel-maker-tool" className="section-tight" aria-label={t.reelTitle}>
            <div className="container">
              <h2 className="title">Four photos in, one reel out</h2>
              <ReelMakerTool t={t} />
            </div>
          </section>

          {sections.map((sec) => {
            if (sec.id === "how-it-works") {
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
                  {sec.items?.map((item, i) => (
                    <div className="panel" key={i}>
                      <h3>{item.title}</h3>
                      <RichText text={item.body} />
                    </div>
                  ))}
                </div>
              </section>
            );
          })}

          <Faq items={content.faq ?? []} heading={t.faqHeading} />

          <Closing
            title="Make your New Year reel now"
            body="Your photos, your device, your reel — free, no sign-in, no watermark."
            actionLabel={t.reelReady}
            targetId="reel-maker-tool"
          />
        </article>
        <div className="container">
          <CtaRow ctas={content.ctas ?? []} t={t} quietAll />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
