"use client";

// The home page: the beat-sync reel maker first, then the approved sections
// in content/home.json's order, ending back at the tool.

import Link from "next/link";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import ReelMakerTool from "./ReelMakerTool";
import { inlineCopy, SectionBlock } from "./doc-blocks";
import type { NativeRouteProps } from "./registry";

export default function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const belowTool = sections.filter((s) => s.id !== "disclaimer");
  const disclaimer = sections.find((s) => s.id === "disclaimer");

  return (
    <>
      <SkipLink label={strings.skipToContent} />
      <SiteHeader config={config} />
      <main id="main">
        <div className="tool-section" id="reel-maker">
          <div className="tool-head">
            <h1>{content.h1}</h1>
            <p className="lead">{inlineCopy(content.heroText, "hero")}</p>
          </div>
          <div className="tool-shell">
            <ReelMakerTool strings={strings} />
          </div>
        </div>

        {belowTool.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}

        <div className="closing" id="start-again">
          <h2>Make my reel now</h2>
          <p>Pick your photos and one song — the tool is on this page, right above.</p>
          <a href="#reel-maker" className="btn btn-primary">
            Make my reel now
          </a>
        </div>

        {disclaimer ? (
          <section className="section" id={disclaimer.id} aria-labelledby={`${disclaimer.id}-title`}>
            <h2 id={`${disclaimer.id}-title`} style={{ fontSize: 20 }}>
              {disclaimer.title}
            </h2>
            <p className="prose prose-muted" style={{ marginTop: 12 }}>
              {inlineCopy(disclaimer.body, "disclaimer")}
            </p>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
