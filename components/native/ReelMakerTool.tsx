"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SiteConfig } from "@/lib/site-config";
import type { UiStrings } from "@/lib/ui-strings";
import { formatMessage } from "@/lib/ui-strings";
import { LimitCard, OfferCard, PaywallMoments, type PaywallOffer } from "@/components/Paywall";

/**
 * The reel maker: the site's one tool, shared by the home page's first
 * screen and /reel-maker/ (variant changes only the framing, never the
 * controls). Photos are read, composed and encoded entirely in the
 * visitor's browser; nothing is uploaded.
 */

type Photo = { name: string; url: string; img: HTMLImageElement };
type ToolState = "idle" | "working" | "done" | "error";

const MIN_PHOTOS = 4;
const MAX_PHOTOS = 30;
const MAX_BYTES = 12 * 1024 * 1024;
const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;
const FREE_KEY = "vev-free-render";

export type ReelMakerToolProps = {
  config: SiteConfig;
  t: UiStrings;
};

export default function ReelMakerTool({ config, t }: ReelMakerToolProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [transition, setTransition] = useState("crossfade");
  const [seconds, setSeconds] = useState(2);
  const [state, setState] = useState<ToolState>("idle");
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [resultBytes, setResultBytes] = useState(0);
  const [resultSeconds, setResultSeconds] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [freeUsed, setFreeUsed] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cancelRef = useRef(false);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    try {
      setFreeUsed(sessionStorage.getItem(FREE_KEY) === "used");
    } catch {
      /* storage unavailable: treat as free */
    }
    const urls = urlsRef.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const ready = photos.length >= MIN_PHOTOS && !busy;

  const addFiles = useCallback(
    (list: FileList | File[]) => {
      const incoming = Array.from(list);
      if (incoming.length === 0) return;
      setError("");
      let problem = "";
      const picks: { name: string; file: File }[] = [];
      for (const file of incoming) {
        if (!file.type.startsWith("image/")) {
          problem = formatMessage(t.errNotImage, { name: file.name });
          continue;
        }
        if (file.size > MAX_BYTES) {
          problem = formatMessage(t.errTooLarge, { name: file.name });
          continue;
        }
        picks.push({ name: file.name, file });
      }
      if (photos.length + picks.length > MAX_PHOTOS) {
        setError(t.errTooMany);
        return;
      }
      if (picks.length === 0) {
        setError(problem);
        return;
      }
      // Load each image so we know it decodes before the render starts.
      let pending = picks.length;
      const loaded: Photo[] = [];
      for (const item of picks) {
        const url = URL.createObjectURL(item.file);
        urlsRef.current.push(url);
        const img = new Image();
        img.onload = () => {
          loaded.push({ name: item.name, url, img });
          pending -= 1;
          if (pending === 0) {
            setPhotos([...photos, ...loaded].slice(0, MAX_PHOTOS));
            if (problem) setError(problem);
          }
        };
        img.onerror = () => {
          pending -= 1;
          if (pending === 0) {
            setPhotos([...photos, ...loaded].slice(0, MAX_PHOTOS));
            setError(problem || formatMessage(t.errNotImage, { name: item.name }));
          }
        };
        img.src = url;
      }
    },
    [photos, t],
  );

  const loadSamples = useCallback(async () => {
    setError("");
    const picked: Photo[] = [];
    for (let i = 1; i <= MIN_PHOTOS; i += 1) {
      try {
        const res = await fetch(`/samples/sample-${i}.jpg`);
        const blob = await res.blob();
        const file = new File([blob], `sample-${i}.jpg`, { type: "image/jpeg" });
        const url = URL.createObjectURL(file);
        urlsRef.current.push(url);
        const img = new Image();
        // eslint-disable-next-line no-await-in-loop
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = url;
        });
        picked.push({ name: file.name, url, img });
      } catch {
        setError(t.errRender);
      }
    }
    setPhotos(picked.filter((p) => p.img?.naturalWidth));
  }, [t]);

  const onZoneKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  };

  /** Draw one composited frame for photo index i at local time f in [0,1). */
  const drawFrame = (ctx: CanvasRenderingContext2D, imgs: HTMLImageElement[], i: number, f: number) => {
    ctx.fillStyle = "#0d0a06";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const paint = (img: HTMLImageElement, p: number, mode: string, dir: number) => {
      if (!img?.naturalWidth) return;
      const zoom = mode === "zoom" ? 1 + 0.12 * p : 1;
      const scale = Math.max(WIDTH / img.naturalWidth, HEIGHT / img.naturalHeight) * zoom;
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.save();
      ctx.globalAlpha = 1;
      if (mode === "slide") {
        ctx.translate((1 - p) * dir * WIDTH, 0);
      } else if (mode === "wipe") {
        ctx.beginPath();
        ctx.rect(dir > 0 ? 0 : WIDTH - p * WIDTH, 0, p * WIDTH, HEIGHT);
        ctx.clip();
      } else if (mode === "crossfade") {
        ctx.globalAlpha = Math.min(1, p * 2);
      }
      ctx.drawImage(img, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
      ctx.restore();
    };
    if (i === 0) {
      paint(imgs[0], 1, "crossfade", 1);
    } else {
      const prev = imgs[i - 1];
      if (transition === "crossfade") {
        paint(prev, 1, "crossfade", 1);
        paint(imgs[i], f, "crossfade", 1);
      } else if (transition === "slide") {
        paint(imgs[i], f, "slide", 1);
        if (f < 0.5) paint(prev, 1, "crossfade", 1);
      } else if (transition === "wipe") {
        paint(prev, 1, "crossfade", 1);
        paint(imgs[i], f, "wipe", 1);
      } else {
        paint(imgs[i], 1, "zoom", f);
      }
    }
  };

  const render = useCallback(async () => {
    if (photos.length < MIN_PHOTOS) {
      setError(formatMessage(t.errTooFew, { count: MIN_PHOTOS - photos.length }));
      return;
    }
    if (freeUsed || sessionStorage.getItem(FREE_KEY) === "used") {
      setFreeUsed(true);
      return;
    }
    setError("");
    setBusy(true);
    setState("working");
    setResultUrl("");
    cancelRef.current = false;
    const imgs = photos.map((p) => p.img);
    const framesPerPhoto = Math.round(seconds * FPS);
    const totalFrames = framesPerPhoto * imgs.length;
    setProgress({ current: 0, total: totalFrames });
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setState("error");
      setError(t.errEncode);
      setBusy(false);
      return;
    }
    try {
      let bytes: Uint8Array;
      const supportsWebCodecs =
        typeof window !== "undefined" &&
        "VideoEncoder" in window &&
        (await window.VideoEncoder.isConfigSupported({
          codec: "avc1.640028",
          width: WIDTH,
          height: HEIGHT,
          bitrate: 4_000_000,
          framerate: FPS,
        }).then((s) => s.supported).catch(() => false));
      if (supportsWebCodecs) {
        const { Muxer, ArrayBufferTarget } = await import("mp4-muxer");
        const muxer = new Muxer({
          target: new ArrayBufferTarget(),
          video: { codec: "avc", width: WIDTH, height: HEIGHT, frameRate: FPS },
          fastStart: "in-memory",
        });
        const encoder = new window.VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: () => {
            /* handled by state below */
          },
        });
        encoder.configure({
          codec: "avc1.640028",
          width: WIDTH,
          height: HEIGHT,
          bitrate: 4_000_000,
          framerate: FPS,
        });
        let frameNo = 0;
        for (let i = 0; i < imgs.length; i += 1) {
          for (let f = 0; f < framesPerPhoto; f += 1) {
            if (cancelRef.current) throw new Error("cancelled");
            drawFrame(ctx, imgs, i, f / framesPerPhoto);
            const frame = new window.VideoFrame(canvas, {
              timestamp: Math.round((frameNo * 1_000_000) / FPS),
              duration: Math.round(1_000_000 / FPS),
            });
            encoder.encode(frame, { keyFrame: frameNo % (FPS * 2) === 0 });
            frame.close();
            frameNo += 1;
            if (frameNo % FPS === 0) {
              setProgress({ current: frameNo, total: totalFrames });
              // eslint-disable-next-line no-await-in-loop
              await new Promise((r) => setTimeout(r, 0));
            }
          }
        }
        setProgress({ current: totalFrames, total: totalFrames });
        await encoder.flush();
        encoder.close();
        muxer.finalize();
        bytes = new Uint8Array((muxer.target as { buffer: ArrayBuffer }).buffer);
      } else {
        const stream = canvas.captureStream(FPS);
        const mime = ["video/mp4;codecs=avc1.640028", "video/mp4"].find((m) =>
          typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m),
        );
        if (!mime) throw new Error("no-encoder");
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
        const chunks: BlobPart[] = [];
        rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
        const done = new Promise<void>((resolve) => {
          rec.onstop = () => resolve();
        });
        rec.start();
        let frameNo = 0;
        for (let i = 0; i < imgs.length; i += 1) {
          for (let f = 0; f < framesPerPhoto; f += 1) {
            if (cancelRef.current) break;
            drawFrame(ctx, imgs, i, f / framesPerPhoto);
            frameNo += 1;
            if (frameNo % FPS === 0) {
              setProgress({ current: frameNo, total: totalFrames });
              // eslint-disable-next-line no-await-in-loop
              await new Promise((r) => setTimeout(r, 0));
            }
          }
        }
        rec.stop();
        await done;
        setProgress({ current: totalFrames, total: totalFrames });
        bytes = new Uint8Array(await new Blob(chunks, { type: "video/mp4" }).arrayBuffer());
      }
      if (bytes.length < 10_000) throw new Error("short-output");
      const blob = new Blob([bytes.slice().buffer as ArrayBuffer], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);
      urlsRef.current.push(url);
      setResultUrl(url);
      setResultBytes(bytes.length);
      setResultSeconds(imgs.length * seconds);
      setState("done");
      try {
        sessionStorage.setItem(FREE_KEY, "used");
      } catch {
        /* storage unavailable */
      }
      setFreeUsed(true);
    } catch {
      setState("error");
      setError(t.errEncode);
    } finally {
      setBusy(false);
    }
  }, [photos, seconds, transition, t, freeUsed]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const startOver = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setResultUrl("");
    setState("idle");
    setError("");
    setPlaying(false);
  };

  const progressPct = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;
  const stageText = useMemo(
    () => formatMessage(t.progressStage, { current: Math.ceil(progress.current / FPS), total: Math.ceil(progress.total / FPS) }),
    [progress, t],
  );

  return (
    <div
      id="reel-maker-tool"
      className="tool-card"
      data-tool="reel-maker"
      data-capability="reel-maker"
      data-operation="render"
      data-state={state}
      data-tool-output={state === "done" ? "done" : state === "error" ? "error" : "idle"}
    >
      <div className="tool-rail">
        <span>{t.result916}</span>
        <span className="date-chip">in-browser</span>
      </div>
      <div className="tool-body">
        <div
          className="drop-zone"
          role="button"
          tabIndex={0}
          aria-label={t.choosePhotos}
          onClick={() => {
            if (fileInputRef.current) fileInputRef.current.value = "";
            fileInputRef.current?.click();
          }}
          onKeyDown={onZoneKeyDown}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            addFiles(e.dataTransfer.files);
          }}
          data-dragover={dragOver || undefined}
        >
          <svg className="dz-ic" viewBox="0 0 40 40" aria-hidden="true" fill="none">
            <rect x="4" y="8" width="24" height="20" rx="3" stroke="var(--accent)" strokeWidth="2" />
            <circle cx="12" cy="16" r="3" fill="var(--accent)" />
            <path d="M4 24l7-6 5 4 6-7 6 9" stroke="var(--accent)" strokeWidth="2" />
            <path d="M30 14v12M24 20h12" stroke="var(--teal)" strokeWidth="2" />
          </svg>
          <span className="dz-t">
            <b>{t.choosePhotos}</b>
            <span>
              {photos.length > 0
                ? formatMessage(t.photosAdded, { count: photos.length })
                : `${t.dropHere} ${t.choosePhotosBtn}`}
            </span>
          </span>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          data-tool-input="photos"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="visually-hidden"
          aria-label={t.choosePhotosBtn}
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
          }}
        />
        <div className="opts">
          <label className="field">
            {t.transitionLabel}
            <select value={transition} onChange={(e) => setTransition(e.target.value)}>
              <option value="crossfade">{t.transitionCrossfade}</option>
              <option value="slide">{t.transitionSlide}</option>
              <option value="zoom">{t.transitionZoom}</option>
              <option value="wipe">{t.transitionWipe}</option>
            </select>
          </label>
          <label className="field">
            {t.secondsLabel}
            <select value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>
              {[1.5, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {formatMessage(t.secondsOption, { n })}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="run-row">
          <button
            type="button"
            data-tool-primary
            className="btn-primary"
            aria-disabled={!ready}
            aria-busy={busy}
            onClick={() => (ready ? render() : setError(formatMessage(t.errTooFew, { count: MIN_PHOTOS - photos.length })))}
          >
            {busy ? t.runWorking : ready ? t.runReady : t.runNotReady}
          </button>
          <button type="button" className="quiet-link" onClick={loadSamples}>
            {t.sampleLoader}
          </button>
          <p className="tool-note">{t.privacyNote}</p>
        </div>
        {state === "working" && (
          <div className="working-bar" role="status">
            <div
              className="progress"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <i style={{ width: `${progressPct}%` }} />
            </div>
            <span className="stage-line">{stageText}</span>
          </div>
        )}
        {state === "error" && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        {freeUsed && (
          <OfferCard
            moment="return"
            offer={{
              id: "pro-intro",
              tierId: "pro",
              button: t.offerButton,
              terms: t.offerTerms,
              href: "/api/pay/checkout?plan=pro",
            }}
            title={t.freeUsedTitle}
            bullets={[t.offerBulletA, t.offerBulletB, t.offerBulletC]}
            workaround={t.freeUsedBody}
          />
        )}
        {state === "done" && resultUrl && (
          <div className="result-window">
            <div className="result-head">
              <span>
                {t.result916} — {resultSeconds >= 60 ? `${Math.floor(resultSeconds / 60)}:${String(resultSeconds % 60).padStart(2, "0")}` : `0:${String(resultSeconds).padStart(2, "0")}`}
              </span>
              <span>{(resultBytes / 1_000_000).toFixed(1)} MB</span>
            </div>
            <div className="result-stage">
              {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
              <video
                ref={videoRef}
                src={resultUrl}
                onEnded={() => setPlaying(false)}
                onPause={() => setPlaying(false)}
                onPlay={() => setPlaying(true)}
                controls
                aria-label={t.result916}
              />
            </div>
            <div className="result-foot">
              <button type="button" className="play" onClick={togglePlay} aria-label={playing ? t.pauseReel : t.playReel}>
                {playing ? t.pauseReel : t.playReel}
              </button>
              <a className="btn-secondary" href={resultUrl} download="vikas-reel.mp4" data-download="mp4">
                {t.downloadReel}
              </a>
              <button type="button" className="quiet-link" onClick={startOver}>
                {t.startOver}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
