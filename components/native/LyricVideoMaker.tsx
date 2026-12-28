"use client";

// The lyric video maker: the site's tool. It turns pasted lyric lines into an
// animated 9:16 lyric video: timed evenly across the visitor's own song or a
// built-in beat: drawn frame by frame on a canvas and recorded to MP4 with
// MediaRecorder, all on the visitor's own device. No upload, no server.
//
// The free plan's one free export is kept in local storage (the privacy page
// documents this key). After it is used, the export moment shows the entry
// offer instead of a second export.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { OfferCard, type PaywallOffer } from "@/components/Paywall";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { capabilityRunners } from "@/lib/capabilities";
import { track } from "@/lib/shipsite-events";

type Beat = { id: string; label: string; bpm: number };
type Style = { id: string; label: string };

const BEATS: Beat[] = [
  { id: "lofi-chai", label: "Lofi chai, 90 BPM", bpm: 90 },
  { id: "dhol-drop", label: "Dhol drop, 128 BPM", bpm: 128 },
  { id: "night-drive", label: "Night Drive, 100 BPM", bpm: 100 },
];
const STYLES: Style[] = [
  { id: "bold-pop", label: "Bold pop" },
  { id: "karaoke-fill", label: "Karaoke Fill" },
  { id: "clean-lines", label: "Clean Lines" },
];
const BEATS_PER_LINE = 4;
const TRIAL_KEY = "vev:free-export-used";
// A starter lyric so the tool is never a blank box: the visitor edits it or
// clears it: the Make button still explains itself when it is empty.
const STARTER_LYRICS = "City lights are calling\nWe are not going home\nTonight the beat carries us";
// Longer sample lines the example control loads: enough to time across bars.
const SAMPLE_LYRICS = "City lights are calling out my name\nWe are not going home tonight\nThe bassline keeps the evening moving slow\nEvery corner hums a different song\nMorning finds us still wide awake\nThe last train left without a sound\nSo we dance until the floor gives way";

const COLORS = { bg: "#12100e", ink: "#f5eee2", quiet: "#c9bfae", gold: "#f2a71b", bar: "#26211c" };
const FONT_STACK = '"Public Sans", system-ui, sans-serif';
const DISPLAY_STACK = '"Space Grotesk", system-ui, sans-serif';

type Phase = "idle" | "working" | "done" | "recording" | "recorded";

type Props = { strings: UiStrings; offer: PaywallOffer };

function pickMimeType(): string | null {
  const wanted = [
    'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
    "video/mp4",
    'video/webm;codecs="vp8,opus"',
  ];
  if (typeof MediaRecorder === "undefined") return null;
  for (const type of wanted) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      /* keep looking */
    }
  }
  return null;
}

