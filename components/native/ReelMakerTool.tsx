"use client";

// The beat-sync reel maker: photos + one song in, a finished vertical MP4 out.
// Everything runs on the visitor's device: the song is decoded and analysed
// here, every cut is timed to its beats, and the render is recorded straight
// off a canvas. The visitor's first reel is free; after it, the gate asks for
// Pro (the owner's rule: one free trial, then paid).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyzeTrack, decodeTrack, planCuts, reelLengthSec, type BeatGrid } from "@/lib/reel-beats";
import { probeReelBlob, recordReelPass, reelMimes, type ReelEncode, type ReelMimes } from "@/lib/reel-encoder";
import { REEL_SAMPLES } from "@/lib/reel-samples";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

export type ReelMakerStrings = UiStrings;

const REEL_W = 720;
const REEL_H = 1280;
const MIN_PHOTOS = 4;
const MAX_PHOTOS = 12;

const SAMPLE_CREDIT =
  'Sample photos: U.S. Navy photographs, public domain (source: Wikimedia Commons). Sample song: "The Gallant Seventh" by John Philip Sousa, performed by the United States Marine Band, public domain (source: Wikimedia Commons).';

type PresetId = "festival" | "romantic" | "attitude";

type Preset = {
  id: PresetId;
  cutEvery: number;
  transition: "hard" | "crossfade" | "punch";
  overlay: string;
  overlayInk: string;
};

const PRESETS: Preset[] = [
  { id: "festival", cutEvery: 1, transition: "hard", overlay: "Party Time!", overlayInk: "#f2a33c" },
  { id: "romantic", cutEvery: 2, transition: "crossfade", overlay: "Golden Hour", overlayInk: "#f6ecdd" },
  { id: "attitude", cutEvery: 1, transition: "punch", overlay: "Own The Night", overlayInk: "#f2a33c" },
];

type PhotoItem = { file: File; url: string };
type TrackItem = { file: File; buffer: AudioBuffer | null; grid: BeatGrid | null };
type Stage = "idle" | "loading-sample" | "analyzing" | "rendering" | "done" | "error";
type Result = {
  encode: ReelEncode;
  durationSec: number;
  bpm: number;
  cuts: number;
  sizeMb: string;
};

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec - m * 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, scale = 1): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const cover = Math.max(REEL_W / iw, REEL_H / ih) * scale;
  const w = iw * cover;
  const h = ih * cover;
  ctx.drawImage(img, (REEL_W - w) / 2, (REEL_H - h) / 2, w, h);
}

