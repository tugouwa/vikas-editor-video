import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Container } from "@/components/Layout";
import { CopySection, Faq, FaqFigure, renderCopy } from "./PageBody.tsx";
import LyricVideoMaker from "./LyricVideoMaker.tsx";
import LyricTemplateSwitch from "./LyricTemplateSwitch.tsx";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";
import type { NativeRouteProps } from "./registry.tsx";

/** The /instagram-text-video/ variant: the same family as
 * /ai-lyric-video-maker/ — the maker itself first, a quiet template switch
 * beside the presets, and the page's own copy rendered as approved. */
export default function InstagramTextVideoPage({ content, route }: NativeRouteProps) {
  const t = uiStringsFor(siteConfig.language);
  const offer = {
    id: "return-pro",
    tierId: "pro",
    button: t.offerButton,
    terms: t.offerTerms,
    href: "/api/pay/checkout?plan=pro",
  };
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader path={route.path} />
      <main id="main" className="doc-page">
        <div className="doc-head">
          <h1 className="text-display">{content.h1}</h1>
          {content.heroText ? (
            content.heroText
              .split(/\n{2,}/)
              .filter((text) => text.trim())
              .map((text, index) => (
                <p key={index} className="lead">
                  {renderCopy(text)}
                </p>
              ))
          ) : null}
        </div>
        {/* The tool at the top of this page, as the copy's #tool anchors promise. */}
        <section id="tool" className="page-section ss-lines" aria-label={t.toolRegionLabel}>
          <Container className="page-tool-wrap">
            <LyricTemplateSwitch />
            <LyricVideoMaker strings={t} offer={offer} />
          </Container>
        </section>
        {sections.map((section) => (
          <CopySection
            key={section.id}
            section={section}
            cardMedia={
              section.id === "example"
                ? {
                    "Before: the lines as pasted": {
                      src: "/instagram-text-video/before.png",
                      alt: "The text box with plain pasted lines, one per line, unstyled",
                    },
                    "After: a frame from the finished render": {
                      src: "/instagram-text-video/after.png",
                      alt: "A frame from the finished vertical 9:16 render, a styled caption centred on the phone-shaped canvas",
                    },
                  }
                : undefined
            }
          />
        ))}
        <Container className="page-related">
          <p>
            <strong>{t.relatedLabel}:</strong>{" "}
            <a href="/">Lyric Video Maker</a> ·{" "}
            <a href="/ai-lyric-video-maker/">AI Lyric Video</a> ·{" "}
            <a href="/pricing/">Pricing</a>
          </p>
        </Container>
        <Faq items={content.faq} aside={<FaqFigure />} />
                {(content.dateModified ?? route.lastModified) ? (
          <p className="page-updated">
            Last updated{" "}
            <time dateTime={content.dateModified ?? route.lastModified}>
              {new Date(`${content.dateModified ?? route.lastModified}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })}
            </time>
          </p>
        ) : null}
      </main>
      <SiteFooter path={route.path} />
    </>
  );
}
