// Pricing: conventional tiers side by side, then the comparison table, then
// the plan FAQ. Sales are paused (publicSalesAllowed: false), so there are no
// checkout buttons anywhere — the free render is the one live action.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import Prose from "./Prose";
import SectionView, { FaqView } from "./Sections";

export default function PricingPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const plans = content.sections.find((s) => s.id === "plans");
  const rest = content.sections.filter((s) => s.id !== "plans");
  return (
    <>
      <SiteHeader config={config} t={t} path={route?.path ?? "/pricing/"} />
      <main id="main">
        <section className="hero hero-band" aria-labelledby="pricing-h1">
          <div className="container">
            <div className="hero-copy hero-copy-center">
              <h1 id="pricing-h1">{content.h1}</h1>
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
          </div>
        </section>
        {plans ? (
          <section className="section" id={plans.id} aria-labelledby={`${plans.id}-title`}>
            <div className="container">
              <h2 id={`${plans.id}-title`}>{plans.title}</h2>
              {plans.body ? (
                <div className="section-lede prose">
                  <p>
                    <Prose text={plans.body} />
                  </p>
                </div>
              ) : null}
              <div className="plan-grid">
                {(plans.items ?? []).map((tier, i) => (
                  <div key={i} className={`plan-card${i === 1 ? " plan-paid" : ""}`}>
                    <h3>{tier.title}</h3>
                    <div className="plan-body prose">
                      <p>
                        <Prose text={tier.body} />
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}
        {rest.map((section) => (
          <SectionView key={section.id} section={section} />
        ))}
        {content.faq && content.faq.length > 0 ? <FaqView faq={content.faq} /> : null}
        <section className="closing" aria-label="Start your free render">
          <div className="container">
            <h2>Render your first reel free</h2>
            <p>
              <a className="btn btn-primary" href="/reel-maker/">
                Make my free reel
              </a>
            </p>
          </div>
        </section>
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