export default function ReelMakerTool({ strings }: { strings: ReelMakerStrings }) {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [track, setTrack] = useState<TrackItem | null>(null);
  const [trackReading, setTrackReading] = useState(false);
  const [presetId, setPresetId] = useState<PresetId>("festival");
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [stageText, setStageText] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [beatReport, setBeatReport] = useState<{ bpm: number; beats: number; durationSec: number } | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [dragOver, setDragOver] = useState<"photos" | "track" | null>(null);
  const [sampleNote, setSampleNote] = useState("");
  const [trackReady, setTrackReady] = useState(false);

  const photosInput = useRef<HTMLInputElement>(null);
  const trackInput = useRef<HTMLInputElement>(null);
  const photosZone = useRef<HTMLDivElement>(null);
  const trackZone = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const drawsRef = useRef<{ img: HTMLImageElement }[]>([]);
  const planRef = useRef<{ cuts: { atMs: number; photoIndex: number }[]; lengthMs: number; preset: Preset } | null>(null);
  const freeUsed = useRef(false);
  const mimes = useMemo<ReelMimes>(() => reelMimes(), []);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0]!;
  const busy = stage === "rendering" || stage === "analyzing" || stage === "loading-sample";

  const missing = useMemo(() => {
    if (photos.length < MIN_PHOTOS && !track) return formatMessage(strings.reelStartMissingBoth, { photos: String(MIN_PHOTOS - photos.length) });
    if (photos.length < MIN_PHOTOS) return formatMessage(strings.reelStartMissingPhotos, { count: String(MIN_PHOTOS - photos.length) });
    if (!track) return strings.reelStartMissingTrack;
    return "";
  }, [photos.length, track, strings]);

  const addPhotoFiles = useCallback(
    (files: File[]) => {
      setError("");
      setResult(null);
      const images = files.filter((f) => f.type.startsWith("image/"));
      setPhotos((prev) => {
        const seen = new Set(prev.map((p) => `${p.file.name}:${p.file.size}:${p.file.lastModified}`));
        const fresh = images.filter((f) => !seen.has(`${f.name}:${f.size}:${f.lastModified}`));
        const room = MAX_PHOTOS - prev.length;
        if (fresh.length > room && room >= 0) setError(strings.reelErrorTooMany);
        return [...prev, ...fresh.slice(0, Math.max(0, room)).map((f) => ({ file: f, url: URL.createObjectURL(f) }))];
      });
      setTrackReady(false);
    },
    [strings],
  );

  const sampleMode = useRef(false);
  // A click on the primary button while the sample set is still loading queues
  // the render instead of being dropped: the button reads "Add a song to start"
  // until the sample track finishes decoding, so an immediate second click must
  // not be lost.
  const queuedStart = useRef(false);

  const removePhoto = useCallback((index: number) => {
    setPhotos((prev) => {
      const item = prev[index];
      if (item) URL.revokeObjectURL(item.url);
      return prev.filter((_, i) => i !== index);
    });
    setResult(null);
  }, []);

  const setTrackFile = useCallback(
    async (file: File) => {
      setError("");
      setTrackReading(true);
      setResult(null);
      try {
        const buffer = await decodeTrack(file);
        const grid = analyzeTrack(buffer);
        setTrack({ file, buffer, grid });
        setTrackReady(true);
      } catch {
        setTrack(null);
        setTrackReady(false);
        setError(strings.reelErrorTrackDecode);
      } finally {
        setTrackReading(false);
      }
    },
    [strings],
  );

  const loadSample = useCallback(async () => {
    setStage("loading-sample");
    setStageText(strings.reelTrySampleTitle);
    try {
      const photoFiles = await Promise.all(
        REEL_SAMPLES.map(async (s) => {
          const res = await fetch(`/samples/${s.file}`);
          const blob = await res.blob();
          return new File([blob], s.file, { type: "image/jpeg" });
        }),
      );
      setPhotos((prev) => {
        for (const p of prev) URL.revokeObjectURL(p.url);
        return photoFiles.map((f) => ({ file: f, url: URL.createObjectURL(f) }));
      });
      const trackRes = await fetch("/samples/reel-sample-track.mp3");
      const trackBlob = await trackRes.blob();
      const trackFile = new File([trackBlob], "reel-sample-track.mp3", { type: "audio/mpeg" });
      setTrackReading(true);
      const buffer = await decodeTrack(trackFile);
      setTrack({ file: trackFile, buffer, grid: null });
      setTrackReady(true);
      setTrackReading(false);
      sampleMode.current = true;
      setSampleNote(SAMPLE_CREDIT);
      setStage("idle");
      setStageText("");
    } catch {
      queuedStart.current = false;
      setTrackReading(false);
      setStage("idle");
      setStageText("");
      setError(strings.reelErrorTrackDecode);
    }
  }, [strings]);

  const drawAt = useCallback((ms: number) => {
    const ctx = canvasRef.current?.getContext("2d");
    const plan = planRef.current;
    if (!ctx || !plan) return;
    const { cuts, lengthMs, preset: p } = plan;
    let index = 0;
    for (let i = 0; i < cuts.length; i++) if (ms >= cuts[i]!.atMs) index = i;
    const cut = cuts[index]!;
    const next = cuts[index + 1];
    const inCut = ms - cut.atMs;
    const cutLen = (next ? next.atMs : lengthMs) - cut.atMs;
    const img = drawsRef.current[cut.photoIndex]?.img;
    ctx.fillStyle = "#0e0709";
    ctx.fillRect(0, 0, REEL_W, REEL_H);
    if (!img || !img.naturalWidth) return;

    if (p.transition === "crossfade") {
      const fade = 280;
      if (index > 0 && inCut < fade) {
        const prevImg = drawsRef.current[cuts[index - 1]!.photoIndex]?.img;
        if (prevImg && prevImg.naturalWidth) {
          ctx.globalAlpha = 1;
          drawCover(ctx, prevImg);
          ctx.globalAlpha = inCut / fade;
          drawCover(ctx, img);
          ctx.globalAlpha = 1;
        } else drawCover(ctx, img);
      } else drawCover(ctx, img, 1 + 0.04 * Math.min(1, inCut / Math.max(1, cutLen)));
    } else if (p.transition === "punch") {
      drawCover(ctx, img, 1.14 - 0.14 * Math.min(1, inCut / 220));
      if (inCut < 60) {
        ctx.fillStyle = "rgba(242,163,60,0.25)";
        ctx.fillRect(0, 0, REEL_W, REEL_H);
      }
    } else {
      drawCover(ctx, img, 1 + 0.05 * Math.min(1, inCut / Math.max(1, cutLen)));
      if (inCut < 80) {
        ctx.fillStyle = `rgba(255,244,224,${0.9 - inCut / 80})`;
        ctx.fillRect(0, 0, REEL_W, REEL_H);
      }
    }

    // The style's text overlays: they land on their own cuts, like template text.
    if (index > 0 && index % 4 === 2 && inCut < Math.min(1400, cutLen)) {
      ctx.font = '600 54px "Anybody","Hanken Grotesk",sans-serif';
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = p.overlayInk;
      ctx.fillText(p.overlay, REEL_W / 2, REEL_H / 2 + 200);
      ctx.shadowBlur = 0;
    }
  }, []);

  const start = useCallback(async () => {
    if (busy) return;
    if (photos.length < MIN_PHOTOS) {
      if (photos.length === 0 && track) {
        // Only a song, no photos: report the beat plan instead of refusing.
        setError("");
        setResult(null);
        setStage("analyzing");
        setStageText(strings.reelStageAnalyzing);
        try {
          const buffer = track.buffer ?? (await decodeTrack(track.file));
          const grid = track.grid ?? analyzeTrack(buffer);
          setTrack({ ...track, grid });
          setBeatReport({
            bpm: Math.round(grid.bpm),
            beats: grid.beats.length,
            durationSec: Math.round(grid.duration),
          });
          setStage("done");
          setStageText("");
          setProgress(100);
        } catch {
          setStage("error");
          setStageText("");
          setError(strings.reelErrorRender);
        }
        return;
      }
      setError(formatMessage(strings.reelErrorTooFew, { count: String(photos.length) }));
      photosZone.current?.focus();
      photosInput.current?.focus();
      return;
    }
    if (!track) {
      setError(strings.reelErrorNoTrack);
      trackZone.current?.focus();
      trackInput.current?.focus();
      return;
    }
    if (freeUsed.current) {
      setLimitHit(true);
      return;
    }

    setError("");
    setResult(null);
    setPlaying(false);
    setStage("analyzing");
    setProgress(0);
    setStageText(strings.reelStageAnalyzing);

    try {
      let grid = track.grid;
      if (!grid && track.buffer) grid = analyzeTrack(track.buffer);
      else if (!grid && track.file) {
        const buffer = await decodeTrack(track.file);
        grid = analyzeTrack(buffer);
      }
      if (!grid) throw new Error("no-grid");
      const currentTrack: TrackItem = { ...track, grid };
      setTrack(currentTrack);

      const startSec = grid.beats[0] ?? 0;
      const lengthSec = sampleMode.current ? Math.min(reelLengthSec(grid), 4.5) : reelLengthSec(grid);
      const cuts = planCuts(grid, photos.length, preset.cutEvery, startSec, lengthSec);

      const imgs = await Promise.all(
        photos.map(
          (p) =>
            new Promise<{ img: HTMLImageElement }>((res) => {
              const img = new Image();
              img.onload = () => res({ img });
              img.onerror = () => res({ img });
              img.src = p.url;
            }),
        ),
      );
      drawsRef.current = imgs;
      planRef.current = { cuts, lengthMs: Math.round(lengthSec * 1000), preset };
      // The canvas mounts only once the "working" stage commits; give it a few
      // frames before the recorder grabs it (a queued start fires immediately
      // after the sample load, before React has flushed the stage change).
      let canvas = canvasRef.current;
      for (let i = 0; i < 90 && !canvas; i++) {
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        canvas = canvasRef.current;
      }
      if (!canvas) throw new Error("no-canvas");
      if (canvas) {
        canvas.width = REEL_W;
        canvas.height = REEL_H;
      }
      drawAt(0);

      setStage("rendering");
      setStageText(strings.reelStageRendering);
      const pass = await recordReelPass({
        canvas: canvas!,
        totalMs: Math.round(lengthSec * 1000),
        drawAt,
        onProgress: (p, s) => {
          setProgress(Math.round(p * 100));
          setStageText(
            s === "encoding" ? strings.reelStageEncoding : s === "validating" ? strings.reelStageValidating : strings.reelStageRendering,
          );
        },
        mimes,
        trackBuffer: currentTrack.buffer,
        trackOffsetSec: startSec,
      });

      const encode = pass.mp4 ?? pass.webm;
      if (!encode || pass.error) throw new Error(pass.error ?? "no-encoder");
      setStageText(strings.reelStageValidating);
      const probe = await probeReelBlob(encode.blob, { width: REEL_W, height: REEL_H, minDurationSec: lengthSec * 0.8 });
      if (!probe.ok) throw new Error("probe:" + probe.reason);

      freeUsed.current = true;
      setResult({
        encode,
        durationSec: probe.durationSec,
        bpm: grid.bpm,
        cuts: cuts.length,
        sizeMb: (encode.blob.size / (1024 * 1024)).toFixed(1) + " MB",
      });
      setStage("done");
      setStageText("");
      setProgress(100);
    } catch {
      setStage("error");
      setStageText("");
      setError(strings.reelErrorRender);
    }
  }, [busy, photos, track, preset, strings, drawAt, mimes]);


  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const on = () => setPlaying(!v.paused);
    v.addEventListener("play", on);
    v.addEventListener("pause", on);
    return () => {
      v.removeEventListener("play", on);
      v.removeEventListener("pause", on);
    };
  });

  // A queued start (the visitor pressed "Make my reel" while the sample set was
  // still loading) fires once the load has finished and the component has
  // re-rendered, so it sees the idle stage and the loaded photos.
  useEffect(() => {
    if (stage !== "idle" || !queuedStart.current) return;
    queuedStart.current = false;
    void start();
  }, [stage, start]);

  const showProgress = stage === "analyzing" || stage === "rendering";
  const hasStage = Boolean(result || showProgress || stage === "error");
  const trackOnlyReady = trackReady && photos.length === 0;
  const rootState =
    stage === "done" || result ? "result" : stage === "error" || error ? "error" : busy ? "working" : trackOnlyReady ? "result" : "idle";
  const startLabel = missing
    ? formatMessage(strings.reelStartNotReady, { missing })
    : result || limitHit
      ? strings.reelStartAgain
      : strings.reelStartReady;
  const taskReason = limitHit
    ? strings.reelLimitTitle
    : photos.length < MIN_PHOTOS
      ? formatMessage(strings.reelErrorTooFew, { count: String(photos.length) })
      : missing
        ? strings.reelErrorNoTrack
        : undefined;

  return (
    <div
        className={`reel-tool ${hasStage ? "" : "no-preview"}`}
        id="reel-maker-tool"
        data-capability="reel-maker"
        data-operation="tool-spec"
        data-state={rootState}
      >
      <div className="reel-controls">
        {/* Photos */}
        <div
          ref={photosZone}
          tabIndex={-1}
          className={`dropzone reel-dropzone ${dragOver === "photos" ? "is-over" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver("photos");
          }}
          onDragLeave={() => setDragOver(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(null);
            addPhotoFiles(Array.from(e.dataTransfer.files));
          }}
        >
          <label className="reel-field" htmlFor="reel-photos-input">
            <span className="reel-field-label">{strings.reelPhotosLabel}</span>
            <span className="reel-field-hint">{strings.reelPhotosHint}</span>
            <span className="reel-choose btn-secondary reel-choose-btn" aria-hidden="true">
              {strings.reelChoosePhotos}
            </span>
            <input
              ref={photosInput}
              id="reel-photos-input"
              data-tool-input="photos"
              type="file"
              accept="image/*"
              multiple
              className="reel-file-input"
              onChange={(e) => {
                addPhotoFiles(Array.from(e.target.files ?? []));
              }}
            />
          </label>
          <p className="reel-count" aria-live="polite">
            {formatMessage(strings.reelPhotosCount, { count: String(photos.length) })}
          </p>
          {photos.length ? (
            <ul className="reel-thumbs">
              {photos.map((p, i) => (
                <li key={p.url} className="reel-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`Photo ${i + 1}`} />
                  <button type="button" className="reel-thumb-remove" aria-label={strings.reelPhotosRemove} onClick={() => removePhoto(i)}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* Song */}
        <div
          ref={trackZone}
          tabIndex={-1}
          className={`dropzone reel-dropzone ${dragOver === "track" ? "is-over" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver("track");
          }}
          onDragLeave={() => setDragOver(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(null);
            const f = Array.from(e.dataTransfer.files).find((x) => x.type.startsWith("audio/") || /\.(mp3|wav|m4a|ogg)$/i.test(x.name));
            if (f) void setTrackFile(f);
          }}
        >
          <label className="reel-field" htmlFor="reel-track-input">
            <span className="reel-field-label">{strings.reelTrackLabel}</span>
            <span className="reel-field-hint">{strings.reelTrackHint}</span>
            <span className="reel-choose btn-secondary reel-choose-btn" aria-hidden="true">
              {strings.reelChooseTrack}
            </span>
            <input
              ref={trackInput}
              id="reel-track-input"
              data-tool-input="track"
              type="file"
              accept="audio/*"
              className="reel-file-input"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void setTrackFile(f);
              }}
            />
          </label>
          <p className="reel-count" aria-live="polite" data-tool-output={trackOnlyReady ? "track" : undefined}>
            {trackReading
              ? strings.reelStageAnalyzing
              : track
                ? formatMessage(strings.reelTrackLoaded, { name: track.file.name, duration: track.grid ? formatSec(track.grid.duration) : "" })
                : ""}
          </p>
          {track?.grid ? (
            <div className="beat-strip" role="img" aria-label={formatMessage(strings.reelStatBpm, { bpm: String(track.grid.bpm) })}>
              {track.grid.beats.slice(0, 48).map((b, i) => (
                <span key={`${b}-${i}`} className={`beat ${i % preset.cutEvery === 0 ? "hit" : ""}`} />
              ))}
            </div>
          ) : null}
        </div>

        {/* Style */}
        <div className="reel-field reel-style">
          <label className="reel-field-label" htmlFor="reel-preset">
            {strings.reelPresetLabel}
          </label>
          <select
            id="reel-preset"
            data-tool-input="style"
            className="reel-select"
            value={presetId}
            onChange={(e) => setPresetId(e.target.value as PresetId)}
          >
            {PRESETS.map((p) => {
              const key = `reelPreset${p.id.charAt(0).toUpperCase()}${p.id.slice(1)}` as keyof ReelMakerStrings;
              return (
                <option key={p.id} value={p.id}>
                  {strings[key]}
                </option>
              );
            })}
          </select>
        </div>

        <div className="reel-actions">
          <button
            type="button"
            data-tool-primary="true"
            className={`btn-primary reel-start ${missing || limitHit ? "is-not-ready" : ""}`}
            aria-disabled={limitHit ? "true" : undefined}
            data-task-reason={taskReason}
            onClick={() => {
              if (stage === "loading-sample") queuedStart.current = true;
              else void start();
            }}
          >
            {startLabel}
          </button>
          <button type="button" className="reel-sample btn-secondary" data-shipsite-example="true" onClick={() => void loadSample()} disabled={busy}>
            {strings.reelTrySample}
          </button>
          {sampleNote ? (
            <p className="reel-sample-credit" data-shipsite-example-credit={sampleNote}>
              {sampleNote}
            </p>
          ) : null}
          <p className="reel-privacy">{strings.reelPrivacy}</p>
          {error ? (
            <p className="reel-error" role="alert">
              {error}
              {stage === "error" ? (
                <>
                  {" "}
                  <button type="button" className="quiet-link" onClick={() => void start()}>
                    {strings.reelErrorRetry}
                  </button>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>

      {/* Preview: the working state draws here; the finished reel plays here.
          Before the visitor starts, nothing stands in for a result. */}
      {hasStage ? (
      <div className="reel-preview">
        {result || showProgress || stage === "error" ? (
        <div className="preview-frame reel-frame">
          {showProgress || stage === "error" ? (
            <canvas ref={canvasRef} className="reel-canvas" width={REEL_W} height={REEL_H} aria-hidden="true" />
          ) : null}
          {result ? (
            <video
              key={result.encode.blob.size}
              ref={videoRef}
              className="reel-video"
              src={URL.createObjectURL(result.encode.blob)}
              controls
              playsInline
              preload="metadata"
              onEnded={() => setPlaying(false)}
            />
          ) : null}
        </div>
        ) : null}

        {showProgress ? (
          <div className="reel-progress-block">
            <p className="reel-stage" role="status">
              {stageText}
            </p>
            <div
              className="reel-progressbar"
              role="progressbar"
              aria-label={strings.reelProgressLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div className="reel-progressbar-fill" style={{ width: `${progress}%` }} />
            </div>
            {stage === "rendering" && progress < 55 ? <p className="reel-free-note">{strings.reelFreeNote}</p> : null}
          </div>
        ) : null}

        {result ? (
          <section className="reel-result card" data-tool-output="result" aria-label={strings.reelResultTitle}>
            <h3 className="reel-result-title">{strings.reelResultTitle}</h3>
            <ul className="reel-stats">
              <li>{formatMessage(strings.reelStatBpm, { bpm: String(result.bpm) })}</li>
              <li>{formatMessage(strings.reelStatCuts, { count: String(result.cuts) })}</li>
              <li>{formatMessage(strings.reelStatDuration, { duration: formatSec(result.durationSec) })}</li>
              <li>{formatMessage(strings.reelStatSize, { size: result.sizeMb })}</li>
            </ul>
            <div className="reel-result-actions">
              <button
                type="button"
                className="btn-primary reel-play"
                onClick={togglePlay}
                aria-label={playing ? strings.reelPause : strings.reelPlay}
              >
                {playing ? strings.reelPause : strings.reelPlay}
              </button>
              <a
                className="btn-primary reel-download"
                href={URL.createObjectURL(result.encode.blob)}
                download={`vikas-editor-reel.${result.encode.ext}`}
                data-tool-download={result.encode.ext}
              >
                {result.encode.ext === "mp4" ? strings.reelDownloadMp4 : strings.reelDownloadWebm}
              </a>
            </div>
            <p className="reel-download-note">{strings.reelDownloadNote}</p>
          </section>
        ) : null}

        {limitHit ? (
          <section className="reel-limit card" data-tool-output="limit" aria-label={strings.reelLimitTitle}>
            <h3>{strings.reelLimitTitle}</h3>
            <dl className="reel-limit-facts">
              <div>
                <dt>{strings.reelLimitFree}</dt>
                <dd>{strings.reelLimitPaid}</dd>
              </div>
            </dl>
            <p className="reel-limit-workaround">{strings.reelLimitWorkaround}</p>
            <a className="btn-primary reel-limit-link" href="/pricing/">
              {strings.reelUpgradeLink}
            </a>
          </section>
        ) : null}
      </div>
      ) : null}
    </div>
  );
}
