import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import ReelMakerTool from "./ReelMakerTool";
import Prose from "./Prose";
import SectionView, { FaqView } from "./Sections";
import type { NativeRouteProps } from "./registry";

export default function ReelMakerPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} t={t} path={route?.path ?? "/reel-maker/"} />
      <main id="main">
        <section className="hero" aria-labelledby="reel-h1">
          <div className="container">
            <div className="hero-grid">
              <div className="hero-copy">
                <h1 id="reel-h1">{content.h1}</h1>
                <p className="lede"><Prose text={content.heroText} /></p>
                <div className="hero-ctas">
                  {content.ctas.map((cta) => (
                    <a
                      key={cta.href + cta.label}
                      href={cta.href}
                      className={cta.primary ? "btn btn-primary" : "btn btn-secondary"}
                    >
                      {cta.label}
                    </a>
                  ))}
                </div>
              </div>
              <div className="hero-tool">
                <ReelMakerTool config={config} t={t} />
              </div>
            </div>
          </div>
        </section>
        {content.sections.map((section) => (
          <SectionView key={section.id} section={section} />
        ))}
        {content.faq && content.faq.length > 0 ? <FaqView faq={content.faq} /> : null}
        <section className="closing" aria-label="Back to the reel maker">
          <div className="container">
            <h2>Render your first reel free</h2>
            <p>
              <a className="btn btn-primary" href="#reel-maker-tool">
                Make your reel
              </a>
            </p>
          </div>
        </section>
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
