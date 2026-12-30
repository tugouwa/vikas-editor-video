"use client";

import { useEffect, useRef } from "react";
import { Section } from "@/components/Layout";
import { MarkdownText } from "./PageBody.tsx";
import { BEATS, BEATS_PER_LINE, drawLyricFrame } from "./lyricCanvas.ts";
import type { PageSection } from "@/lib/content";

/** One ready-made template: a beat and text style the maker above really ships. */
type StarterPoint = { label: string; line: string; beatId?: string; styleId?: string };
type StarterSection = PageSection & {
  startingPoints?: { scenario: string; points: StarterPoint[] }[];
  templateTry?: { title: string; body: string };
  templateFaq?: { title: string; items: { question: string; answer: string }[] };
  example?: { before: string[]; after: string };
};

/** A template applies in one click: the maker takes the beat and style and renders at once. */
function applyTemplate(point: StarterPoint) {
  window.dispatchEvent(
    new CustomEvent("vev-prefill", {
      detail: { beatId: point.beatId, styleId: point.styleId },
    }),
  );
  document.getElementById("maker")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** The example figure's output: one real frame drawn by the maker's own drawing
 *  code from the sample lyrics — not a mock-up. */
function SampleFrame({ lines }: { lines: string[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Timed the way the maker times it: the beat's own BPM, four beats a line.
    const bpm = BEATS.find((b) => b.id === "dhol-drop")?.bpm ?? 128;
    const total = (lines.length * BEATS_PER_LINE * 60) / bpm;
    const timeline = lines.map((line, i) => ({
      start: (i * total) / lines.length,
      end: ((i + 1) * total) / lines.length,
      line,
    }));
    // One settled frame: mid-line, so the caption is fully faded in.
    const time = (timeline[0].start + timeline[0].end) / 2;
    drawLyricFrame(ctx, {
      w: canvas.width,
      h: canvas.height,
      time,
      withBars: true,
      timeline,
      styleId: "bold-pop",
    });
  }, [lines]);
  return (
    <canvas
      ref={canvasRef}
      width={216}
      height={384}
      className="starter-frame"
      aria-label="A rendered frame from the maker: the first sample line captioned in the Bold pop style over the Dhol drop beat, with the equalizer floor"
    />
  );
}

/** The "Ready-made templates" section: real presets, click one and the maker renders it. */
export default function StartingPoints({
  section,
  exampleCredit,
}: {
  section: StarterSection;
  exampleCredit: string;
}) {
  const example = section.example;
  const exampleFigure = example ? (
    <figure className="starter-example" data-shipsite-example>
      <blockquote
        className="starter-phone"
        aria-label="The sample lyrics rendered as a vertical 9:16 lyric video with the Dhol drop beat and the Bold pop caption look"
      >
        <span className="starter-phone-chip">Dhol drop · Bold pop</span>
        <SampleFrame lines={example.before} />
      </blockquote>
      <figcaption className="starter-after">
        <strong>After the template:</strong> {example.after}
        <span className="tool-hint starter-credit" data-shipsite-example-credit>
          {exampleCredit}
        </span>
      </figcaption>
    </figure>
  ) : null;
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
                  onClick={() => applyTemplate(point)}
                  aria-label={`Apply the ${point.label} template in the maker above`}
                >
                  {point.label}
                </button>
                <span className="starter-line">{point.line}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {exampleFigure}
      {section.templateTry ? (
        <div className="starter-group starter-try">
          <h3>{section.templateTry.title}</h3>
          <p><MarkdownText text={section.templateTry.body} /></p>
        </div>
      ) : null}
      {section.templateFaq ? (
        <div className="starter-group starter-faq">
          <h3>{section.templateFaq.title}</h3>
          {section.templateFaq.items.map((item) => (
            <details key={item.question} className="faq-item">
              <summary>{item.question}</summary>
              <p><MarkdownText text={item.answer} /></p>
            </details>
          ))}
        </div>
      ) : null}
    </Section>
  );
}
