// Capability contract and runner for the site's tool, the lyric video maker.
// The component in components/native/LyricVideoMaker.tsx renders the surface
// (data-capability / data-operation on its root) and routes its export
// through the runner here, so validation and the result shape live in one
// place while the drawing and recording stay in the component's host hook.
import type { CapabilityContract, CapabilityRunner } from "./capability-runtime";

export const lyricVideoMakerCapability: CapabilityContract = {
  id: "lyric-video-maker",
  title: "Lyric Video Maker",
  summary:
    "Turns pasted lyric lines into an animated 9:16 lyric video timed to the visitor's own song or a built-in beat, rendered and recorded in the browser and downloaded as MP4 or WebM.",
  operation: "render-lyric-video",
  params: { aspect: "9:16", freeTrialSeconds: 60, proSeconds: 180 },
  execution: "client",
  privacy: "in-browser",
  privacyNote:
    "Lyrics and audio never leave the browser: the video is drawn on a canvas and recorded on the visitor's own device.",
  inputs: [
    { id: "lyrics", kind: "text", label: "Your lyrics", required: true, multiline: true, placeholder: "Paste your lyrics — one line per screen" },
    { id: "audio", kind: "file", label: "Your audio (MP3, M4A or WAV)", accept: ["audio/mpeg", "audio/mp4", "audio/wav"], required: false },
    {
      id: "beat",
      kind: "select",
      label: "Or use a built-in beat",
      options: [
        { value: "lofi-chai", label: "Lofi Chai — 90 BPM" },
        { value: "dhol-drop", label: "Dhol Drop — 128 BPM" },
        { value: "night-drive", label: "Night Drive — 100 BPM" },
      ],
      defaultValue: "lofi-chai",
    },
    {
      id: "style",
      kind: "select",
      label: "Text style",
      options: [
        { value: "bold-pop", label: "Bold Pop" },
        { value: "karaoke-fill", label: "Karaoke Fill" },
        { value: "clean-lines", label: "Clean Lines" },
      ],
      defaultValue: "bold-pop",
    },
  ],
  outputs: [{ kind: "file", label: "9:16 lyric video", downloadName: "lyric-video", mimeType: "video/mp4" }],
  states: {
    idle: "Paste lyrics, add audio or pick a beat, then make the video.",
    working: "Timing the lines and recording the canvas…",
    success: "Your lyric video is ready.",
    error: "The video could not be exported.",
    empty: "No lyric lines to show yet.",
  },
  validation: [
    { id: "lyrics-required", rule: "lyrics contains at least one non-empty line", message: "Paste your lyrics first" },
  ],
  limits: { maxItems: 200, notes: "The free trial exports one video up to 60 seconds; Pro exports up to 3 minutes per video." },
  telemetry: ["capability_run", "first_paid_use"],
};

export const capabilityContracts: CapabilityContract[] = [lyricVideoMakerCapability];

export const capabilityRunners: Record<string, CapabilityRunner> = {
  "lyric-video-maker": async (values, context) => {
    const lyrics = typeof values.lyrics === "string" ? values.lyrics : "";
    if (!lyrics.split(/\r?\n/).some((line) => line.trim())) {
      return { status: "error", message: "Paste your lyrics first" };
    }
    const file = await context.host?.record();
    if (!file) {
      return { status: "error", message: "The recording came back empty — try exporting again." };
    }
    return {
      status: "success",
      file,
      message: "Your lyric video is ready.",
    };
  },
};

export function capabilityById(id?: string): CapabilityContract | undefined {
  return id ? capabilityContracts.find((contract) => contract.id === id) : undefined;
}
