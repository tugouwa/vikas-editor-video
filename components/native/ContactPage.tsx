// Contact: the form where the eye lands, the mailto beside it, then the
// sections that say what belongs in a message and how fast we reply.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import Prose from "./Prose";
import SectionView, { FaqView } from "./Sections";
import ContactForm from "./ContactForm";

export default function ContactPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} t={t} path={route?.path ?? "/contact/"} />
      <main id="main">
        <section className="hero hero-band" aria-labelledby="contact-h1">
          <div className="container contact-grid">
            <div className="hero-copy">
              <h1 id="contact-h1">{content.h1}</h1>
              <p className="lede">
                <Prose text={content.heroText} />
              </p>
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
            <div className="contact-form-col" role="group" aria-label="Send us a message">
              <ContactForm t={t} />
            </div>
          </div>
        </section>
        {content.sections.map((section) => (
          <SectionView key={section.id} section={section} />
        ))}
        {content.faq && content.faq.length > 0 ? <FaqView faq={content.faq} /> : null}
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
