import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Closing, Container } from "@/components/Layout";
import { CopySection, Faq, FaqFigure, renderCopy } from "./PageBody.tsx";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";
import type { NativeRouteProps } from "./registry.tsx";

/** The /ai-lyric-video-maker/ variant: a guide that teaches the task, handing
 * the reader to the maker on its own page (/) — the tool lives in one place. */
export default function AiLyricVideoMakerPage({ content, route }: NativeRouteProps) {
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
              This guide teaches the task; the maker itself lives on its own page, and the button
              below opens it.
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
                    "Before: the lyrics as pasted": {
                      src: "/ai-lyric-video-maker/before.png",
                      alt: "The lyrics box with the sample slow-song lines pasted, one per line, unstyled",
                    },
                    "After: a frame from the finished render": {
                      src: "/ai-lyric-video-maker/after.png",
                      alt: "A frame from the finished vertical 9:16 render, the current lyric line styled and centred on the phone-shaped canvas",
                    },
                  }
                : undefined
            }
          />
        ))}
        <Container className="page-related">
          <p>
            <strong>{t.relatedLabel}:</strong>{" "}
            <a href="/">Lyric Video Maker</a> · <a href="/pricing/">Pricing</a> ·{" "}
            <a href="/vikesh-editor/">Vikesh Editor</a> · <a href="/vikash-editor/">Vikash Editor</a> ·{" "}
            <a href="/bikash-editor-video/">Bikash Editor</a> ·{" "}
            <a href="/instagram-text-video/">Instagram text video</a>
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
        {content.dateModified ?? route.lastModified ? (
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
