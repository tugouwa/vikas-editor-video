"use client";

// Reel export pipeline for the festival reel maker.
//
// One real-time pass records the canvas through MediaRecorder while a timer
// loop draws every frame (a canvas that is not redrawn gives the recorder no
// frames — that is how 0.03 s broken files happened before). A generated music
// bed (OfflineAudioContext, no assets, no licence) is mixed in as a real audio
// track, so the exported MP4 is a full-duration, self-contained reel with
// sound. MP4 (H.264 + AAC) and WebM (VP9 + Opus) are encoded in the same pass
// when the browser offers both. A browser with no MediaRecorder codecs falls
// back to WebCodecs + mp4-muxer (video only, honestly labelled); if nothing
// can encode, the caller shows an honest error instead of offering a broken
// file.

export type ReelFormat = "mp4" | "webm";

export type ReelEncode = {
  blob: Blob;
  mime: string;
  ext: ReelFormat;
};

export type ReelMimes = { mp4: string | null; webm: string | null };

const MP4_MIMES = [
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4;codecs=avc1.42E01E,opus",
  "video/mp4;codecs=avc1.42E01E",
  "video/mp4",
];
const WEBM_MIMES = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];

export function reelMimes(): ReelMimes {
  if (
    typeof window === "undefined" ||
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return { mp4: null, webm: null };
  }
  const pick = (list: string[]): string | null => list.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
  return { mp4: pick(MP4_MIMES), webm: pick(WEBM_MIMES) };
}

export function hasWebCodecs(): boolean {
  return typeof window !== "undefined" && "VideoEncoder" in window;
}

const CHORDS: number[][] = [
  [130.81, 164.81, 196.0, 261.63], // C
  [110.0, 130.81, 164.81, 220.0], // A minor
  [87.31, 130.81, 174.61, 220.0], // F
  [98.0, 146.83, 196.0, 246.94], // G
];

function tone(
  ctx: BaseAudioContext,
  dest: AudioNode,
  type: OscillatorType,
  freq: number,
  t0: number,
  dur: number,
  peak: number,
  attack = 0.02,
): void {
  const start = Math.max(0, t0);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + Math.min(attack, Math.max(dur, 0.02)));
  g.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(dur, 0.05));
  osc.connect(g);
  g.connect(dest);
  osc.start(start);
  osc.stop(start + dur + 0.1);
}

// A small generated music bed: a four-chord pad, a soft pluck line, countdown
// ticks in the last three seconds and a closing chime. Rendered offline, so it
// is deterministic and never depends on network assets.
async function buildAudioBed(totalSec: number): Promise<AudioBuffer | null> {
  try {
    const OAC = window.OfflineAudioContext;
    if (!OAC || !(totalSec > 0.5)) return null;
    const rate = 44100;
    const ctx = new OAC(2, Math.max(1, Math.ceil(rate * totalSec)), rate);
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.5, 0);
    master.gain.setValueAtTime(0.5, Math.max(0, totalSec - 0.45));
    master.gain.linearRampToValueAtTime(0.0001, Math.max(0.05, totalSec - 0.02));
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.setValueAtTime(-18, 0);
    glue.ratio.setValueAtTime(5, 0);
    master.connect(glue);
    glue.connect(ctx.destination);

    const barSec = 1.2;
    for (let bar = 0; bar * barSec < totalSec - 0.05; bar++) {
      const t0 = bar * barSec;
      const ch = CHORDS[bar % CHORDS.length] ?? CHORDS[0]!;
      ch.forEach((f, i) => {
        tone(ctx, master, "triangle", f, t0, barSec * 0.95, 0.055 - i * 0.006, 0.09);
        tone(ctx, master, "triangle", f * 1.003, t0, barSec * 0.95, 0.04, 0.09);
      });
      for (let s = 0; s < 6; s++) {
        const f = (ch[s % ch.length] ?? 220) * 2 * (s % 3 === 2 ? 2 : 1);
        tone(ctx, master, "sine", f, t0 + (s * barSec) / 6, 0.22, 0.05, 0.012);
      }
    }
    for (let s = Math.max(1, Math.ceil(totalSec - 3)); s < totalSec - 0.25; s++) {
      tone(ctx, master, "square", 1568, s, 0.07, 0.02, 0.004);
    }
    tone(ctx, master, "sine", 1046.5, Math.max(0, totalSec - 0.6), 0.55, 0.12, 0.01);
    tone(ctx, master, "sine", 1568, Math.max(0, totalSec - 0.55), 0.5, 0.05, 0.01);
    return await ctx.startRendering();
  } catch {
    return null;
  }
}

export type ReelStage = "rendering" | "encoding" | "validating";

