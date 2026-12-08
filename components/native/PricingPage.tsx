import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";
import { CopySection, Faq, MarkdownText } from "./PageBody";
import { BillingToggle } from "./BillingToggle";
import type { NativeRouteProps } from "./registry";

type PlanCard = {
  id: string;
  name: string;
  price: string;
  priceNote: string;
  wasPrice?: string;
  perks: string[];
  checkout?: { href: string; tier: string; label: string };
  featured?: boolean;
};

function Plan({ plan }: { plan: PlanCard }) {
  return (
    <article className={plan.featured ? "plan-card plan-featured" : "plan-card"}>
      {plan.featured ? <p className="plan-flag">Most popular</p> : null}
      <h2>{plan.name}</h2>
      <p className="plan-price">
        <span className="plan-price-big">{plan.price}</span>
        {plan.wasPrice ? <s className="plan-price-was">{plan.wasPrice}</s> : null}
        <span className="plan-price-note">{plan.priceNote}</span>
      </p>
      <ul className="plan-perks">
        {plan.perks.map((perk) => (
          <li key={perk}>{perk}</li>
        ))}
      </ul>
      {plan.checkout ? (
        <a
          className="btn btn-primary btn-wide"
          href={plan.checkout.href}
          data-shipsite-checkout
          data-product={plan.checkout.tier}
        >
          {plan.checkout.label}
        </a>
      ) : (
        <a className="btn btn-ghost btn-wide" href="/">Try the tool free</a>
      )}
    </article>
  );
}

const FREE: PlanCard = {
  id: "free",
  name: "Free",
  price: "$0",
  priceNote: "forever",
  perks: [
    "One free trial search of the full archive",
    "This week's verified links, VN codes and prompts",
    "Copy each entry with its verification date",
  ],
};

const PRO_MONTH: PlanCard = {
  id: "pro",
  name: "Pro",
  price: "$1.99",
  priceNote: "for your first month, then $3.99/mo",
  wasPrice: "$3.99",
  featured: true,
  perks: [
    "365 days of verified archive entries",
    "Full-pack copy: every prompt of a trend in one tap",
    "Weekly verified digest email",
    "Ad-free pages",
  ],
  checkout: { href: "/api/pay/checkout?plan=pro", tier: "pro", label: "Get Pro — $1.99 first month" },
};

const PRO_YEAR: PlanCard = {
  id: "pro-annual",
  name: "Pro",
  price: "$3.33",
  priceNote: "per month, billed yearly ($39.99)",
  perks: PRO_MONTH.perks,
  checkout: { href: "/api/pay/checkout?plan=pro-annual", tier: "pro-annual", label: "Get Pro yearly" },
};

export default function PricingPage({ content, route }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const lead = sections[0];
  const compare = sections.find((s) => s.table);
  const faq = content.faq;
  return (
    <>
      <SiteHeader path={route.path} />
      <main id="main" className="pricing-page">
        <div className="pricing-head">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{content.heroText}</p> : null}
          {lead?.body ? <p className="lead"><MarkdownText text={lead.body} /></p> : null}
        </div>
        <div className="pricing-plans">
          <BillingToggle
            labels={{ month: "Monthly", annual: "Yearly" }}
            sets={[
              { id: "month", node: <div className="plan-grid"><Plan plan={FREE} /><Plan plan={PRO_MONTH} /></div> },
              { id: "annual", node: <div className="plan-grid"><Plan plan={FREE} /><Plan plan={PRO_YEAR} /></div> },
            ]}
          />
          <p className="pricing-fineprint">Prices in USD. Cancel anytime from the billing portal in your account email.</p>
        </div>
        {compare ? <CopySection section={compare} /> : null}
        <Faq items={faq} />
      </main>
      <SiteFooter path={route.path} />
    </>
  );
}
