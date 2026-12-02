import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { CtaRow, Faq, Hero, RichText, SectionHead } from "./bits";
import { AccountLive } from "./AccountBits";

export default function AccountPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];

  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
        <Hero h1={content.h1} lead={content.heroText}>
          <CtaRow ctas={content.ctas ?? []} t={t} />
        </Hero>

        <section className="section-tight">
          <div className="container">
            <AccountLive t={t} />
          </div>
        </section>

        {sections.map((sec) => (
          <section id={sec.id} className="section" key={sec.id}>
            <div className="container">
              <SectionHead section={sec} />
              {sec.items?.length ? (
                <dl className="data-list">
                  {sec.items.map((it) => (
                    <div className="data-row" key={it.title}>
                      <dt>{it.title}</dt>
                      <dd><RichText text={it.body} as="span" /></dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          </section>
        ))}

        <Faq items={content.faq ?? []} heading={t.faqHeading} />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
