import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Closing, Container } from "@/components/Layout";
import { CopySection, Faq, PageImage } from "./PageBody.tsx";
import LyricVideoMaker from "./LyricVideoMaker.tsx";
import { uiStringsFor } from "@/lib/ui-strings";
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

/** The h1 with the phrase the design accents ("verified working today") in the accent colour. */
function Headline({ text }: { text: string }) {
  const mark = ", verified working today";
  const at = text.indexOf(mark);
  if (at < 0) return <h1 className="text-display">{text}</h1>;
  return (
    <h1 className="text-display">
      {text.slice(0, at)}
      <em>{text.slice(at)}</em>
    </h1>
  );
}

export default function HomePage({ content, route }: NativeRouteProps) {
  const t = uiStringsFor(siteConfig.language);
  const heroMedia = mediaFor("/images/hero-creator.png");
  const heroCredit = heroMedia ? mediaCredit(heroMedia) : null;
  const galleryMedia = mediaFor("/images/creator-gallery.png");
  const galleryCredit = galleryMedia ? mediaCredit(galleryMedia) : null;
  const offer = {
    id: "return-pro",
    tierId: "pro",
    button: t.offerButton,
    terms: t.offerTerms,
    href: "/api/pay/checkout?plan=pro",
  };
  const sections = content.sections ?? [];
  const closing = sections[sections.length - 1];
  const body = closing ? sections.slice(0, -1) : sections;
  const glance = (
    <figure className="page-table home-glance">
      <table>
        <caption>The free tool, at a glance</caption>
        <tbody>
          <tr>
            <th scope="row">Price</th>
            <td>$0 — the tool is free</td>
          </tr>
          <tr>
            <th scope="row">First export</th>
            <td>One free lyric video, full 3-minute MP4</td>
          </tr>
          <tr>
            <th scope="row">Account</th>
            <td>None needed</td>
          </tr>
          <tr>
            <th scope="row">Where it runs</th>
            <td>Entirely in your browser</td>
          </tr>
        </tbody>
      </table>
    </figure>
  );
  return (
    <>
      <SiteHeader path={route.path} />
      <main id="main">
        <section className="home-hero" id="maker">
          <Container>
          <Headline text={content.h1} />
          <div className="home-hero-grid">
          <div className="home-hero-copy">
            {heroMedia ? (
              <figure className="home-hero-figure">
                <PageImage src={heroMedia.path} alt={heroMedia.alt} eager />
                {heroMedia.caption || heroCredit ? (
                  <figcaption>
                    {heroMedia.caption ? <span>{heroMedia.caption}</span> : null}
                    {heroCredit ? <span>{heroCredit}</span> : null}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}
          </div>
          <div className="home-tool">
            <LyricVideoMaker strings={t} offer={offer} />
            <p className="tool-hint home-example-credit" data-shipsite-example-credit>{t.exampleCredit}</p>
          </div>
          </div>
          </Container>
          {content.heroText ? (
            <Container className="home-hero-intro">
              <p className="home-lede">{renderCopy(content.heroText)}</p>
            </Container>
          ) : null}
        </section>
        {body.map((section) => (
          <CopySection key={section.id} section={section} />
        ))}
        {galleryMedia ? (
          <figure className="home-gallery-strip">
            <PageImage src={galleryMedia.path} alt={galleryMedia.alt} />
            {galleryCredit ? <figcaption>{galleryCredit}</figcaption> : null}
          </figure>
        ) : null}
        <Faq items={content.faq} aside={glance} />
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
