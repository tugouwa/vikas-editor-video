import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Closing, Container, Section } from "@/components/Layout";
import { CopySection, Faq, FaqFigure } from "./PageBody.tsx";
import LyricVideoMaker from "./LyricVideoMaker.tsx";
import StartingPoints from "./StartingPoints.tsx";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";
import type { PageSection } from "@/lib/content";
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
  if (at < 0) return <h1>{text}</h1>;
  return (
    <h1>
      {text.slice(0, at)}
      <em>{text.slice(at)}</em>
    </h1>
  );
}

/** One ready-made starting point: a preset the maker above really ships. */
type StarterPoint = { label: string; line: string; beatId?: string; styleId?: string };
type StarterSection = PageSection & {
  startingPoints?: { scenario: string; points: StarterPoint[] }[];
  example?: { before: string[]; after: string };
};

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
  const starter = sections.find((section) => section.id === "starting-points") as StarterSection | undefined;
  const body = (closing ? sections.slice(0, -1) : sections).filter(
    (section) => section.id !== "starting-points",
  );
  return (
    <>
      <SiteHeader path={route.path} />
      <main id="main">
        <section className="home-hero ss-lines" id="maker">
          <Container className="home-hero-grid">
          <div className="home-hero-copy">
            <Headline text={content.h1} />
            {heroMedia ? (
              <figure className="home-hero-figure">
                <img src={heroMedia.path} alt={heroMedia.alt} loading="lazy" />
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
          </div>
          </Container>
        </section>
        {(content.hint || content.heroText) ? (
          <Container className="home-hero-intro">
            {content.hint ? <p className="home-hint">{content.hint}</p> : null}
            {content.heroText ? (
              <p className="home-lede">{renderCopy(content.heroText)}</p>
            ) : null}
          </Container>
        ) : null}
        {body.map((section) => (
          <CopySection key={section.id} section={section} />
        ))}
        {galleryMedia ? (
          <figure className="home-gallery-strip">
            <img src={galleryMedia.path} alt={galleryMedia.alt} loading="lazy" />
            {galleryCredit ? <figcaption>{galleryCredit}</figcaption> : null}
          </figure>
        ) : null}
        <Container className="page-related">
          <p>
            <strong>{t.relatedLabel}:</strong>{" "}
            <a href="/ai-lyric-video-maker/">AI Lyric Video</a> · <a href="/pricing/">Pricing</a> ·{" "}
            <a href="/vikesh-editor/">Vikesh Editor</a> · <a href="/vikash-editor/">Vikash Editor</a>
          </p>
        </Container>
        {starter ? <StartingPoints section={starter} exampleCredit={t.exampleCredit} /> : null}
        <Faq items={content.faq} aside={<FaqFigure />} />
        {closing ? (
          <Closing
            id={closing.id ?? "start"}
            title={closing.title}
            line={closing.body}
            action={
              <a className="btn btn-primary" href="#maker">
                {t.makeReady}
              </a>
            }
          />
        ) : null}
        {content.dateModified ? (
          <p className="page-updated">
            Last updated{" "}
            <time dateTime={content.dateModified}>
              {new Date(`${content.dateModified}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })}
            </time>
          </p>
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
