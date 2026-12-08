// Guide pages: an intro band that answers "what is this and what do I do",
// then the approved sections in order, then the FAQ. Pages composed on it
// carry their own intro (h1Id, heroVariant) and their own closing action so
// each kind reads its own way.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import SectionView, { FaqView } from "./Sections";
import Prose from "./Prose";
import type { NativeRouteProps } from "./registry";

type GuideProps = NativeRouteProps & {
  h1Id?: string;
  heroVariant?: string;
  closing?: { title: string; label: string };
};

export default function LongCopy({ content, config, route, h1Id = "page-h1", heroVariant, closing }: GuideProps) {
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} t={t} path={route?.path} />
      <main id="main">
        <section
          className={heroVariant ? `page-intro page-intro-${heroVariant}` : "page-intro"}
          aria-labelledby={h1Id}
        >
          <div className="container">
            <h1 id={h1Id}>{content.h1}</h1>
            {content.heroText ? (
              <p className="lede">
                <Prose text={content.heroText} />
              </p>
            ) : null}
            {content.ctas && content.ctas.length > 0 ? (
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
            ) : null}
          </div>
        </section>
        {content.sections.map((section) => (
          <SectionView key={section.id} section={section} />
        ))}
        {content.faq && content.faq.length > 0 ? <FaqView faq={content.faq} /> : null}
        {closing ? (
          <section className="closing" aria-label={closing.title}>
            <div className="container">
              <h2>{closing.title}</h2>
              <p>
                <a className="btn btn-primary" href="#main">
                  {closing.label}
                </a>
              </p>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
