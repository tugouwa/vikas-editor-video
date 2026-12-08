// Legal and policy documents: one calm reading column, the sections in the
// order the copy states them, no tool, no closing band.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, SiteConfig } from "@/lib/content";
import Prose from "./Prose";
import { FaqView } from "./Sections";

export default function DocumentPage({
  content,
  config,
  route,
  h1Id,
}: {
  content: PageContent;
  config: SiteConfig;
  route: { path: string };
  h1Id: string;
}) {
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} t={t} path={route.path} />
      <main id="main">
        <section className="doc-hero" aria-labelledby={h1Id}>
          <div className="container doc-narrow">
            <h1 id={h1Id}>{content.h1}</h1>
            <p className="lede">
              <Prose text={content.heroText} />
            </p>
          </div>
        </section>
        {content.sections.map((section) => (
          <section
            key={section.id}
            className="section doc-section"
            id={section.id}
            aria-labelledby={`${section.id}-title`}
          >
            <div className="container doc-narrow">
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              {section.body ? (
                <div className="prose">
                  <p>
                    <Prose text={section.body} />
                  </p>
                </div>
              ) : null}
              {section.items ? (
                <div className="doc-items">
                  {section.items.map((item, i) => (
                    <div key={i} className="doc-item">
                      <h3>{item.title}</h3>
                      <div className="prose">
                        <p>
                          <Prose text={item.body} />
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        ))}
        {content.faq && content.faq.length > 0 ? <FaqView faq={content.faq} /> : null}
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