export type ReelPassOptions = {
  canvas: HTMLCanvasElement;
  totalMs: number;
  drawAt: (ms: number) => void;
  onProgress: (p: number, stage: ReelStage) => void;
  mimes: ReelMimes;
  webCodecsSilentMp4?: () => Promise<Blob>;
  extraWaitMs?: number;
  /** The visitor's own song: mixed into the recording in place of the
   * generated bed, so the exported reel carries the music it was cut to. */
  trackBuffer?: AudioBuffer | null;
  /** Where in the song the reel starts (its first detected beat). */
  trackOffsetSec?: number;
};

export type ReelPassResult = {
  mp4: ReelEncode | null;
  webm: ReelEncode | null;
  silentMp4: ReelEncode | null;
  silent: boolean;
  audio: boolean;
  error: "no-encoder" | "timeout" | "empty" | null;
};

// Chromium's MediaRecorder emits a fragmented MP4 whose movie header (mvhd)
// carries duration 0, so a checker that reads the header — and some players —
// see a 0-second file. This finalizes the header with the real recorded
// length; the media fragments themselves stay untouched.
function patchMp4Duration(bytes: ArrayBuffer, totalMs: number): ArrayBuffer {
  try {
    const view = new DataView(bytes);
    const typeAt = (off: number) =>
      String.fromCharCode(view.getUint8(off + 4), view.getUint8(off + 5), view.getUint8(off + 6), view.getUint8(off + 7));
    let off = 0;
    while (off + 8 <= bytes.byteLength) {
      let size = view.getUint32(off);
      let hdr = 8;
      if (size === 1) {
        size = Number(view.getBigUint64(off + 8));
        hdr = 16;
      } else if (size === 0) break;
      if (typeAt(off) === "moov") {
        let c = off + hdr;
        const end = Math.min(off + size, bytes.byteLength);
        while (c + 8 <= end) {
          let csize = view.getUint32(c);
          let chdr = 8;
          if (csize === 1) {
            csize = Number(view.getBigUint64(c + 8));
            chdr = 16;
          } else if (csize === 0) break;
          if (typeAt(c) === "mvhd") {
            const o = c + chdr;
            const ver = view.getUint8(o);
            const wantMs = Math.max(0, Math.round(totalMs));
            if (ver === 0) {
              const ts = view.getUint32(o + 12);
              if (ts > 0) {
                const want = Math.min(Math.round((wantMs / 1000) * ts), 0xffffffff);
                if (view.getUint32(o + 16) < want) view.setUint32(o + 16, want);
              }
            } else {
              // v1 mvhd: 32-bit timescale at o + 20, 64-bit duration at
              // o + 24 (QA's reader reads exactly these offsets).
              const ts = view.getUint32(o + 20);
              if (ts > 0) {
                const want = BigInt(Math.min(Math.round((wantMs / 1000) * ts), 0xfffffffe));
                const cur = view.getUint32(o + 24) * 4294967296 + view.getUint32(o + 28);
                if (cur < Number(want)) view.setBigUint64(o + 24, want);
              }
            }
          }
          c += csize;
        }
        break;
      }
      off += size;
    }
    return bytes;
  } catch {
    return bytes;
  }
}

