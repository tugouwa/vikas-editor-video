import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Closing } from "@/components/Layout";
import { CopySection, Faq } from "./PageBody";
import LyricVideoMaker from "./LyricVideoMaker";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";
import type { NativeRouteProps } from "./registry";

/** The h1 with the phrase the design accents ("verified working today") in the accent colour. */
function Headline({ text }: { text: string }) {
  const mark = ", verified working today";
  const at = text.indexOf(mark);
  if (at < 0) return <h1>{text}</h1>;
  return (
    <h1>
      {text.slice(0, at)}
      <em>{text.slice(at)}</em>
    </h1>
  );
}

export default function HomePage({ content, route }: NativeRouteProps) {
  const t = uiStringsFor(siteConfig.language);
  const offer = {
    id: "return-pro",
    tierId: "pro",
    button: t.offerButton,
    terms: t.offerTerms,
    href: "/pricing/",
  };
  const sections = content.sections ?? [];
  const closing = sections[sections.length - 1];
  const body = closing ? sections.slice(0, -1) : sections;
  return (
    <>
      <SiteHeader path={route.path} />
      <main id="main">
        <section className="home-hero" id="maker">
          <div className="home-hero-copy">
            <Headline text={content.h1} />
            {content.heroText ? <p className="home-lede">{content.heroText}</p> : null}
          </div>
          <div className="home-tool">
            <LyricVideoMaker strings={t} offer={offer} />
          </div>
        </section>
        {body.map((section) => (
          <CopySection key={section.id} section={section} />
        ))}
        {closing ? (
          <Closing
            id="start"
            title={closing.title}
            line={closing.body}
            action={
              <a className="btn btn-primary" href="#maker">
                {t.makeReady}
              </a>
            }
          />
        ) : null}
        <Faq items={content.faq} />
      </main>
      <SiteFooter path={route.path} />
    </>
  );
}
