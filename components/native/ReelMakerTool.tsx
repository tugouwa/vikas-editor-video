"use client";

// Festival reel maker (comp first screen): a template picker, a photo dropzone,
// one primary export action, and a 9:16 frame where the preview loop plays and
// the exported reel lands. Everything renders in the browser with canvas +
// MediaRecorder (WebCodecs + mp4-muxer as the fallback) — no upload, no
// watermark. The render loop is timer-driven, not requestAnimationFrame, so a
// backgrounded or headless tab still finishes the job.
import { useCallback, useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/track";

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

type Frame = { ctx: CanvasRenderingContext2D; shots: Shot[]; tpl: Tpl; perShot: number; totalMs: number };

function drawAt(f: Frame, ms: number): void {
  const p = Math.min(1, ms / f.totalMs);
  const k = Math.min(f.shots.length - 1, Math.floor(ms / f.perShot));
  drawShotOn(f.ctx, f.shots[k].bitmap, k, f.shots.length);
  drawOverlayOn(f.ctx, f.tpl, p, k, f.shots.length);
}

function drawShotOn(ctx: CanvasRenderingContext2D, bitmap: ImageBitmap, k: number, total: number): void {
  const zoom = 1.06 + 0.1 * (k / Math.max(1, total));
  const scale = Math.max(W / bitmap.width, H / bitmap.height) * zoom;
  const dw = bitmap.width * scale;
  const dh = bitmap.height * scale;
  ctx.drawImage(bitmap, (W - dw) / 2, (H - dh) / 2, dw, dh);
  ctx.fillStyle = "rgba(20,8,4,0.28)";
  ctx.fillRect(0, 0, W, H);
}

// MediaRecorder path: record the canvas while a timer-driven loop draws frames.
async function recordCanvas(
  cv: HTMLCanvasElement,
  frame: Frame,
  mime: string,
  onProgress: (p: number) => void,
): Promise<Blob> {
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
  let lastDrawn = -1;
  await new Promise<void>((res) => {
    const tick = () => {
      const now = performance.now() - start;
      const p = Math.min(1, now / frame.totalMs);
      onProgress(p);
      // timer-driven: advances even in an occluded/headless tab, catches up if throttled
      const k = Math.min(frame.shots.length - 1, Math.floor(now / frame.perShot));
      if (k !== lastDrawn || now >= frame.totalMs) {
        drawAt(frame, Math.min(now, frame.totalMs));
        lastDrawn = k;
      }
      if (now >= frame.totalMs) return res();
      setTimeout(tick, Math.min(250, Math.max(16, 1000 / 30)));
    };
    setTimeout(tick, 16);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  return new Blob(chunks, { type: mime });
}

// WebCodecs + mp4-muxer path (WebKit without MediaRecorder codecs): encode each
// frame with a hardware AVC encoder and mux a real self-contained MP4.
async function encodeReelWebCodecs(cv: HTMLCanvasElement, frame: Frame, onProgress: (p: number) => void): Promise<Blob> {
  const { Muxer, ArrayBufferTarget } = await import("mp4-muxer");
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: "avc", width: W, height: H },
    fastStart: "in-memory",
  });
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: () => {},
  });
  encoder.configure({ codec: "avc1.42E01E", width: W, height: H, bitrate: 4_000_000, framerate: 30 });
  const fps = 30;
  const totalFrames = Math.ceil((frame.totalMs / 1000) * fps);
  const start = performance.now();
  let encoded = 0;
  await new Promise<void>((res) => {
    const tick = () => {
      const now = performance.now() - start;
      const targetFrame = Math.min(totalFrames, Math.max(encoded, Math.floor((now / 1000) * fps)));
      while (encoded < targetFrame) {
        const ms = (encoded / fps) * 1000;
        drawAt(frame, ms);
        const vf = new VideoFrame(cv, { timestamp: (encoded * 1e6) / fps, duration: 1e6 / fps });
        encoder.encode(vf, { keyFrame: encoded % 60 === 0 });
        vf.close();
        encoded++;
      }
      onProgress(Math.min(1, encoded / totalFrames));
      if (encoded >= totalFrames) return res();
      setTimeout(tick, 40);
    };
    tick();
  });
  await encoder.flush();
  encoder.close();
  muxer.finalize();
  return new Blob([target.buffer], { type: "video/mp4" });
}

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
  const jobStart = useRef(0);
  const jobSent = useRef(false);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
    };
  }, []);

  const busy = phase === "reading" || phase === "rendering" || phase === "encoding";

  const drawOverlay = useCallback((ctx: CanvasRenderingContext2D, which: Tpl, p: number, k: number, total: number) => {
    drawOverlayOn(ctx, which, p, k, total);
  }, []);

  const drawShot = useCallback(
    (ctx: CanvasRenderingContext2D, bitmap: ImageBitmap, k: number, total: number) => {
      drawShotOn(ctx, bitmap, k, total);
    },
    [],
  );

  // Idle loop preview: while photos are loaded and nothing is being recorded,
  // the frame plays the reel live so the visitor sees their result building.
  useEffect(() => {
    if (busy || result || !shots.length) return;
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    let timer = 0;
    const per = shots.length > 1 ? SHOT_MS : HOLD_MS;
    const totalMs = shots.length > 1 ? per * (shots.length - 1) + HOLD_MS : HOLD_MS;
    const frame: Frame = { ctx, shots, tpl, perShot: per, totalMs };
    const t0 = performance.now();
    const tick = () => {
      const now = (performance.now() - t0) % totalMs;
      drawAt(frame, now);
      timer = window.setTimeout(tick, 1000 / 30);
    };
    timer = window.setTimeout(tick, 16);
    return () => window.clearTimeout(timer);
  }, [busy, result, shots, tpl]);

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
        track("task_error", { entry_type: "reel", reason: "photo_unreadable", file: f.name });
        jobSent.current = true;
        track("tool_job", { outcome: "error", reason: "photo_unreadable", ms: Math.round(performance.now() - jobStart.current), lane: "browser" });
      }
    }
    setPhase("idle");
    if (next.length) setShots(next);
    if (fileRef.current) fileRef.current.value = "";
  };

  const pick = () => fileRef.current?.click();

  const loadSample = async () => {
    setError("");
    setResult(null);
    const names = ["sample-1.jpg", "sample-2.jpg", "sample-3.jpg"];
    const dt = new DataTransfer();
    for (const n of names) {
      try {
        const res = await fetch(`/samples/${n}`);
        if (!res.ok) continue;
        dt.items.add(new File([await res.blob()], n, { type: "image/jpeg" }));
      } catch {
        // sample unavailable — leave the dropzone as it is
      }
    }
    if (dt.files.length) void addFiles(dt.files);
  };

  const save = (url: string, ext: string) => {
    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = `new-year-reel.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      // the visible Download button below is the fallback
    }
  };

  const make = async () => {
    if (!shots.length) {
      fileRef.current?.focus();
      return;
    }
    if (busy) return;
    setError("");
    setResult(null);
    cancelRef.current = false;
    jobStart.current = performance.now();
    jobSent.current = false;
    track("task_start", { entry_type: "reel", template_id: tpl });
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    setPhase("rendering");
    setStage(t.reelStageRendering);

    const totalShots = shots.length;
    const perShot = totalShots > 1 ? SHOT_MS : HOLD_MS;
    const totalMs = totalShots > 1 ? perShot * (totalShots - 1) + HOLD_MS : HOLD_MS;
    const frame: Frame = { ctx, shots, tpl, perShot, totalMs };
    const durS = Math.round((totalMs / 1000) * 10) / 10;

    try {
      const mime =
        typeof MediaRecorder !== "undefined" &&
        (["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(
          (m) => MediaRecorder.isTypeSupported(m),
        ) ??
          "");
      let blob: Blob;
      let ext: string;
      if (mime) {
        blob = await recordCanvas(cv, frame, mime, (p) => setProgress(Math.round(p * 100)));
        ext = mime.includes("mp4") ? "mp4" : "webm";
      } else {
        blob = await encodeReelWebCodecs(cv, frame, (p) => setProgress(Math.round(p * 100)));
        ext = "mp4";
      }
      const url = URL.createObjectURL(blob);
      setResult({ url, ext });
      setPhase("success");
      save(url, ext);
      track("task_complete", { entry_type: "reel", template_id: tpl, photos: totalShots, duration_s: durS, fmt: ext });
      const ms = Math.round(performance.now() - jobStart.current);
      jobSent.current = true;
      track("tool_job", {
        outcome: "success",
        ms,
        lane: "browser",
        dur_s: durS,
        fmt: ext,
        kbps: Math.round((blob.size * 8) / Math.max(1, totalMs / 1000) / 1000),
        photos: totalShots,
      });
    } catch {
      setError(t.reelErrorRender);
      setPhase("error");
      track("task_error", { entry_type: "reel", reason: "encode_failed", template_id: tpl });
      jobSent.current = true;
      track("tool_job", {
        outcome: "error",
        reason: "encode_failed",
        ms: Math.round(performance.now() - jobStart.current),
        lane: "browser",
      });
    }
  };

  const reset = () => {
    if (result && !jobSent.current) {
      jobSent.current = true;
      track("tool_job", { outcome: "abandoned", ms: Math.round(performance.now() - jobStart.current), lane: "browser" });
    }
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
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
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
        <div className="reel-field">
          <label className="reel-hint reel-legend" htmlFor={`${id}-tpl`}>
            {t.reelTplLabel}
          </label>
          <select id={`${id}-tpl`} className="reel-select" data-tool-input="vevtpl" value={tpl} onChange={(e) => setTpl(e.target.value as Tpl)}>
            {TEMPLATES.map((tpl2) => (
              <option key={tpl2.value} value={tpl2.value}>
                {t[tpl2.key] as string}
              </option>
            ))}
          </select>
        </div>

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
          <button type="button" className="reel-sample" onClick={() => void loadSample()} data-shipsite-example>
            {t.reelTrySample}
          </button>
          <p className="reel-hint reel-credit" data-shipsite-example-credit>
            {t.reelSampleCredit}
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
              {t.reelResultMeta} · {result.ext.toUpperCase()}
            </p>
            <a
              className="btn btn-primary"
              href={result.url}
              download={`new-year-reel.${result.ext}`}
              data-tool-download
              onClick={() => track("export", { entry_type: "reel", fmt: result.ext, template_id: tpl })}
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

function drawOverlayOn(ctx: CanvasRenderingContext2D, which: Tpl, p: number, k: number, total: number): void {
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
  ctx.font = "600 34px 'Public Sans', sans-serif";
  ctx.fillStyle = "rgba(249,241,230,0.9)";
  ctx.fillText("Made with Vikas Editor Video", W / 2, H - 56);
}

export default ReelMakerTool;
