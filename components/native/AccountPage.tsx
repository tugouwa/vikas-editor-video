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
          {/* Free-first launch: the sign-in CTA in content.ctas is not rendered
              while sign-in is deferred — the band below is the one place that
              says the account state. Restore this CtaRow when sign-in launches. */}
        </Hero>

        <section className="band-soft" aria-label="Account status">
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
