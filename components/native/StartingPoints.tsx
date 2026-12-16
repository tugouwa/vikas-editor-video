"use client";

import { Section } from "@/components/Layout";
import { MarkdownText } from "./PageBody.tsx";
import type { PageSection } from "@/lib/content";

/** One ready-made starting point: a preset the maker above really ships. */
type StarterPoint = { label: string; line: string; beatId?: string; styleId?: string };
type StarterSection = PageSection & {
  startingPoints?: { scenario: string; points: StarterPoint[] }[];
  example?: { before: string[]; after: string };
};

/** A starting point fills the tool's first screen from anywhere on the page. */
function applyStarter(point: StarterPoint) {
  window.dispatchEvent(
    new CustomEvent("vev-prefill", {
      detail: { beatId: point.beatId, styleId: point.styleId },
    }),
  );
  document.getElementById("maker")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** The "ready-made style starting points" section: real presets, one click each. */
export default function StartingPoints({
  section,
  exampleCredit,
}: {
  section: StarterSection;
  exampleCredit: string;
}) {
  return (
    <Section id={section.id} title={section.title} className="page-section">
      <p className="lead"><MarkdownText text={section.body} /></p>
      {(section.startingPoints ?? []).map((group) => (
        <div key={group.scenario} className="starter-group">
          <h3>{group.scenario}</h3>
          <ul className="starter-list">
            {group.points.map((point) => (
              <li key={point.label} className="starter-item">
                <button
                  type="button"
                  className="btn-starter"
                  onClick={() => applyStarter(point)}
                  aria-label={`Use the ${point.label} starting point in the maker above`}
                >
                  {point.label}
                </button>
                <span className="starter-line">{point.line}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {section.example ? (
        <figure className="starter-example" data-shipsite-example>
          <blockquote>
            {section.example.before.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </blockquote>
          <figcaption className="starter-after">
            <strong>After a starting point:</strong> {section.example.after}
            <span className="tool-hint starter-credit" data-shipsite-example-credit>
              {exampleCredit}
            </span>
          </figcaption>
        </figure>
      ) : null}
    </Section>
  );
}
