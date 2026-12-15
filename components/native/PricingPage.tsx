import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Container, Section } from "@/components/Layout";
import { CopySection, Faq, MarkdownText } from "./PageBody.tsx";
import { BillingToggle } from "./BillingToggle.tsx";
import WeeklyResults from "./WeeklyResults.tsx";
import { siteConfig } from "@/lib/site-config";
import type { NativeRouteProps } from "./registry.tsx";

/** The plan's photo bindings, read from the one place they are recorded. */
type MediaBinding = {
  path: string;
  alt: string;
  attribution?: string;
  caption?: string;
};
function mediaFor(path: string): MediaBinding | undefined {
  const list = (siteConfig as { assetPlan?: MediaBinding[] }).assetPlan ?? [];
  return list.find((m) => m.path === path);
}
function mediaCredit(m: MediaBinding): string | null {
  return m.attribution ?? null;
}

type PlanCard = {
  id: string;
  name: string;
  price: string;
  priceNote: string;
  wasPrice?: string;
  perks: string[];
  paid?: boolean;
  featured?: boolean;
};

const pricingGlance = (
  <figure className="page-table pricing-glance">
    <table>
      <caption>Pricing at a glance</caption>
      <tbody>
        <tr><th scope="row">Free</th><td>$0 — one full 3-minute MP4 export, no account</td></tr>
        <tr><th scope="row">Pro monthly</th><td>$9.99 for your first month, then $15.99/mo</td></tr>
        <tr><th scope="row">Pro yearly</th><td>$159.90 a year (about $13.33 a month)</td></tr>
        <tr><th scope="row">Cancel anytime</th><td>The plan runs to the end of the period you paid for</td></tr>
      </tbody>
    </table>
  </figure>
);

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
      {plan.paid ? (
        <span className="btn btn-ghost btn-wide plan-soon" aria-disabled="true">Paid plan opens soon</span>
      ) : (
        <a className="btn btn-primary btn-wide" href="/">Try the tool free</a>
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
    "One free lyric video: full 3-minute export in MP4",
    "Paste lyrics, add a track, download — no account needed",
    "Runs entirely in your browser",
  ],
};

const PRO_MONTH: PlanCard = {
  id: "pro",
  name: "Pro monthly",
  price: "$9.99",
  priceNote: "for your first month, then $15.99/mo",
  featured: true,
  perks: [
    "Everything in Free, for makers who come back",
    "Project archive: your lyrics and track kept 365 days",
    "Stop the month your project is done — cancel anytime",
  ],
  paid: true,
};

const PRO_YEAR: PlanCard = {
  id: "pro-annual",
  name: "Pro yearly",
  price: "$159.90",
  priceNote: "per year (about $13.33 a month)",
  perks: PRO_MONTH.perks,
  paid: true,
};

export default function PricingPage({ content, route }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const lead = sections[0];
  const compare = sections.find((s) => s.table);
  const faq = content.faq;
  const pricingMedia = mediaFor("/images/pricing-phone.png");
  const pricingCredit = pricingMedia ? mediaCredit(pricingMedia) : null;
  return (
    <>
      <SiteHeader path={route.path} />
      <main id="main" className="pricing-page">
        <Section
          id="pricing-overview"
          level={1}
          className="pricing-head"
          title={content.h1}
          aside={pricingGlance}
        >
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          {lead?.body ? <p className="lead"><MarkdownText text={lead.body} /></p> : null}
        </Section>
        <div className="pricing-plans">
          <Container>
          <BillingToggle
            labels={{ month: "Monthly", annual: "Yearly" }}
            sets={[
              { id: "month", node: <div className="plan-grid"><Plan plan={FREE} /><Plan plan={PRO_MONTH} /></div> },
              { id: "annual", node: <div className="plan-grid"><Plan plan={FREE} /><Plan plan={PRO_YEAR} /></div> },
            ]}
          />
          {pricingMedia ? (
            <figure className="pricing-figure">
              <img src={pricingMedia.path} alt={pricingMedia.alt} loading="lazy" />
              {pricingMedia.caption ? <figcaption>{pricingMedia.caption}</figcaption> : null}
              {pricingCredit ? <figcaption>{pricingCredit}</figcaption> : null}
            </figure>
          ) : null}
          <WeeklyResults />
          <p className="pricing-fineprint">
            Prices in USD. Cancel anytime — cancelling keeps your plan to the end of the period you already paid for.
            If a charge went wrong or the tool failed on our side, ask through the <a href="/contact/">contact form</a> and
            we will sort it out.
          </p>
          </Container>
        </div>
        {compare ? <CopySection section={compare} /> : null}
        <Faq items={faq} />
      </main>
      <SiteFooter path={route.path} />
    </>
  );
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
