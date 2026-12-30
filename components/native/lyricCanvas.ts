// The lyric video's drawing, shared by the maker (LyricVideoMaker.tsx) and the
// home page's tool example (StartingPoints.tsx): both render with this one
// function, so what the example shows is exactly what the tool really draws.
// Pure canvas code — no React here.

export type Beat = { id: string; label: string; bpm: number };

export const BEATS: Beat[] = [
  { id: "lofi-chai", label: "Lofi chai, 90 BPM", bpm: 90 },
  { id: "dhol-drop", label: "Dhol drop, 128 BPM", bpm: 128 },
  { id: "night-drive", label: "Night Drive, 100 BPM", bpm: 100 },
];
export const BEATS_PER_LINE = 4;

export const COLORS = { bg: "#12100e", ink: "#f5eee2", quiet: "#c9bfae", gold: "#f2a71b", bar: "#26211c" };
export const FONT_STACK = '"Public Sans", system-ui, sans-serif';
export const DISPLAY_STACK = '"Space Grotesk", system-ui, sans-serif';

export type Timeline = { start: number; end: number; line: string }[];

/** One frame of the lyric video, in any of the maker's three text styles. */
export function drawLyricFrame(
  ctx: CanvasRenderingContext2D,
  {
    w,
    h,
    time,
    withBars,
    timeline,
    styleId,
  }: { w: number; h: number; time: number; withBars: boolean; timeline: Timeline; styleId: string },
): void {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);
  // A quiet equalizer floor, moving with the beat: the tool's own pulse.
  if (withBars) {
    const barW = w / 14;
    for (let i = 0; i < 14; i++) {
      const pulse = Math.max(0, Math.sin(time * 2.2 + i * 1.7));
      const bh = 6 + pulse * 26;
      ctx.fillStyle = i % 4 === 0 ? COLORS.gold : COLORS.bar;
      ctx.fillRect(i * barW + 4, h - bh - 18, barW - 8, bh);
    }
  }
  const seg = timeline.find((s) => time >= s.start && time < s.end) ?? timeline[timeline.length - 1];
  if (!seg) return;
  const inSeg = (time - seg.start) / Math.max(0.001, seg.end - seg.start);
  const fade = Math.min(1, Math.min(inSeg * 6, (1 - inSeg) * 6));
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.textAlign = "center";
  const pad = 40;
  const wrap = (text: string, max: number): string[] => {
    const words = text.split(/\s+/);
    const out: string[] = [];
    let lineNow = "";
    for (const word of words) {
      const next = lineNow ? `${lineNow} ${word}` : word;
      if (ctx.measureText(next).width > max && lineNow) {
        out.push(lineNow);
        lineNow = word;
      } else {
        lineNow = next;
      }
    }
    if (lineNow) out.push(lineNow);
    return out;
  };
  if (styleId === "bold-pop") {
    ctx.font = `900 ${w / 9}px ${DISPLAY_STACK}`;
    const wrapped = wrap(seg.line, w - pad * 2);
    ctx.fillStyle = COLORS.ink;
    wrapped.forEach((l, i) =>
      ctx.fillText(l, w / 2, h / 2 - ((wrapped.length - 1) * w / 12) + i * (w / 11)),
    );
  } else if (styleId === "karaoke-fill") {
    ctx.font = `700 ${w / 12}px ${FONT_STACK}`;
    const wrapped = wrap(seg.line, w - pad * 2);
    const lineH = w / 10;
    const top = h / 2 - ((wrapped.length - 1) * lineH) / 2;
    wrapped.forEach((l, i) => {
      const y = top + i * lineH;
      const width = ctx.measureText(l).width;
      ctx.fillStyle = COLORS.quiet;
      ctx.fillText(l, w / 2, y);
      const shown = i === 0 ? Math.min(1, Math.max(0, inSeg * 2.2)) : 0;
      if (shown > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(w / 2 - width / 2, y - lineH * 0.9, width * shown, lineH);
        ctx.clip();
        ctx.fillStyle = COLORS.gold;
        ctx.fillText(l, w / 2, y);
        ctx.restore();
      }
    });
  } else {
    ctx.font = `500 ${w / 15}px ${FONT_STACK}`;
    const wrapped = wrap(seg.line.toUpperCase(), w - pad * 2);
    ctx.fillStyle = COLORS.ink;
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "2px";
    wrapped.forEach((l, i) =>
      ctx.fillText(l, w / 2, h / 2 - ((wrapped.length - 1) * w / 20) + i * (w / 17)),
    );
  }
  ctx.restore();
}
