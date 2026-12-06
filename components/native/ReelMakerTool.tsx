"use client";

// Festival reel maker (comp first screen): template chips, a photo dropzone,
// one primary export action, and a 9:16 frame where the preview loop plays and
// the exported reel lands. Everything renders in the browser with canvas +
// MediaRecorder — no upload, no watermark.
import { useCallback, useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type Tpl = "new-year-countdown" | "fireworks" | "party";
type Shot = { name: string; bitmap: ImageBitmap; url: string };
type Phase = "idle" | "reading" | "rendering" | "encoding" | "success" | "error";

const W = 720;
const H = 1280;
const SHOT_MS = 1100;
const HOLD_MS = 1600; // the last frame (countdown greeting) holds longer

const TEMPLATES: { value: Tpl; key: keyof UiStrings }[] = [
  { value: "new-year-countdown", key: "reelTplCountdown" },
  { value: "fireworks", key: "reelTplFireworks" },
  { value: "party", key: "reelTplParty" },
];

export function ReelMakerTool({ id = "reel-maker-tool", t }: { id?: string; t: UiStrings }) {
  const [shots, setShots] = useState<Shot[]>([]);
  const [tpl, setTpl] = useState<Tpl>("new-year-countdown");
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState<{ url: string; ext: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
    };
  }, []);

  const busy = phase === "reading" || phase === "rendering" || phase === "encoding";

  const drawShot = useCallback(
    (ctx: CanvasRenderingContext2D, bitmap: ImageBitmap, k: number, total: number) => {
      // cover-fit with a slow Ken Burns push-in
      const zoom = 1.06 + 0.1 * (k / Math.max(1, total));
      const scale = Math.max(W / bitmap.width, H / bitmap.height) * zoom;
      const dw = bitmap.width * scale;
      const dh = bitmap.height * scale;
      ctx.drawImage(bitmap, (W - dw) / 2, (H - dh) / 2, dw, dh);
      // scrim so the overlay type always reads
      ctx.fillStyle = "rgba(20,8,4,0.28)";
      ctx.fillRect(0, 0, W, H);
    },
    [],
  );

  const drawOverlay = useCallback((ctx: CanvasRenderingContext2D, which: Tpl, p: number, k: number, total: number) => {
    ctx.textAlign = "center";
    if (which === "new-year-countdown") {
      const lastK = total - 1;
      if (k < lastK) {
        const num = String(Math.max(1, 3 - Math.floor(k / Math.max(1, Math.floor(lastK / 3)))));
        if (total > 1 && (lastK - k) % Math.max(1, Math.ceil(lastK / 3)) === 0 && k >= lastK - 3) {
          ctx.font = "700 260px 'Gabarito', sans-serif";
          ctx.fillStyle = "#F5A93C";
          ctx.fillText(num, W / 2, H / 2 + 90);
        }
      } else {
        const beat = 1 + 0.04 * Math.sin(p * Math.PI * 6);
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(beat, beat);
        ctx.font = "700 96px 'Gabarito', sans-serif";
        ctx.fillStyle = "#F5A93C";
        ctx.fillText("Happy New", 0, -60);
        ctx.fillText("Year!", 0, 60);
        ctx.restore();
      }
    } else if (which === "fireworks") {
      // deterministic particle bursts, seeded per frame so playback is smooth
      const bursts = 5;
      for (let b = 0; b < bursts; b++) {
        const cx = 90 + ((b * 137) % (W - 180));
        const cy = 200 + ((b * 211) % 520);
        const life = (p * 1.7 + b * 0.19) % 1;
        const n = 26;
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2;
          const dist = life * (140 + (b % 3) * 60);
          const x = cx + Math.cos(ang) * dist;
          const y = cy + Math.sin(ang) * dist + life * life * 90;
          ctx.globalAlpha = 1 - life;
          ctx.fillStyle = ["#F5A93C", "#D96A55", "#F9F1E6"][b % 3];
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.font = "700 84px 'Gabarito', sans-serif";
      ctx.fillStyle = "#F9F1E6";
      ctx.fillText("Happy New Year", W / 2, H - 140);
    } else {
      // party confetti
      for (let i = 0; i < 90; i++) {
        const seed = i * 97.3;
        const x = ((seed * 7.13) % W + p * (40 + (i % 5) * 22)) % W;
        const y = ((seed * 3.7) % H + p * (240 + (i % 7) * 60)) % H;
        ctx.fillStyle = ["#F5A93C", "#D96A55", "#F9F1E6", "#C67D1C"][i % 4];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p * 6 + i);
        ctx.fillRect(-7, -4, 14, 8);
        ctx.restore();
      }
      ctx.font = "700 92px 'Gabarito', sans-serif";
      ctx.fillStyle = "#F5A93C";
      ctx.fillText("Party Time!", W / 2, H / 2 + 30);
    }
    // subtle brand line — same on every template, not a watermark mark
    ctx.font = "600 34px 'Public Sans', sans-serif";
    ctx.fillStyle = "rgba(249,241,230,0.9)";
    ctx.fillText("Made with Vikas Editor Video", W / 2, H - 56);
  }, []);

  // Idle loop preview: while photos are loaded and nothing is being recorded,
  // the frame plays the reel live so the visitor sees their result building.
  useEffect(() => {
    if (busy || result || !shots.length) return;
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    let raf = 0;
    const per = shots.length > 1 ? SHOT_MS : HOLD_MS;
    const totalMs = shots.length > 1 ? per * (shots.length - 1) + HOLD_MS : HOLD_MS;
    const t0 = performance.now();
    const tick = () => {
      const now = (performance.now() - t0) % totalMs;
      const k = Math.min(shots.length - 1, Math.floor(now / per));
      drawShot(ctx, shots[k].bitmap, k, shots.length);
      drawOverlay(ctx, tpl, now / totalMs, k, shots.length);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [busy, result, shots, tpl, drawShot, drawOverlay]);

  const addFiles = async (fl: FileList | null) => {
    if (!fl || !fl.length) return;
    setError("");
    setResult(null);
    setPhase("reading");
    setStage(t.reelStageReading);
    const next: Shot[] = [];
    for (const f of Array.from(fl).slice(0, 12)) {
      try {
        const bitmap = await createImageBitmap(f);
        next.push({ name: f.name, bitmap, url: URL.createObjectURL(f) });
      } catch {
        setError(t.reelErrorRead);
      }
    }
    setPhase("idle");
    if (next.length) setShots(next);
    if (fileRef.current) fileRef.current.value = "";
  };

  const pick = () => fileRef.current?.click();

  const make = async () => {
    if (!shots.length) {
      fileRef.current?.focus();
      return;
    }
    if (busy) return;
    setError("");
    setResult(null);
    cancelRef.current = false;
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    setPhase("rendering");
    setStage(t.reelStageRendering);

    const totalShots = shots.length;
    const perShot = totalShots > 1 ? SHOT_MS : HOLD_MS;
    const totalMs = totalShots > 1 ? perShot * (totalShots - 1) + HOLD_MS : HOLD_MS;

    const mime =
      typeof MediaRecorder !== "undefined" &&
      (["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find(
        (m) => MediaRecorder.isTypeSupported(m),
      ) ??
        "");
    if (!mime) {
      setError(t.reelErrorRender);
      setPhase("error");
      return;
    }
    const stream = cv.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const done = new Promise<void>((res) => {
      rec.onstop = () => res();
    });
    rec.start(250);

    const start = performance.now();
    await new Promise<void>((res) => {
      const frame = () => {
        if (cancelRef.current) return res();
        const now = performance.now() - start;
        const p = Math.min(1, now / totalMs);
        setProgress(Math.round(p * 100));
        const k = Math.min(totalShots - 1, Math.floor(now / perShot));
        drawShot(ctx, shots[k].bitmap, k, totalShots);
        drawOverlay(ctx, tpl, p, k, totalShots);
        if (now >= totalMs) return res();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });

    setPhase("encoding");
    setStage(t.reelStageEncoding);
    rec.stop();
    await done;
    stream.getTracks().forEach((tr) => tr.stop());
    const ext = mime.includes("mp4") ? "mp4" : "webm";
    const blob = new Blob(chunks, { type: mime });
    setResult({ url: URL.createObjectURL(blob), ext });
    setPhase("success");
  };

  const reset = () => {
    setShots([]);
    setResult(null);
    setPhase("idle");
    setProgress(0);
  };

  const notReady = shots.length === 0;
  const per = shots.length > 1 ? SHOT_MS : HOLD_MS;
  const totalMs = shots.length ? (shots.length > 1 ? per * (shots.length - 1) + HOLD_MS : HOLD_MS) : 0;
  const mmss = (ms: number) => {
    const s = Math.round(ms / 1000);
    return `0:${String(Math.floor(s / 60)).padStart(2, "0")}${String(s % 60).padStart(2, "0")}`;
  };
  const countLabel = busy
    ? mmss(Math.max(0, totalMs * (1 - progress / 100)))
    : result
      ? t.reelResultMeta.split("·")[0]?.trim() ?? ""
      : shots.length
        ? mmss(totalMs)
        : "";

  return (
    <div
      id={id}
      className="reel-stage"
      data-capability="reel-maker"
      data-operation="tool-spec"
      data-state={busy ? "working" : phase === "error" ? "error" : result ? "success" : "idle"}
    >
      <div className="reel-card" role="group" aria-label={t.reelTitle}>
        <fieldset className="reel-tabs" data-tool-input="vevtpl">
          <legend className="reel-hint reel-legend">{t.reelTplLabel}</legend>
          {TEMPLATES.map((tpl2) => (
            <label className="reel-chip" key={tpl2.value}>
              <input
                type="radio"
                name={`${id}-tpl`}
                value={tpl2.value}
                checked={tpl === tpl2.value}
                onChange={() => setTpl(tpl2.value)}
              />
              <span>{t[tpl2.key] as string}</span>
            </label>
          ))}
        </fieldset>

        <div
          className={`reel-drop${dragOver ? " reel-dragover" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void addFiles(e.dataTransfer.files);
          }}
        >
          <button type="button" className="btn btn-secondary reel-choose" onClick={pick} data-action="choose-photos">
            {t.reelChoose}
          </button>
          <input
            id={`${id}-files`}
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            data-tool-input="vevfiles"
            onChange={(e) => void addFiles(e.target.files)}
            style={{ position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" }}
            aria-label={t.reelPhotosLabel}
          />
          <p className="reel-hint">
            {shots.length
              ? `${shots.length} ${t.reelPhotosLabel.toLowerCase().includes("photos") ? "photos ready" : t.reelPhotosLabel}`
              : t.reelPhotosHint}
          </p>
        </div>

        <div className="reel-actions capability-actions">
          <button
            type="button"
            className="btn btn-primary reel-primary"
            data-jtbd-action
            aria-disabled={notReady || busy || undefined}
            aria-busy={busy || undefined}
            data-busy={busy ? "true" : "false"}
            onClick={make}
          >
            {notReady ? t.reelNotReady : busy ? `${t.reelWorking} ${progress}%` : t.reelReady}
          </button>
        </div>

        <p className="reel-hint">{t.reelPrivacy}</p>

        {error ? (
          <p className="reel-error" role="alert" data-tool-error>
            {error}
          </p>
        ) : null}
      </div>

      <div
        className="frame916"
        data-tool-output
        data-state={busy ? "working" : result ? "success" : "idle"}
        aria-label={t.reelTitle}
        role="img"
      >
        <canvas ref={canvasRef} width={W} height={H} aria-hidden={!!result} />
        {result ? (
          <video src={result.url} controls loop playsInline muted className="reel-video" data-tool-video />
        ) : null}
        {countLabel ? <div className="frame-count">{countLabel}</div> : null}
        {!shots.length && !busy && !result ? <p className="frame-note">{t.reelFrameNote}</p> : null}
        {busy ? (
          <div className="frame-progress">
            <progress value={progress} max={100} aria-label={t.reelWorking} />
            <p role="status">
              {stage} · {progress}%
            </p>
          </div>
        ) : null}
        {result ? (
          <div className="frame-actions">
            <p className="reel-meta" data-tool-result data-state="success">
              {t.reelResultMeta} · {result.ext === "mp4" ? "mp4" : result.ext.toUpperCase()}
            </p>
            <a
              className="btn btn-primary"
              href={result.url}
              download={`new-year-reel.${result.ext}`}
              data-tool-download
            >
              {t.reelDownload} ({result.ext.toUpperCase()})
            </a>
            <button type="button" className="btn btn-secondary" onClick={reset}>
              {t.reelMakeAnother}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default ReelMakerTool;
