// Server-side mirror of lib/library.ts (that file is the source of truth
// for the same datasets). The grabber's primary action queries the server,
// and this module is what it reads: the same verified-entries /
// prompt-library / bio copy the library pages publish, mapped to the same
// entry shape the client renders. Keep the two in step: a mapping changed
// here but not in lib/library.ts (or the other way) splits the tool from
// the pages.
import verified from "../lib/datasets/verified-entries.json";
import promptLibrary from "../lib/datasets/prompt-library.json";
import biosCopy from "../content/instagram-bios.json";

export const LIB_LAST_CHECKED = "2026-12-02";

// Mirrors lib/library.ts ENTRY_TYPES — the finder's list picker (the Worker
// renders the same options as the built page). Keep the two in step.
export const ENTRY_TYPES = [
  { value: "capcut", label: "CapCut templates" },
  { value: "vn", label: "VN codes" },
  { value: "prompt", label: "AI photo prompts" },
  { value: "bio", label: "Instagram bios" },
];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function verifiedEntries(type) {
  return verified.entries
    .filter((e) => e.type === type)
    .sort((a, b) => (a.trendRank ?? 99) - (b.trendRank ?? 99));
}

function capcutEntries() {
  return verifiedEntries("capcut").map((rec, i) => ({
    id: rec.id,
    type: "capcut",
    name: rec.name,
    blurb: rec.blurb,
    stats: [
      rec.usesLabel ? `${rec.usesLabel} uses` : "",
      rec.author ? `by ${rec.author}` : "",
      rec.bestFor ? `Best for: ${rec.bestFor}` : "",
    ].filter(Boolean),
    checkedAt: rec.checkedAt ?? LIB_LAST_CHECKED,
    trend: rec.trend,
    trendRank: i + 1,
    action: { kind: "capcut-link", href: rec.href },
    featured: i === 0,
  }));
}

function vnEntries() {
  return verifiedEntries("vn").map((rec, i) => ({
    id: rec.id,
    type: "vn",
    name: rec.name,
    blurb: rec.blurb,
    stats: ["Official VN template page", rec.bestFor ? `Best for: ${rec.bestFor}` : ""].filter(Boolean),
    checkedAt: rec.checkedAt ?? LIB_LAST_CHECKED,
    trend: rec.trend,
    trendRank: i + 1,
    action: { kind: "vn-qr", href: rec.href },
    featured: i === 0,
  }));
}

const PROMPT_FIELD_ORDER = [
  { key: "setting", prefix: "" },
  { key: "clothing", prefix: "wearing " },
  { key: "outfit", prefix: "wearing " },
  { key: "action", prefix: "" },
  { key: "surroundings", prefix: "" },
  { key: "weather-detail", prefix: "" },
  { key: "background", prefix: "background: " },
  { key: "lighting", prefix: "lighting: " },
  { key: "expression", prefix: "expression: " },
  { key: "mood", prefix: "mood: " },
  { key: "style", prefix: "" },
];

function buildPromptText(f) {
  const body = PROMPT_FIELD_ORDER.filter((p) => f[p.key])
    .map((p) => `${p.prefix}${f[p.key]}`)
    .join("; ");
  return `Edit the uploaded photo. A ${f["type"] ?? "realistic photo"} of me: ${body}. Keep my face, hair and expression exactly the same — natural skin texture, sharp focus, realistic photo.`;
}

function promptEntries() {
  const entries = [];
  let i = 0;
  for (const rec of promptLibrary.records) {
    const f = rec.fields;
    if (!f["setting"]) continue;
    entries.push({
      id: `prompt-${i}-${rec.name.toLowerCase().replace(/[^a-z]+/g, "-")}`,
      type: "prompt",
      name: rec.name,
      blurb: `${cap(f["setting"] ?? "")}${f["lighting"] ? ` — ${f["lighting"]}` : ""}`,
      stats: ["Gemini or ChatGPT", "Keeps your face"],
      checkedAt: LIB_LAST_CHECKED,
      trend: f["style"] ?? f["type"] ?? "AI photo prompts",
      trendRank: 100 + i,
      action: { kind: "copy", label: "prompt", text: buildPromptText(f) },
      featured: i === 0,
    });
    i += 1;
  }
  return entries;
}

function bioGroups() {
  const section = biosCopy.sections.find((s) => s.id === "bio-list");
  const items = section?.items ?? [];
  return items.map((item) => ({
    group: item.title,
    lines: (item.body.match(/“([^”]+)”/g) ?? item.body.match(/"([^"]+)"/g) ?? []).map((q) =>
      q.replace(/^“|”$/g, "").replace(/^"|"$/g, "")
    ),
  }));
}

function bioEntries() {
  const entries = [];
  for (const group of bioGroups()) {
    group.lines.forEach((line, i) => {
      entries.push({
        id: `bio-${group.group.toLowerCase().replace(/[^a-z]+/g, "-")}-${i}`,
        type: "bio",
        name: `${group.group} bio`,
        blurb: line,
        stats: ["Copy-paste", "Instagram profile"],
        checkedAt: LIB_LAST_CHECKED,
        trend: group.group,
        action: { kind: "copy", label: "bio", text: line },
        featured: entries.length === 0,
      });
    });
  }
  return entries;
}

export function libraryEntries(type) {
  if (type === "capcut") return capcutEntries();
  if (type === "vn") return vnEntries();
  if (type === "prompt") return promptEntries();
  if (type === "bio") return bioEntries();
  return [];
}

// Every verified entry across all four lists — what the finder's query
// state filters from (renderGrabber picks the chosen type itself).
export function allLibraryEntries() {
  return [...capcutEntries(), ...vnEntries(), ...promptEntries(), ...bioEntries()];
}
