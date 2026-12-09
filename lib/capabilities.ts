// Generated bindings from this project's capability contracts, with the
// lyric-video-maker runner implemented for real: it validates the visitor's
// input, drives the in-browser recording through the host hook the tool lends
// it, and shapes the CapabilityResult the tool surface reports.
import type { CapabilityContract, CapabilityRunner } from "./capability-runtime";
import { formatBytes } from "./capability-runtime";

export const capabilityContracts: CapabilityContract[] = [];

const MAX_LYRICS_BYTES = 64 * 1024;
const MAX_AUDIO_BYTES = 40 * 1024 * 1024;
const MAX_LINES = 60;

const AUDIO_EXTENSIONS = /\.(mp3|m4a|wav|ogg|oga|flac|aac|webm)$/i;

const lyricVideoRunner: CapabilityRunner = async (values, context) => {
  const lyrics = typeof values.lyrics === "string" ? values.lyrics : "";

  if (!lyrics.trim()) {
    return {
      status: "error",
      message: "Paste your lyrics first — one line per screen.",
    };
  }
  if (new TextEncoder().encode(lyrics).length > MAX_LYRICS_BYTES) {
    return {
      status: "error",
      message: "That lyrics text is too large. Keep it under 64 KB.",
    };
  }

  const lineCount = lyrics.split(/\r\n|\r|\n/).filter((l) => l.trim()).length;
  if (lineCount > MAX_LINES) {
    return {
      status: "error",
      message: `That is ${lineCount} lyric lines. Keep it to ${MAX_LINES} lines per video.`,
    };
  }

  const audio = values.audio;
  if (audio instanceof File) {
    if (audio.size > MAX_AUDIO_BYTES) {
      return {
        status: "error",
        message: `That audio file is ${formatBytes(audio.size)}. Keep it under 40 MB.`,
      };
    }
    if (!AUDIO_EXTENSIONS.test(audio.name) && audio.type && !audio.type.startsWith("audio/")) {
      return {
        status: "error",
        message: "That file is not an audio track. Use an MP3, M4A, WAV or OGG file.",
      };
    }
  } else if (audio != null) {
    return {
      status: "error",
      message: "Choose an audio file, or leave the track empty to use the built-in beat.",
    };
  }

  const record = context.host?.record;
  if (!record) {
    return {
      status: "error",
      message: "The recorder is not available in this browser. Try Chrome or Edge.",
    };
  }

  const file = await record();
  if (!file) {
    return {
      status: "error",
      message: "The render did not finish. Try a shorter track, or reload the page and go again.",
    };
  }

  return {
    status: "success",
    message: "Lyric video rendered.",
    diagnostics: [
      { label: "Captions", value: String(lineCount) },
      { label: "File size", value: formatBytes(file.bytes) },
    ],
    file,
  };
};

export const capabilityRunners: Record<string, CapabilityRunner> = {
  "lyric-video-maker": lyricVideoRunner,
};

export function capabilityById(id?: string): CapabilityContract | undefined {
  return id ? capabilityContracts.find((contract) => contract.id === id) : undefined;
}
