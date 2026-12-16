import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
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

function Plan({ plan, variant }: { plan: PlanCard; variant: string }) {
  return (
    <article
      className={plan.featured ? "plan-card plan-featured" : "plan-card"}
      // Measurement: the funnel counts paywall_shown when a paid offer card
      // first shows and cta_click when its purchase control is pressed.
      // moment/offer/variant live here so every button inside inherits them.
      {...(plan.paid
        ? { "data-shipsite-paywall": "", "data-shipsite-moment": "page", "data-shipsite-offer": plan.id, "data-shipsite-variant": variant }
        : {})}
    >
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
        <span className="btn btn-ghost btn-wide plan-soon" aria-disabled="true" data-shipsite-cta="">Paid plan opens soon</span>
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
        <section className="ss-section pricing-head">
          <div className="ss-container">
            <div className="ss-body" data-aside="">
              <div className="ss-flow">
                <h1 className="text-display">{content.h1}</h1>
                {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
                {lead?.body ? <p className="lead"><MarkdownText text={lead.body} /></p> : null}
              </div>
              <aside className="ss-flow pricing-glance" aria-label="Plans at a glance">
                <figure className="page-table">
                  <table>
                    <caption>Plans at a glance</caption>
                    <tbody>
                      <tr><th scope="row">Free</th><td>{FREE.price} {FREE.priceNote}</td></tr>
                      <tr><th scope="row">Pro monthly</th><td>{PRO_MONTH.price} {PRO_MONTH.priceNote}</td></tr>
                      <tr><th scope="row">Pro yearly</th><td>{PRO_YEAR.price} {PRO_YEAR.priceNote}</td></tr>
                      <tr><th scope="row">Pro archive</th><td>Lyrics and track kept 365 days</td></tr>
                    </tbody>
                  </table>
                </figure>
              </aside>
            </div>
          </div>
        </section>
        <section className="ss-section pricing-plans">
          <div className="ss-container">
          <BillingToggle
            labels={{ month: "Monthly", annual: "Yearly" }}
            sets={[
              { id: "month", node: <div className="plan-grid"><Plan plan={FREE} variant="month" /><Plan plan={PRO_MONTH} variant="month" /></div> },
              { id: "annual", node: <div className="plan-grid"><Plan plan={FREE} variant="annual" /><Plan plan={PRO_YEAR} variant="annual" /></div> },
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
          </div>
        </section>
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
