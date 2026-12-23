import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Closing, Container } from "@/components/Layout";
import { CopySection, Faq, FaqFigure, renderCopy } from "./PageBody.tsx";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";
import type { NativeRouteProps } from "./registry.tsx";

/** The /instagram-text-video/ variant: the same family as
 * /ai-lyric-video-maker/ — a guide that teaches the task and hands the reader
 * to the maker on its own page (/), where the tool lives. */
export default function InstagramTextVideoPage({ content, route }: NativeRouteProps) {
  const t = uiStringsFor(siteConfig.language);
  const sections = content.sections ?? [];
  const closing = sections[sections.length - 1];
  const body = closing ? sections.slice(0, -1) : sections;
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
        {/* The hand-off to the maker's own page (/), as the copy's #tool anchors promise. */}
        <section id="tool" className="page-section ss-lines">
          <Container className="page-tool-wrap">
            <p className="lead">
              This guide teaches the task; the maker itself lives on its own page — open it, paste
              your lines, pick a template, and render there.
            </p>
            <p>
              <a className="btn btn-primary" href="/">
                {t.makeReady}
              </a>
            </p>
          </Container>
        </section>
        {body.map((section) => (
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
        {closing ? (
          <Closing
            id={closing.id ?? "start"}
            title={closing.title}
            line={closing.body}
            action={
              <a className="btn btn-primary" href="#tool">
                {t.makeReady}
              </a>
            }
          />
        ) : null}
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