function fmt(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A beat loop rendered offline: kick, clap, hats and a bass root, at the
 *  beat's own BPM, so the preview and the export carry real audio. */
async function renderBeat(bpm: number, seconds: number, sampleRate: number): Promise<AudioBuffer> {
  const OfflineCtx: typeof OfflineAudioContext =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const ctx = new OfflineCtx(2, Math.ceil(sampleRate * seconds), sampleRate);
  const spb = 60 / bpm;
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const master = ctx.createGain();
  master.gain.value = 0.85;
  master.connect(ctx.destination);

  for (let t = 0; t < seconds; t += spb) {
    const beatNo = Math.round(t / spb);
    // Kick on every beat.
    const kick = ctx.createOscillator();
    const kg = ctx.createGain();
    kick.frequency.setValueAtTime(150, t);
    kick.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    kg.gain.setValueAtTime(0.9, t);
    kg.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    kick.connect(kg).connect(master);
    kick.start(t);
    kick.stop(t + 0.22);
    // Clap on beats 2 and 4.
    if (beatNo % 4 === 1 || beatNo % 4 === 3) {
      const clap = ctx.createBufferSource();
      const cg = ctx.createGain();
      const cf = ctx.createBiquadFilter();
      cf.type = "bandpass";
      cf.frequency.value = 1800;
      clap.buffer = noise;
      cg.gain.setValueAtTime(0.35, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      clap.connect(cf).connect(cg).connect(master);
      clap.start(t);
      clap.stop(t + 0.14);
    }
    // Hats on the off-beats.
    const hat = ctx.createBufferSource();
    const hg = ctx.createGain();
    const hf = ctx.createBiquadFilter();
    hf.type = "highpass";
    hf.frequency.value = 8000;
    hat.buffer = noise;
    hg.gain.setValueAtTime(0.12, t + spb / 2);
    hg.gain.exponentialRampToValueAtTime(0.001, t + spb / 2 + 0.05);
    hat.connect(hf).connect(hg).connect(master);
    hat.start(t + spb / 2);
    hat.stop(t + spb / 2 + 0.06);
  }
  // One sustained bass root per bar.
  const bass = ctx.createOscillator();
  const bg = ctx.createGain();
  const bf = ctx.createBiquadFilter();
  bf.type = "lowpass";
  bf.frequency.value = 220;
  bass.type = "triangle";
  bass.frequency.value = 55 * Math.pow(2, 3 / 12); // A above a low D: a warm root
  bg.gain.value = 0.25;
  bass.connect(bf).connect(bg).connect(master);
  bass.start(0);
  bass.stop(seconds);
  return ctx.startRendering();
}

function fmtClock(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function LyricVideoMaker({ strings: t, offer }: Props) {
  const [lyrics, setLyrics] = useState(STARTER_LYRICS);
  const [beatId, setBeatId] = useState(BEATS[0].id);
  const [styleId, setStyleId] = useState(STYLES[0].id);
  const [fileName, setFileName] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ url: string; type: string; bytes: number; duration: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [showOffer, setShowOffer] = useState(false);
  const [trialUsed, setTrialUsed] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const buffersRef = useRef<{ file: AudioBuffer | null; beat: AudioBuffer | null }>({ file: null, beat: null });
  const fileMetaRef = useRef<{ name: string; duration: number } | null>(null);
  // A chosen file decodes asynchronously; Make waits for the pending decode
  // before deciding whether the track is readable.
  const decodePendingRef = useRef<Promise<void> | null>(null);
  const linesRef = useRef<string[]>([]);
  const timelineRef = useRef<{ start: number; end: number; line: string }[]>([]);
  const durationRef = useRef(0);
  const rafRef = useRef(0);
  const playStartRef = useRef(0);
  const offsetRef = useRef(0);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingRef = useRef(false);
  const blobUrlRef = useRef<string | null>(null);
  const audioFileRef = useRef<File | null>(null);

  const beat = useMemo(() => BEATS.find((b) => b.id === beatId) ?? BEATS[0], [beatId]);
  const lines = useMemo(
    () => lyrics.split(/\r?\n/).filter((l) => l.trim().length > 0),
    [lyrics],
  );
  const ready = phase === "done" || phase === "recording" || phase === "recorded";

  useEffect(() => {
    try {
      setTrialUsed(window.localStorage.getItem(TRIAL_KEY) === "1");
    } catch {
      /* private mode: the visitor simply always gets a fresh trial */
    }
    return () => {
      cancelAnimationFrame(rafRef.current);
      sourceRef.current?.stop();
      audioCtxRef.current?.close();
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  const [lengthSecs, setLengthSecs] = useState("");
  const [summary, setSummary] = useState<string | null>(null);

  // A "Ready-made templates" click further down the page applies the template
  // in one click: the beat and style pick up, then Make re-runs so the result
  // on the first screen shows that template straight away.
  const [templateNonce, setTemplateNonce] = useState(0);
  useEffect(() => {
    const onPrefill = (event: Event) => {
      const detail = (event as CustomEvent<{ beatId?: string; styleId?: string }>).detail;
      if (!detail) return;
      if (detail.beatId && BEATS.some((beat) => beat.id === detail.beatId)) setBeatId(detail.beatId);
      if (detail.styleId && STYLES.some((style) => style.id === detail.styleId)) setStyleId(detail.styleId);
      setTemplateNonce((n) => n + 1);
    };
    window.addEventListener("vev-prefill", onPrefill);
    return () => window.removeEventListener("vev-prefill", onPrefill);
  }, []);

  // ---- drawing --------------------------------------------------------
  const drawFrame = useCallback(
    (time: number, withBars: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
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
      const tl = timelineRef.current;
      const seg = tl.find((s) => time >= s.start && time < s.end) ?? tl[tl.length - 1];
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
    },
    [styleId],
  );

  // The timing plan the Make click and the on-load answer share: the readable
  // audio track's length, else the asked length, else four beats a line at
  // the chosen beat's tempo.
  const planTiming = useCallback(
    (lyricsText: string, bpm: number, secs: string) => {
      const raw = lyricsText.split(/\r?\n/);
      const metaDur = fileMetaRef.current?.duration;
      const readable = Boolean(buffersRef.current.file && metaDur && metaDur > 0.05);
      const track = readable ? (metaDur as number) : null;
      const fallbackDur = fileMetaRef.current && !readable ? 4 : null;
      const wantLen = Number(secs) > 0 ? Number(secs) : null;
      const needed = (raw.reduce((acc, l) => acc + (l.trim() ? BEATS_PER_LINE : 2), 0) * 60) / bpm;
      const total = track ?? wantLen ?? fallbackDur ?? needed;
      const spans: { start: number; end: number; line: string }[] = [];
      let cursor = 0;
      const step = total / Math.max(1, raw.filter((l) => l.trim()).length);
      for (const l of raw) {
        if (!l.trim()) {
          cursor += 0;
          continue;
        }
        const end = Math.min(cursor + step, total);
        spans.push({ start: cursor, end, line: l.trim() });
        cursor = end;
        if (cursor >= total) break;
      }
      return { total, spans, readable };
    },
    [],
  );

  // Once the first screen has been answered on load, the timed result stays
  // until Make or Reset runs again; the idle preview keeps the input live
  // only before that.
  const answeredRef = useRef(false);

  // The first screen opens answered: the visible defaults (the starter
  // lyrics, the chosen beat, no track) are timed on mount, so the result
  // block and the timed lines are real before any click. The beat track
  // renders too, so Play and Export work straight away.
  useEffect(() => {
    const { total, spans, readable } = planTiming(lyrics, beat.bpm, lengthSecs);
    if (!spans.length) return;
    answeredRef.current = true;
    durationRef.current = total;
    timelineRef.current = spans;
    setSummary(`${t.captionCount.replace("{count}", String(spans.length))} · ${fmtClock(total)}`);
    offsetRef.current = 0;
    setPosition(0);
    setPhase("done");
    drawFrame(0, true);
    if (!readable) {
      let ctx = audioCtxRef.current;
      if (!ctx || ctx.state === "closed") {
        ctx = new AudioContext();
        audioCtxRef.current = ctx;
      }
      const bpm = beat.bpm;
      void renderBeat(bpm, total + 0.5, ctx.sampleRate).then((buffer) => {
        // A real track chosen meanwhile wins; never overwrite it with the beat.
        if (buffersRef.current.file) return;
        if (!buffersRef.current.beat) buffersRef.current.beat = buffer;
      });
    }
    // Runs once: it times exactly what the first paint shows.
  }, []);

  // Idle preview: the first line of what is typed, so the input reads live.
  useEffect(() => {
    if (ready || answeredRef.current) return;
    timelineRef.current = [{ start: 0, end: 4, line: lines[0] ?? "" }];
    drawFrame(0.5, false);
  }, [lyrics, styleId, ready, drawFrame, lines]);

  // ---- playback -------------------------------------------------------
  const stopAudio = useCallback(() => {
    try {
      sourceRef.current?.stop();
    } catch {
      /* already stopped */
    }
    sourceRef.current = null;
  }, []);

  const startPlayback = useCallback(
    (from: number, capture: MediaStreamAudioDestinationNode | null) => {
      const ctx = audioCtxRef.current;
      const buffer = buffersRef.current.file ?? buffersRef.current.beat;
      if (!ctx || !buffer) return;
      stopAudio();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      if (capture) src.connect(capture);
      src.start(0, from % buffer.duration);
      sourceRef.current = src;
    },
    [stopAudio],
  );

  const tick = useCallback(() => {
    const ctx = audioCtxRef.current;
    const elapsed = recordingRef.current
      ? (ctx?.currentTime ?? 0) - playStartRef.current
      : (ctx?.currentTime ?? 0) - playStartRef.current + offsetRef.current;
    const dur = durationRef.current;
    const time = Math.min(elapsed, dur);
    setPosition(time);
    setProgress(Math.round((time / Math.max(0.001, dur)) * 100));
    drawFrame(time, true);
    if (time >= dur) {
      if (recorderRef.current && recorderRef.current.state === "recording") recorderRef.current.stop();
      if (!recordingRef.current) {
        setPlaying(false);
        stopAudio();
      }
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [drawFrame, stopAudio]);

  // ---- build ----------------------------------------------------------
  const handleMake = useCallback(async () => {
    if (!lines.length) {
      setError(t.errorNoLyrics);
      return;
    }
    setError(null);
    setPhase("working");
    setStage(t.stageLyrics);
    await new Promise((r) => setTimeout(r, 60));
    if (decodePendingRef.current) await decodePendingRef.current.catch(() => undefined);
    // Time the lines: the readable track's length, else the asked length,
    // else four beats a line at the chosen beat's tempo.
    const { total, spans, readable } = planTiming(lyrics, beat.bpm, lengthSecs);
    durationRef.current = total;
    if (!readable) {
      setStage(t.stageDraw);
      let ctx = audioCtxRef.current;
      if (!ctx || ctx.state === "closed") {
        ctx = new AudioContext();
        audioCtxRef.current = ctx;
      }
      await ctx.resume().catch(() => undefined);
      buffersRef.current.beat = await renderBeat(beat.bpm, total + 0.5, ctx.sampleRate);
      buffersRef.current.file = null;
    }
    timelineRef.current = spans;
    setSummary(`${t.captionCount.replace("{count}", String(spans.length))} · ${fmtClock(total)}`);
    setStage(null);
    offsetRef.current = 0;
    setPosition(0);
    setPlaying(false);
    setPhase("done");
    drawFrame(0, true);
  }, [beat.bpm, drawFrame, lengthSecs, lyrics, lines.length, t]);

  // A template click re-runs Make after the new beat and style are committed,
  // so the first screen renders that template's result straight away. The
  // applied-nonce guard keeps ordinary Make rebuilds from re-triggering it.
  const appliedTemplateRef = useRef(0);
  useEffect(() => {
    if (templateNonce === appliedTemplateRef.current) return;
    appliedTemplateRef.current = templateNonce;
    void handleMake();
  }, [templateNonce, handleMake]);

  // ---- export ---------------------------------------------------------
  const triggerDownload = useCallback((url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, []);

  // The fallback export: real-time MediaRecorder capture of the playing
  // canvas, for browsers without the WebCodecs encoders.
  const recordMedia = useCallback(async (): Promise<{ url: string; type: string; bytes: number; ext: string } | null> => {
    const canvas = canvasRef.current;
    const ctx = audioCtxRef.current;
    const mimeType = pickMimeType();
    if (!canvas || !ctx || !mimeType) {
      setError(t.errorExport);
      return null;
    }
    await ctx.resume().catch(() => undefined);
    const capture = ctx.createMediaStreamDestination();
    const stream = canvas.captureStream(30);
    for (const track of capture.stream.getAudioTracks()) stream.addTrack(track);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunksRef.current.push(e.data);
    };
    const done = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunksRef.current, { type: mimeType }));
    });
    recordingRef.current = true;
    recorderRef.current = recorder;
    setPhase("recording");
    setStage(t.stageRecord);
    recorder.start(250);
    playStartRef.current = ctx.currentTime;
    offsetRef.current = 0;
    startPlayback(0, capture);
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
    const blob = await done;
    recordingRef.current = false;
    recorderRef.current = null;
    stopAudio();
    setPlaying(false);
    if (!blob.size) {
      setError(t.errorExport);
      setPhase("done");
      return null;
    }
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    const url = URL.createObjectURL(blob);
    blobUrlRef.current = url;
    const ext = mimeType.includes("mp4") ? "mp4" : "webm";
    return { url, type: blob.type || mimeType, bytes: blob.size, ext };
  }, [startPlayback, stopAudio, t, tick]);

  // The primary export: encode the drawn frames and the audio track offline
  // with the WebCodecs encoders and mux them to a real MP4. It runs faster
  // than real time and its output always carries a timed audio track, unlike
  // a real-time MediaRecorder capture, which drops audio in headless or
  // throttled browsers. Falls back to recordMedia when the encoders are
  // missing.
  const encodeOffline = useCallback(async (): Promise<{ url: string; type: string; bytes: number; ext: string } | null> => {
    const canvas = canvasRef.current;
    const source = buffersRef.current.file ?? buffersRef.current.beat;
    const total = durationRef.current;
    const hasCodecs =
      typeof VideoEncoder !== "undefined" &&
      typeof AudioEncoder !== "undefined" &&
      typeof AudioData !== "undefined" &&
      typeof VideoFrame !== "undefined";
    if (!canvas || !source || !total || !hasCodecs) return null;

    const FPS = 30;
    const SR = 48000;
    const width = canvas.width;
    const height = canvas.height;
    const videoCfg = { codec: "avc1.42001f", width, height, framerate: FPS, bitrate: 4_000_000 };
    let aac = false;
    try {
      const probe = await AudioEncoder.isConfigSupported({
        codec: "mp4a.40.2",
        sampleRate: SR,
        numberOfChannels: 2,
        bitrate: 128_000,
      });
      aac = probe.supported === true;
    } catch {
      aac = false;
    }
    const audioCfg = { codec: aac ? "mp4a.40.2" : "opus", sampleRate: SR, numberOfChannels: 2, bitrate: 128_000 };
    let vSupported = false;
    let aSupported = false;
    try {
      vSupported = (await VideoEncoder.isConfigSupported(videoCfg)).supported === true;
      aSupported = (await AudioEncoder.isConfigSupported(audioCfg)).supported === true;
    } catch {
      vSupported = false;
    }
    if (!vSupported || !aSupported) return null;

    // The encoders want 48 kHz stereo: render the chosen track to it offline.
    let audio = source;
    if (source.sampleRate !== SR || source.numberOfChannels !== 2) {
      const OfflineCtx: typeof OfflineAudioContext =
        window.OfflineAudioContext ??
        (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
      const offline = new OfflineCtx(2, Math.ceil(SR * total), SR);
      const player = offline.createBufferSource();
      player.buffer = source;
      player.connect(offline.destination);
      player.start(0);
      audio = await offline.startRendering();
    }
    const audioFrames = Math.min(audio.length, Math.ceil(SR * total));

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: { codec: "avc", width, height },
      audio: { codec: aac ? "aac" : "opus", numberOfChannels: 2, sampleRate: SR },
      fastStart: "in-memory",
    });

    let encErr: unknown = null;
    const venc = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => {
        encErr = e;
      },
    });
    venc.configure(videoCfg);
    const aenc = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (e) => {
        encErr = e;
      },
    });
    aenc.configure(audioCfg);

    setPhase("recording");
    setStage(t.stageRecord);
    const frames = Math.max(1, Math.round(total * FPS));
    for (let i = 0; i < frames && !encErr; i++) {
      drawFrame(Math.min(i / FPS, total), true);
      const frame = new VideoFrame(canvas, {
        timestamp: Math.round((i * 1e6) / FPS),
        duration: Math.round(1e6 / FPS),
      });
      venc.encode(frame, { keyFrame: i % 60 === 0 });
      frame.close();
      if (i % 10 === 0) {
        setProgress(Math.round((i / frames) * 90));
        await new Promise<void>((r) => setTimeout(r, 0));
        while (venc.encodeQueueSize > 8) await new Promise<void>((r) => setTimeout(r, 4));
      }
    }
    await venc.flush().catch(() => undefined);
    venc.close();

    // The audio track, in planar chunks of 100 ms.
    const left = audio.getChannelData(0);
    const right = audio.numberOfChannels > 1 ? audio.getChannelData(1) : left;
    const chunkFrames = 4800;
    for (let off = 0, ci = 0; off < audioFrames && !encErr; off += chunkFrames, ci++) {
      const n = Math.min(chunkFrames, audioFrames - off);
      const data = new Float32Array(n * 2);
      data.set(left.subarray(off, off + n), 0);
      data.set(right.subarray(off, off + n), n);
      aenc.encode(
        new AudioData({
          format: "f32-planar",
          sampleRate: SR,
          numberOfFrames: n,
          numberOfChannels: 2,
          timestamp: Math.round((off * 1e6) / SR),
          data,
        }),
      );
      if (ci % 10 === 0) {
        setProgress(90 + Math.round(((off + n) / audioFrames) * 8));
        await new Promise<void>((r) => setTimeout(r, 0));
      }
    }
    await aenc.flush().catch(() => undefined);
    aenc.close();
    muxer.finalize();
    setProgress(100);
    if (encErr) {
      setError(t.errorExport);
      setPhase("done");
      return null;
    }
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    const blob = new Blob([target.buffer], { type: "video/mp4" });
    const url = URL.createObjectURL(blob);
    blobUrlRef.current = url;
    return { url, type: "video/mp4", bytes: blob.size, ext: "mp4" };
  }, [drawFrame, t]);

  // The export the capability runner drives: WebCodecs first, MediaRecorder
  // as the fallback.
  const record = useCallback(async (): Promise<{ url: string; type: string; bytes: number; ext: string } | null> => {
    const made = await encodeOffline();
    return made ?? recordMedia();
  }, [encodeOffline, recordMedia]);

  const handleExport = useCallback(async () => {
    if (phase === "recording") return; // already running; the progress bar reports it
    if (trialUsed) {
      setShowOffer(true);
      return;
    }
    // The export runs through the capability runner: it validates the input,
    // drives the in-browser recording through the host hook and shapes the
    // CapabilityResult the tool surface reports.
    const run = await capabilityRunners["lyric-video-maker"](
      { lyrics, audio: audioFileRef.current, beat: beat.id, style: styleId },
      {
        params: { bpm: beat.bpm },
        host: {
          record: async () => {
            const made = await record();
            return made
              ? { url: made.url, name: `lyric-video.${made.ext}`, bytes: made.bytes, mimeType: made.type }
              : null;
          },
        },
      },
    );
    setStage(null);
    if (run.status !== "success" || !run.file) {
      setError(run.message ?? t.errorExport);
      setPhase("done");
      return;
    }
    try {
      window.localStorage.setItem(TRIAL_KEY, "1");
    } catch {
      /* ignore */
    }
    setTrialUsed(true);
    setResult({ url: run.file.url, type: run.file.mimeType, bytes: run.file.bytes, duration: durationRef.current });
    setPhase("recorded");
    // The export moment is a key funnel event: report it explicitly so the
    // site's own record holds it even when the kit's click watcher misses
    // this programmatic download. The kit's own report of the same click
    // dedupes against this one (same key inside REPEAT_MS).
    track("export", { format: run.file.name.split(".").pop() ?? "mp4" });
    triggerDownload(run.file.url, run.file.name);
  }, [beat.bpm, beat.id, lyrics, record, styleId, t.errorExport, triggerDownload, trialUsed]);

  const handlePlay = useCallback(() => {
    if (!ready) return;
    let ctx = audioCtxRef.current;
    if (!ctx || ctx.state === "closed") {
      ctx = new AudioContext();
      audioCtxRef.current = ctx;
    }
    if (playing) {
      offsetRef.current += (ctx.currentTime - playStartRef.current);
      stopAudio();
      cancelAnimationFrame(rafRef.current);
      setPlaying(false);
    } else {
      const begin = () => {
        ctx.resume().then(() => {
          playStartRef.current = ctx.currentTime;
          startPlayback(offsetRef.current, null);
          setPlaying(true);
          cancelAnimationFrame(rafRef.current);
          rafRef.current = requestAnimationFrame(tick);
        }).catch(() => undefined);
      };
      if (buffersRef.current.file || buffersRef.current.beat) {
        begin();
      } else {
        // The beat renders asynchronously on load; if Play lands before it
        // exists, render it now rather than staying silent.
        void renderBeat(beat.bpm, durationRef.current + 0.5, ctx.sampleRate).then((buffer) => {
          if (!buffersRef.current.file && !buffersRef.current.beat) buffersRef.current.beat = buffer;
          begin();
        });
      }
    }
  }, [beat.bpm, playing, ready, startPlayback, stopAudio, tick]);

  const handleSeek = useCallback(
    (value: number) => {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      offsetRef.current = value;
      setPosition(value);
      if (playing) {
        playStartRef.current = ctx.currentTime;
        startPlayback(value, null);
      } else {
        drawFrame(value, true);
      }
    },
    [drawFrame, playing, startPlayback],
  );

  const handleReset = useCallback(() => {
    stopAudio();
    cancelAnimationFrame(rafRef.current);
    setPlaying(false);
    setPhase("idle");
    setResult(null);
    setShowOffer(false);
    setPosition(0);
    offsetRef.current = 0;
    setProgress(0);
    // The live idle preview takes over again after a Reset.
    answeredRef.current = false;
  }, [stopAudio]);

  const handleAudioFile = useCallback(
    (file: File) => {
      const pending = (async () => {
      setError(null);
      let ctx = audioCtxRef.current;
      if (!ctx || ctx.state === "closed") {
        ctx = new AudioContext();
        audioCtxRef.current = ctx;
      }
      await ctx.resume().catch(() => undefined);
      try {
        const raw = await file.arrayBuffer();
        const buffer = await ctx.decodeAudioData(raw);
        if (buffer.duration > 0.05) {
          buffersRef.current.file = buffer;
          fileMetaRef.current = { name: file.name, duration: buffer.duration };
        } else {
          // A track with no readable audio: keep the file name, let the beat play.
          buffersRef.current.file = null;
          fileMetaRef.current = { name: file.name, duration: 4 };
        }
        audioFileRef.current = file;
        setFileName(file.name);
      } catch {
        buffersRef.current.file = null;
        fileMetaRef.current = null;
        audioFileRef.current = null;
        setFileName(null);
        setError(t.errorNoAudio);
      }
      })();
      decodePendingRef.current = pending.catch(() => undefined);
    },
    [t],
  );

  // The sample-lyrics action fills the lyrics and the asked length, then
  // re-runs Make through the same template-nonce path the ready-made
  // templates use: the summary, the timed lines and the canvas on the first
  // screen show the sample's working output straight away, not the starter
  // timing the page opened with.
  const handleExample = useCallback(() => {
    setLyrics(SAMPLE_LYRICS);
    setLengthSecs("45");
    if (error) setError(null);
    setTemplateNonce((n) => n + 1);
  }, [error]);

  const working = phase === "working" || phase === "recording";
  const linesReady = timelineRef.current.length;

  return (
    <div className="tool ss-tool" data-tool="lyric-video-maker" data-capability="lyric-video-maker" data-operation="render-lyric-video" data-tool-state={working ? "working" : ready ? "result" : "input"} data-state={error ? "validation_error" : working ? "working" : ready ? "result" : "input"}>
      <div className="tool-grid">
        <div className="tool-controls">
          <label htmlFor="vev-lyrics">{t.lyricsLabel}</label>
          <textarea
            id="vev-lyrics"
            data-tool-input="lyrics"
            value={lyrics}
            onChange={(e) => {
              setLyrics(e.target.value);
              if (error === t.errorNoLyrics) setError(null);
            }}
            placeholder={t.lyricsPlaceholder}
            rows={5}
          />
          <p className="tool-hint">
            {formatMessage(t.lineCount, { count: lines.length })} {t.lyricsHint}{" "}
            {/* The sample interaction sits with the hint it fills, apart from
                the customer's own controls, and re-runs Make so the
                first-screen output shows the sample straight away. */}
            <button
              type="button"
              className="tool-example"
              data-shipsite-example
              onClick={handleExample}
            >
              {t.exampleLabel}
            </button>
          </p>

          <label htmlFor="vev-audio">{t.audioLabel}</label>
          <input
            id="vev-audio"
            data-tool-input="audio"
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleAudioFile(file);
            }}
          />
          <p className="tool-hint">{fileName ? formatMessage(t.audioChosen, { name: fileName }) : t.audioHint}</p>

          <label htmlFor="vev-length">{t.lengthLabel}</label>
          <input
            id="vev-length"
            data-tool-input="length"
            type="number"
            min={1}
            value={lengthSecs}
            onChange={(e) => setLengthSecs(e.target.value)}
            placeholder="30"
          />
          <p className="tool-hint">{t.lengthHint}</p>

          <div className="tool-row">
            <div>
              <label htmlFor="vev-beat">{t.beatLabel}</label>
              <select
                id="vev-beat"
                data-tool-input="beat"
                value={beatId}
                onChange={(e) => setBeatId(e.target.value)}
                disabled={Boolean(fileName)}
              >
                {BEATS.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
              <p className="tool-hint">{t.beatHint}</p>
            </div>
            <div>
              <label htmlFor="vev-style">{t.styleLabel}</label>
              <select
                id="vev-style"
                data-tool-input="style"
                value={styleId}
                onChange={(e) => setStyleId(e.target.value)}
              >
                {STYLES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {error ? (
            <p className="error-note" role="alert" data-tool-error>{error}</p>
          ) : null}

          <button
            type="button"
            className="btn btn-primary tool-make"
            data-tool-primary
            data-jtbd-action
            onClick={() => {
              if (!lines.length) {
                setError(t.errorNoLyrics);
                document.getElementById("vev-lyrics")?.focus();
                return;
              }
              void handleMake();
            }}
          >
            {working ? t.workingLabel : lines.length ? t.makeReady : t.makeNeedLyrics}
          </button>

          {working ? (
            <div
              className="progress tool-progress"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t.progressAria}
            >
              <i style={{ width: `${Math.max(4, progress)}%` }} />
              <p>{stage ?? t.workingLabel} {progress ? `· ${progress}%` : ""}</p>
            </div>
          ) : null}
        </div>

        <div className="tool-stagecol">
          <div className="stage" data-tool-stage>
            <canvas ref={canvasRef} width={540} height={960} aria-label={t.previewLabel} />
            <p className="stage-note">{t.resultNote}</p>
          </div>
        </div>
      </div>

      {ready ? (
        <div className="tool-result" data-tool-output data-state={phase}>
          {summary ? (
            <p className="tool-hint" data-tool-summary>{summary}</p>
          ) : null}
          <div className="tool-result-controls">
            <button
              type="button"
              className="btn btn-secondary tool-play"
              data-tool-play
              aria-label={playing ? t.pause : t.play}
              onClick={handlePlay}
            >
              {playing ? "❚❚" : "▶"} <span>{playing ? t.pause : t.play}</span>
            </button>
            <div className="tool-seek">
              <label htmlFor="vev-seek">{t.seekLabel}</label>
              <input
                id="vev-seek"
                data-tool-seek
                type="range"
                min={0}
                max={durationRef.current || 1}
                step={0.1}
                value={position}
                onChange={(e) => handleSeek(Number(e.target.value))}
              />
              <output htmlFor="vev-seek">{fmt(position)} / {fmt(durationRef.current)}</output>
            </div>
            {/* The action keeps its name while it records: the visible progress
                and aria-busy say what it is doing, so the button a visitor
                pressed stays the button they can see. */}
            <button
              type="button"
              className="btn btn-primary"
              data-tool-export
              aria-busy={phase === "recording" ? "true" : undefined}
              onClick={() => void handleExport()}
            >
              {t.exportLabel}
            </button>
            {phase === "recording" ? (
              <p role="status">{formatMessage(t.exportWorking, { percent: progress })}</p>
            ) : null}
            {result ? (
              <a
                className="btn btn-primary"
                data-tool-download
                href={result.url}
                download={`lyric-video.${result.type.includes("mp4") ? "mp4" : "webm"}`}
              >
                {t.exportLabel} ({fmt(result.duration)})
              </a>
            ) : null}
            <button type="button" className="quiet-link tool-reset" onClick={handleReset}>
              {t.resetLabel}
            </button>
          </div>
          <ol className="tool-lines" aria-label={t.stageLyrics}>
            {timelineRef.current.slice(0, linesReady).map((seg, i) => (
              <li key={`${seg.start}-${i}`} data-lyric-line data-start={seg.start.toFixed(1)}>
                <span className="beat-date">{fmt(seg.start)}</span> {seg.line}
              </li>
            ))}
          </ol>
          {showOffer ? (
            <OfferCard
              moment="return"
              offer={offer}
              title={t.trialTitle}
              bullets={[t.offerBulletArchive, t.offerBulletPack, t.offerBulletAdFree]}
              workaround={t.trialWorkaround}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
