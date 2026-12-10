// The pricing page: the Free and Pro tiers side by side with the contract's
// real numbers, a comparison table, and the FAQ. Sales are paused this round
// (publicSalesAllowed: false), so no checkout control is rendered.

import Link from "next/link";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inlineCopy, SectionBlock } from "./doc-blocks";
import type { NativeRouteProps } from "./registry";

const TIERS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "always",
    note: "No account, no card.",
    points: [
      "One full reel render with download",
      "All presets and every reel length",
      "Your photos and song never leave your device",
    ],
    highlight: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$3.99",
    period: "per month",
    intro: "$1.99 for your first month",
    note: "Then $3.99 per month. Annual: $39.99.",
    points: [
      "Unlimited renders and downloads",
      "No watermarks, no ads, no wait lane",
      "Every new preset the week it ships",
    ],
    highlight: true,
  },
];

export default function PricingPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const faq = sections.find((s) => s.id === "faq");
  const table = sections.find((s) => s.id === "compare");

  return (
    <>
      <SkipLink label={strings.skipToContent} />
      <SiteHeader config={config} />
      <main id="main">
        <div className="page-hero">
          <h1>{content.h1}</h1>
          <p className="lead">{inlineCopy(content.heroText, "hero")}</p>
        </div>

        {sections.map((section) =>
          section.id === "plans" ? (
            <section key={section.id} className="section" id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              {section.body ? <p className="prose prose-muted">{inlineCopy(section.body, section.id)}</p> : null}
              <div className="pricing-grid">
                {TIERS.map((tier) => (
                  <div key={tier.id} className={`price-card${tier.highlight ? " price-card-featured" : ""}`}>
              <h2 className="price-name">{tier.name}</h2>
              <p className="price-amount">
                <span className="price-big">{tier.price}</span>
                <span className="price-period"> {tier.period}</span>
              </p>
              {tier.intro ? <p className="price-intro">{tier.intro}</p> : null}
              <p className="price-note">{tier.note}</p>
              <ul className="price-points">
                {tier.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              {tier.highlight ? (
                    <p className="price-cta-note">
                      Sales open at go-live — the $1.99 first month starts then.{" "}
                      <Link href="/contact/">Ask about Pro</Link>.
                    </p>
                  ) : (
                    <p className="price-cta-note">
                      <Link href="/" className="btn btn-secondary">
                        Use the reel maker free
                      </Link>
                    </p>
                  )}
                </div>
              ))}
              </div>
            </section>
          ) : section.id === "compare" ? null : section.id === "faq" ? null : (
            <SectionBlock key={section.id} section={section} />
          )
        )}

        {table ? <SectionBlock section={table} /> : null}
        {faq ? <SectionBlock section={faq} /> : null}

        <div className="closing">
          <h2>Try the tool first</h2>
          <p>The free render shows you the whole loop before any plan matters.</p>
          <a href="/" className="btn btn-primary">
            Make my reel now
          </a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