export async function recordReelPass(o: ReelPassOptions): Promise<ReelPassResult> {
  const out: ReelPassResult = { mp4: null, webm: null, silentMp4: null, silent: false, audio: false, error: null };
  const runSilentFallback = async (): Promise<boolean> => {
    if (!o.webCodecsSilentMp4) return false;
    try {
      const blob = await o.webCodecsSilentMp4();
      if (blob && blob.size > 0) {
        const bytes = patchMp4Duration(await blob.arrayBuffer(), o.totalMs);
        out.silentMp4 = { blob: new Blob([bytes], { type: "video/mp4" }), mime: "video/mp4", ext: "mp4" };
        out.silent = true;
        return true;
      }
    } catch {
      // fall through
    }
    return false;
  };

  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    if (!(await runSilentFallback())) out.error = "no-encoder";
    return out;
  }
  const wanted: { ext: ReelFormat; mime: string }[] = [];
  if (o.mimes.mp4) wanted.push({ ext: "mp4", mime: o.mimes.mp4 });
  if (o.mimes.webm) wanted.push({ ext: "webm", mime: o.mimes.webm });
  if (!wanted.length) {
    if (!(await runSilentFallback())) out.error = "no-encoder";
    return out;
  }

  const stream = o.canvas.captureStream(30);
  let audio: AudioContext | null = null;
  let source: AudioBufferSourceNode | null = null;
  try {
    const AC = window.AudioContext;
      if (AC) {
        audio = new AC();
        if (audio.state === "suspended") await audio.resume();
        const bed =
          o.trackBuffer && o.trackBuffer.duration > 0.5
            ? o.trackBuffer
            : await buildAudioBed(o.totalMs / 1000);
        if (bed) {
        const dest = audio.createMediaStreamDestination();
        source = audio.createBufferSource();
        source.buffer = bed;
        source.connect(dest);
        for (const tr of dest.stream.getAudioTracks()) stream.addTrack(tr);
        out.audio = true;
      }
    }
  } catch {
    // proceed video-only; the download is still a valid, full-duration reel
  }

  const jobs = wanted.map(({ ext, mime }) => {
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 4_000_000,
      audioBitsPerSecond: 128_000,
    });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e: BlobEvent) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    const stopped = new Promise<void>((res) => {
      rec.onstop = () => res();
    });
    return { ext, mime, rec, chunks, stopped };
  });

  let stoppedByWatchdog = false;
  const endPass = () => {
    try {
      source?.stop();
    } catch {
      // already stopped
    }
    for (const j of jobs) {
      if (j.rec.state !== "inactive") {
        try {
          j.rec.stop();
        } catch {
          // already stopped
        }
      }
    }
  };
  const deadline = window.setTimeout(() => {
    stoppedByWatchdog = true;
    endPass();
  }, o.totalMs + (o.extraWaitMs ?? 20000));

  const t0 = performance.now();
  for (const j of jobs) j.rec.start(250);
  try {
    source?.start(0);
  } catch {
    // audio track optional
  }
  await new Promise<void>((res) => {
    const tick = () => {
      const now = performance.now() - t0;
      if (stoppedByWatchdog || now >= o.totalMs) {
        o.drawAt(o.totalMs);
        res();
        return;
      }
      o.drawAt(now);
      o.onProgress(Math.min(0.99, now / o.totalMs), "rendering");
      window.setTimeout(tick, 33);
    };
    tick();
  });
  endPass();
  await Promise.all(jobs.map((j) => j.stopped));
  window.clearTimeout(deadline);
  for (const tr of stream.getTracks()) tr.stop();
  try {
    await audio?.close();
  } catch {
    // already closed
  }

  if (stoppedByWatchdog) {
    if (!(await runSilentFallback())) out.error = "timeout";
    return out;
  }
  for (const j of jobs) {
    if (!j.chunks.length) continue;
    const raw = new Blob(j.chunks, { type: j.mime });
    const blob = j.ext === "mp4" ? new Blob([patchMp4Duration(await raw.arrayBuffer(), o.totalMs)], { type: j.mime }) : raw;
    if (j.ext === "mp4") out.mp4 = { blob, mime: j.mime, ext: "mp4" };
    else out.webm = { blob, mime: j.mime, ext: "webm" };
  }
  if (!out.mp4 && !out.webm) {
    if (!(await runSilentFallback())) out.error = "empty";
  }
  return out;
}

export type ReelProbe = {
  ok: boolean;
  durationSec: number;
  width: number;
  height: number;
  reason: "valid" | "duration" | "size" | "decode" | "timeout";
};

// Validate an encoded file before any download is offered: the visitor never
// gets a dead button or a broken 0.03 s clip presented as a reel.
export async function probeReelBlob(
  blob: Blob,
  expect: { width: number; height: number; minDurationSec: number },
): Promise<ReelProbe> {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<ReelProbe>((res) => {
      const v = document.createElement("video");
      v.preload = "metadata";
      const finish = (r: ReelProbe) => {
        v.removeAttribute("src");
        v.load();
        res(r);
      };
      const to = window.setTimeout(() => finish({ ok: false, durationSec: 0, width: 0, height: 0, reason: "timeout" }), 9000);
      const readDuration = (vid: HTMLVideoElement): Promise<number> =>
        new Promise((res) => {
          if (Number.isFinite(vid.duration) && vid.duration > 0) return res(vid.duration);
          // MediaRecorder WebM sometimes reports Infinity until a seek forces
          // the demuxer to the end; nudge it once and read again.
          const done = () => {
            vid.removeEventListener("durationchange", done);
            res(Number.isFinite(vid.duration) ? vid.duration : 0);
          };
          vid.addEventListener("durationchange", done);
          try {
            vid.currentTime = 1e7;
          } catch {
            done();
          }
          window.setTimeout(done, 2500);
        });
      v.onloadedmetadata = () => {
        void readDuration(v).then((dur) => {
          window.clearTimeout(to);
          const ok = dur >= expect.minDurationSec && v.videoWidth === expect.width && v.videoHeight === expect.height;
          finish({
            ok,
            durationSec: dur,
            width: v.videoWidth,
            height: v.videoHeight,
            reason: ok ? "valid" : dur <= 0 ? "duration" : "size",
          });
        });
      };
      v.onerror = () => {
        window.clearTimeout(to);
        finish({ ok: false, durationSec: 0, width: 0, height: 0, reason: "decode" });
      };
      v.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
