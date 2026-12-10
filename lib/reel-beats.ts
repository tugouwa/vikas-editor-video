// Beat detection for the reel maker: decode the visitor's song in the
// browser, find its onsets and tempo, and turn them into the cut plan the
// render loop follows. Everything here runs on the visitor's device; the
// song is never uploaded.

export type BeatGrid = {
  bpm: number;
  /** Beat times in seconds, starting from the first strong onset. */
  beats: number[];
  /** Detected energy onsets (drum hits, note starts) in seconds. */
  onsets: number[];
  duration: number;
};

export type PlannedCut = {
  /** Cut time in ms from the render start. */
  atMs: number;
  photoIndex: number;
};

const REEL_MAX_SEC = 30;
const REEL_MIN_SEC = 4;

/** Decode any audio file the browser can read (mp3, wav, m4a, ogg) to an AudioBuffer. */
export async function decodeTrack(file: File): Promise<AudioBuffer> {
  const bytes = await file.arrayBuffer();
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const OfflineAC = window.OfflineAudioContext;
  if (!AC && !OfflineAC) throw new Error("audio-unsupported");
  // Decode offline: a suspended AudioContext cannot decode, and we do not
  // want to play anything here.
  const ctx = new OfflineAC(1, 44100, 44100);
  return await ctx.decodeAudioData(bytes);
}

/** Energy-flux onset detection with an adaptive threshold, then a tempo estimate. */
export function analyzeTrack(buffer: AudioBuffer): BeatGrid {
  const rate = buffer.sampleRate;
  const ch = buffer.numberOfChannels > 1 ? 2 : 1;
  const a = buffer.getChannelData(0);
  const b = ch > 1 ? buffer.getChannelData(1) : null;
  const hop = 1024;
  const n = Math.floor(buffer.length / hop);
  const energy = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    const off = i * hop;
    for (let j = 0; j < hop; j += 4) {
      const v = b ? (a[off + j]! + b[off + j]!) * 0.5 : a[off + j]!;
      sum += v * v;
    }
    energy[i] = Math.sqrt(sum / (hop / 4));
  }

  // Onsets: a rising energy edge above a running local mean.
  const onsets: number[] = [];
  const hopSec = hop / rate;
  const window = Math.max(8, Math.round(1.0 / hopSec));
  for (let i = 1; i < n - 1; i++) {
    const rise = energy[i]! - energy[i - 1]!;
    if (rise <= 0) continue;
    let mean = 0;
    const from = Math.max(0, i - window);
    for (let j = from; j < i; j++) mean += energy[j]!;
    mean /= Math.max(1, i - from);
    if (energy[i]! > mean * 1.5 + 0.015 && (onsets.length === 0 || onsets[onsets.length - 1]! + 0.16 < i * hopSec)) {
      onsets.push(i * hopSec);
    }
  }

  // Tempo: fold onset intervals into 70–180 BPM and take the most common lag.
  const hist = new Map<number, number>();
  for (let i = 1; i < onsets.length; i++) {
    let d = onsets[i]! - onsets[i - 1]!;
    if (d <= 0 || d > 2) continue;
    let bpm = 60 / d;
    while (bpm < 70) bpm *= 2;
    while (bpm > 180) bpm /= 2;
    const key = Math.round(bpm);
    hist.set(key, (hist.get(key) ?? 0) + 1);
  }
  let bpm = 120;
  let best = 0;
  for (const [k, c] of hist) {
    // a tempo bin and its ±1 neighbours count together
    const score = (hist.get(k) ?? 0) + (hist.get(k - 1) ?? 0) * 0.5 + (hist.get(k + 1) ?? 0) * 0.5;
    if (score > best) {
      best = score;
      bpm = k;
    }
  }

  // Beat grid: step out from the first strong onset at the detected tempo,
  // keeping the beats that actually land on an onset.
  const first = onsets[0] ?? 0;
  const step = 60 / bpm;
  const beats: number[] = [];
  for (let t = first; t < buffer.duration + step; t += step) {
    if (t < 0) continue;
    const lands = onsets.some((o) => Math.abs(o - t) < step * 0.35);
    if (lands || beats.length === 0) beats.push(Math.min(t, buffer.duration));
  }

  return { bpm: Math.round(bpm), beats, onsets, duration: buffer.duration };
}

/** The reel takes the song's strongest stretch: from its first beat up to REEL_MAX_SEC. */
export function reelLengthSec(grid: BeatGrid): number {
  const start = grid.beats[0] ?? 0;
  return Math.max(REEL_MIN_SEC, Math.min(REEL_MAX_SEC, grid.duration - start));
}

/**
 * The cut plan: one photo per cut, cuts on the beat. `cutEvery` beats per
 * photo comes from the preset (1 = hard cuts every beat, 2 = every other
 * beat, 4 = slow); the spacing is clamped so no photo flashes past unreadable.
 */
export function planCuts(grid: BeatGrid, photoCount: number, cutEvery: number, startSec: number, lengthSec: number): PlannedCut[] {
  const step = 60 / grid.bpm;
  const spacing = Math.min(1.8, Math.max(0.45, step * cutEvery));
  const cuts: PlannedCut[] = [];
  const start = Math.max(0, startSec - (grid.beats[0] ?? 0));
  let t = start;
  let i = 0;
  while (t < lengthSec - 0.15) {
    cuts.push({ atMs: Math.round(t * 1000), photoIndex: i % Math.max(1, photoCount) });
    t += spacing;
    i++;
  }
  if (!cuts.length) cuts.push({ atMs: 0, photoIndex: 0 });
  return cuts;
}
