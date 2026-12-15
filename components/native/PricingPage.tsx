import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Container, Plans, PlanCard } from "@/components/Layout";
import { CopySection, Faq, MarkdownText } from "./PageBody.tsx";
import CheckoutCta from "./CheckoutCta.tsx";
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

const FREE_FEATURES = [
  "One free lyric video: full 3-minute export in MP4",
  "Paste lyrics, add a track, download — no account needed",
  "Runs entirely in your browser",
] as const;

const PRO_FEATURES = [
  "Everything in Free, for makers who come back",
  "Project archive: your lyrics and track kept 365 days",
  "Stop the month your project is done — cancel anytime",
] as const;

const PLANS = [
  <PlanCard
    key="free"
    name="Free"
    price="$0"
    period="forever"
    features={FREE_FEATURES}
    action={<a className="btn btn-primary btn-wide" href="/">Try the tool free</a>}
  />,
  <PlanCard
    key="pro-month"
    name="Pro monthly"
    price="$9.99"
    period="for your first month, then $15.99/mo"
    features={PRO_FEATURES}
    featured
    billing="month"
    action={<CheckoutCta planId="pro" planName="Pro monthly" />}
  />,
  <PlanCard
    key="pro-year"
    name="Pro yearly"
    price="$159.90"
    period="per year (about $13.33 a month)"
    features={PRO_FEATURES}
    billing="year"
    action={<CheckoutCta planId="pro-annual" planName="Pro yearly" />}
  />,
];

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
        <div className="pricing-head">
          <Container>
          <h1 className="text-display">{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          {lead?.body ? <p className="lead"><MarkdownText text={lead.body} /></p> : null}
          </Container>
        </div>
        <div className="pricing-plans">
          <Container>
          <Plans periods={{ month: "Monthly", year: "Yearly", label: "Billing period" }} defaultPeriod="month">
            {PLANS}
          </Plans>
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
