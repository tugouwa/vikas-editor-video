import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { DataTable, Faq, Hero, RichText, SectionHead } from "./bits";
import { BillingSwitch, CheckoutLink } from "./PricingBits";
import { DigestStatus } from "./DigestStatus";

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];

  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main pricing-main">
        <article>
        <Hero h1={content.h1} lead={content.heroText} />

        {sections.map((sec) => {
          if (sec.id === "plans") {
            const [freeItem, proMonth, proYear] = sec.items ?? [];
            return (
              <section id={sec.id} className="section-tight" key={sec.id}>
                <div className="container">
                  <BillingSwitch t={t}>
                    <div className="plans">
                      <div className="plan">
                        <h3>{freeItem?.title ?? "Free"}</h3>
                        <p className="price-big">{t.freePrice}</p>
                        <RichText text={freeItem?.body ?? ""} className="plan-body" />
                        <a className="quiet-link" href="/#library">
                          {t.freeCta}
                        </a>
                      </div>
                      <div className="plan plan-featured" data-period="month">
                        <h3>
                          {proMonth?.title ?? "Pro"}
                          <span className="plan-badge">{t.planBadge}</span>
                        </h3>
                        <p className="price-big">
                          $1.99<span className="price-per">{t.perMonth}</span>
                        </p>
                        <p className="price-note muted">
                          <span className="price-was">$3.99</span> $1.99 {t.firstMonth}, {t.thenLine}
                        </p>
                        <RichText text={proMonth?.body ?? ""} className="plan-body" />
                        <CheckoutLink t={t} />
                      </div>
                      <div className="plan" data-period="year">
                        <h3>{proYear?.title ?? "Pro yearly"}</h3>
                        <p className="price-big">
                          $3.33<span className="price-per">{t.perMonth}</span>
                        </p>
                        <p className="price-note muted">
                          {t.saveYearly} — {t.billedYearly}
                        </p>
                        <RichText text={proYear?.body ?? ""} className="plan-body" />
                        <CheckoutLink t={t} />
                      </div>
                    </div>
                  </BillingSwitch>
                </div>
              </section>
            );
          }
          if (sec.id === "compare") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  {sec.table ? <DataTable table={sec.table} t={t} /> : null}
                </div>
              </section>
            );
          }
          if (sec.id === "trust") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                </div>
              </section>
            );
          }
          return (
            <section id={sec.id} className="section" key={sec.id}>
              <div className="container">
                <SectionHead section={sec} />
              </div>
            </section>
          );
        })}

        <section id="digest-status" className="section-tight" aria-label={t.digestHeading}>
          <div className="container">
            <h2 className="title">{t.digestHeading}</h2>
            <DigestStatus />
          </div>
        </section>
        <Faq items={content.faq ?? []} heading={t.faqHeading} />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
