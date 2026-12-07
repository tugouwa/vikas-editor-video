"use client";

// Festival reel maker (comp first screen): a template picker, a photo dropzone,
// one primary export action, and a 9:16 frame where the preview loop plays and
// the exported reel lands. Everything renders in the browser with canvas +
// MediaRecorder (WebCodecs + mp4-muxer as the silent fallback) — no upload, no
// watermark. The export enforces the tool's own 4-photo minimum before any
// render, records MP4 and WebM in one real-time pass with a generated music
// bed, and validates the encoded files before a download is ever offered —
// a failed encode shows an honest error, never a broken file or a dead button.
// The render loop is timer-driven, not requestAnimationFrame, and draws every
// tick, so a backgrounded or headless tab still produces full-length frames.
import { useCallback, useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/track";
import { REEL_SAMPLES } from "@/lib/reel-samples";
import { probeReelBlob, recordReelPass, reelMimes } from "@/lib/reel-encoder";

type Tpl = "new-year-countdown" | "fireworks" | "party";
type Shot = { name: string; bitmap: ImageBitmap; url: string };
type Phase = "idle" | "reading" | "rendering" | "encoding" | "refused" | "success" | "error";
type ReelResult = { mp4Url: string; webmUrl: string; playUrl: string; silent: boolean; audio: boolean; durS: number };

const W = 720;
const H = 1280;
const MIN_PHOTOS = 4; // the tool's own stated minimum: 4–12 photos
const MAX_PHOTOS = 12;
const SHOT_MS = 700;
const HOLD_MS = 1200; // the last frame (countdown greeting) holds longer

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

// WebCodecs + mp4-muxer path (browsers without MediaRecorder codecs): encode
// each frame with a hardware AVC encoder and mux a real self-contained MP4.
// This path has no audio encoder, so the caller labels the file honestly.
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
  const [warn, setWarn] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState<ReelResult | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cancelRef = useRef(false);
  const urlsRef = useRef<string[]>([]);
  const jobStart = useRef(0);
  const jobSent = useRef(false);
  const runningRef = useRef(false);
  const pendingRef = useRef(false);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      for (const u of urlsRef.current) URL.revokeObjectURL(u);
    };
  }, []);

  const busy = phase === "reading" || phase === "rendering" || phase === "encoding";

  const revokePrev = () => {
    for (const u of urlsRef.current) URL.revokeObjectURL(u);
    urlsRef.current = [];
  };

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
    setWarn("");
    setResult(null);
    revokePrev();
    setPhase("reading");
    setStage(t.reelStageReading);
    const next: Shot[] = [];
    for (const f of Array.from(fl).slice(0, MAX_PHOTOS)) {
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
    if (pendingRef.current) {
      // The visitor pressed Export while the photos were still decoding —
      // never swallow the press: run it now on what actually decoded.
      pendingRef.current = false;
      void runExport(next);
    }
  };

  const pick = () => fileRef.current?.click();

  const loadSample = async () => {
    setError("");
    setWarn("");
    setResult(null);
    const dt = new DataTransfer();
    for (const s of REEL_SAMPLES) {
      try {
        const res = await fetch(`/samples/${s.file}`);
        if (!res.ok) continue;
        dt.items.add(new File([await res.blob()], s.file, { type: "image/jpeg" }));
      } catch {
        // sample unavailable — leave the dropzone as it is
      }
    }
    if (dt.files.length) void addFiles(dt.files);
  };

  const make = () => {
    // One export at a time; a press while photos are still decoding is queued
    // and runs the moment the decode lands — never silently swallowed.
    if (runningRef.current) return;
    if (phase === "reading") {
      pendingRef.current = true;
      return;
    }
    if (busy) return;
    void runExport(shots);
  };

  const runExport = async (list: Shot[]) => {
    if (runningRef.current) return;
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    runningRef.current = true;
    setError("");
    if (list.length < MIN_PHOTOS) {
      // Refuse before any render: below the tool's own minimum, never produce a
      // file — the frame's live preview still plays so nothing feels broken.
      setWarn(t.reelMinWarn);
      setPhase("refused");
      if (!list.length) fileRef.current?.focus();
      track("task_error", { entry_type: "reel", reason: "too_few_photos", photos: list.length, template_id: tpl });
      runningRef.current = false;
      return;
    }
    setResult(null);
    revokePrev();
    cancelRef.current = false;
    jobStart.current = performance.now();
    jobSent.current = false;
    track("task_start", { entry_type: "reel", template_id: tpl });
    setPhase("rendering");
    setStage(t.reelStageRendering);

    const totalShots = list.length;
    const perShot = totalShots > 1 ? SHOT_MS : HOLD_MS;
    const totalMs = totalShots > 1 ? perShot * (totalShots - 1) + HOLD_MS : HOLD_MS;
    const frame: Frame = { ctx, shots: list, tpl, perShot, totalMs };
    const durS = Math.round((totalMs / 1000) * 10) / 10;
    const failJob = (reason: string) => {
      setError(reason === "no-encoder" ? t.reelErrorEncode : t.reelErrorRender);
      setPhase("error");
      track("task_error", { entry_type: "reel", reason, template_id: tpl });
      jobSent.current = true;
      track("tool_job", { outcome: "error", reason, ms: Math.round(performance.now() - jobStart.current), lane: "browser" });
    };

    try {
      const mimes = reelMimes();
      const pass = await recordReelPass({
        canvas: cv,
        totalMs,
        drawAt: (ms) => drawAt(frame, ms),
        onProgress: (p, st) => {
          setProgress(Math.round(p * 100));
          setStage(st === "validating" ? t.reelStageValidating : t.reelStageRendering);
        },
        mimes,
        webCodecsSilentMp4:
          mimes.mp4 || mimes.webm
            ? undefined
            : () =>
                encodeReelWebCodecs(cv, frame, (p) => {
                  setProgress(Math.round(p * 100));
                  setStage(t.reelStageEncoding);
                }),
      });
      if (pass.error || (!pass.mp4 && !pass.webm && !pass.silentMp4)) {
        failJob(pass.error ?? "encode_failed");
        return;
      }
      // Validate the encoded output before any download is offered: the file
      // must decode, play, be 720x1280 and carry (near) full duration.
      setStage(t.reelStageValidating);
      setProgress(100);
      const expect = { width: W, height: H, minDurationSec: Math.max(2, totalMs / 1000 - 1.2) };
      const mp4Enc = pass.mp4 ?? pass.silentMp4;
      const [mp4Probe, webmProbe] = await Promise.all([
        mp4Enc ? probeReelBlob(mp4Enc.blob, expect) : Promise.resolve(null),
        pass.webm ? probeReelBlob(pass.webm.blob, expect) : Promise.resolve(null),
      ]);
      const mp4Url = mp4Enc && mp4Probe?.ok ? URL.createObjectURL(mp4Enc.blob) : "";
      const webmUrl = pass.webm && webmProbe?.ok ? URL.createObjectURL(pass.webm.blob) : "";
      if (!mp4Url && !webmUrl) {
        failJob("output_invalid");
        return;
      }
      urlsRef.current = [mp4Url, webmUrl].filter(Boolean);
      const fmt: "mp4" | "webm" = mp4Url ? "mp4" : "webm";
      setResult({
        mp4Url,
        webmUrl,
        playUrl: mp4Url || webmUrl,
        silent: !mp4Url ? false : Boolean(pass.silent),
        audio: !pass.silent && pass.audio,
        durS,
      });
      setPhase("success");
      track("task_complete", { entry_type: "reel", template_id: tpl, photos: totalShots, duration_s: durS, fmt });
      jobSent.current = true;
      track("tool_job", { outcome: "success", ms: Math.round(performance.now() - jobStart.current), lane: "browser", dur_s: durS, fmt, photos: totalShots });
    } catch {
      failJob("encode_failed");
    } finally {
      runningRef.current = false;
    }
  };

  const reset = () => {
    if (result && !jobSent.current) {
      jobSent.current = true;
      track("tool_job", { outcome: "abandoned", ms: Math.round(performance.now() - jobStart.current), lane: "browser" });
    }
    pendingRef.current = false;
    setShots([]);
    setResult(null);
    revokePrev();
    setError("");
    setWarn("");
    setPhase("idle");
    setProgress(0);
  };

  const per = shots.length > 1 ? SHOT_MS : HOLD_MS;
  const totalMs = shots.length ? (shots.length > 1 ? per * (shots.length - 1) + HOLD_MS : HOLD_MS) : 0;
  const mmss = (ms: number) => {
    const s = Math.round(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  const countLabel = busy
    ? mmss(Math.max(0, totalMs * (1 - progress / 100)))
    : result
      ? `${result.durS} s`
      : shots.length
        ? mmss(totalMs)
        : "";

  return (
    <div
      id={id}
      className="reel-stage"
      data-capability="reel-maker"
      data-operation="tool-spec"
      data-state={busy ? "working" : phase === "refused" ? "validation_error" : phase === "error" ? "error" : result ? "success" : "idle"}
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
            {"Samples: "}
            {REEL_SAMPLES.map((s, i) => (
              <span key={s.file}>
                <a href={s.sourceUrl} target="_blank" rel="noreferrer">
                  “{s.title}”
                </a>
                {" by "}
                {s.creator} ({s.licence})
                {i < REEL_SAMPLES.length - 1 ? " · " : ""}
              </span>
            ))}
            {" — via Wikimedia Commons."}
          </p>
        </div>

        <div className="reel-actions capability-actions">
          <button
            type="button"
            className="btn btn-primary reel-primary"
            data-jtbd-action
            aria-disabled={busy || undefined}
            aria-busy={busy || undefined}
            data-busy={busy ? "true" : "false"}
            onClick={make}
          >
            {shots.length === 0 ? t.reelNotReady : busy ? `${t.reelWorking} ${progress}%` : t.reelReady}
          </button>
        </div>

        <p className="reel-hint">{t.reelPrivacy}</p>

        {error ? (
          <p className="reel-error" role="alert" data-tool-error>
            {error}
          </p>
        ) : null}
        {warn ? (
          <p className="reel-error" role="alert" data-tool-error="min-photos">
            {warn}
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
          <video key={result.playUrl} src={result.playUrl} controls loop playsInline muted className="reel-video" data-tool-video aria-label={t.reelTitle} />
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
              {t.reelResultMeta} · {[result.mp4Url ? "mp4" : "", result.webmUrl ? "webm" : ""].filter(Boolean).join(" + ")} · {result.durS} s
            </p>
            {result.mp4Url ? (
              <a
                className="btn btn-primary"
                href={result.mp4Url}
                download="new-year-reel.mp4"
                data-tool-download
                data-format="mp4"
                onClick={() => track("export", { entry_type: "reel", fmt: "mp4", template_id: tpl })}
              >
                {t.reelDownload} (MP4)
              </a>
            ) : (
              <p className="reel-hint" role="note">
                {t.reelWebmFallback}
              </p>
            )}
            {result.webmUrl ? (
              <a
                className="btn btn-secondary"
                href={result.webmUrl}
                download="new-year-reel.webm"
                data-tool-download
                data-format="webm"
                onClick={() => track("export", { entry_type: "reel", fmt: "webm", template_id: tpl })}
              >
                {t.reelDownload} (WEBM)
              </a>
            ) : (
              <p className="reel-hint" role="note">
                {t.reelMp4Fallback}
              </p>
            )}
            <p className="reel-hint">{result.audio ? t.reelAudioNote : t.reelSilentNote}</p>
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
}

export default ReelMakerTool;
