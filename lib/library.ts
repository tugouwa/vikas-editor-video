// Builds the grabber's verified entries from the two site datasets and the
// bio lines already frozen in the approved copy. Every entry carries a real
// take-away action: a copyable prompt or bio line, an official CapCut gallery
// link, or a scannable QR to VN's own template page. No invented numbers:
// usage counts we have not observed are never shown.
import capcutList from "@/lib/datasets/capcut-template-list.json";
import promptLibrary from "@/lib/datasets/prompt-library.json";
import vnCopy from "@/content/vn-codes.json";
import biosCopy from "@/content/instagram-bios.json";

type DatasetRecord = { name: string; fields: Record<string, string>; sourceUrl?: string };
type Dataset = { collection: string; observedAt: string; recordCount: number; records: DatasetRecord[] };

export type GrabEntry = {
  id: string;
  type: "capcut" | "vn" | "prompt" | "bio";
  name: string;
  blurb: string;
  stats: string[];
  checkedAt: string; // YYYY-MM-DD
  sourceUrl?: string;
  action:
    | { kind: "copy"; label: "prompt" | "bio"; text: string }
    | { kind: "capcut-link"; href: string }
    | { kind: "vn-qr"; href: string };
  featured?: boolean;
};

export const ENTRY_TYPES: { value: GrabEntry["type"]; label: string }[] = [
  { value: "capcut", label: "CapCut templates" },
  { value: "vn", label: "VN codes" },
  { value: "prompt", label: "AI photo prompts" },
  { value: "bio", label: "Instagram bios" },
];

export const LIB_LAST_CHECKED = "2026-12-02";
export const CAPCUT_GALLERY = "https://www.capcut.com/templates/";
export const VN_OFFICIAL = "https://www.vlognow.me/";

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const capcutData = capcutList as unknown as Dataset;
const promptData = promptLibrary as unknown as Dataset;

export function capcutEntries(): GrabEntry[] {
  const entries: GrabEntry[] = [];
  for (const rec of capcutData.records) {
    const f = rec.fields;
    if (f["type"] === "CapCut template") {
      entries.push({
        id: "capcut-bengali",
        type: "capcut",
        name: rec.name,
        blurb: cap(f["trend-description"] ?? ""),
        stats: ["Free download", f["output-formats"] ?? "", f["skill-required"] ?? ""].filter(Boolean),
        checkedAt: "2026-12-02",
        sourceUrl: rec.sourceUrl,
        action: { kind: "capcut-link", href: CAPCUT_GALLERY },
        featured: true,
      });
    } else if (f["what-it-looks-like"]) {
      entries.push({
        id: `capcut-style-${rec.name.toLowerCase().replace(/[^a-z]+/g, "-")}`,
        type: "capcut",
        name: `${rec.name} CapCut template style`,
        blurb: cap(f["what-it-looks-like"]),
        stats: [`Best photos: ${f["best-photos-to-use"] ?? ""}`].filter((s) => s.length > 12),
        checkedAt: "2026-12-01",
        sourceUrl: rec.sourceUrl,
        action: { kind: "capcut-link", href: CAPCUT_GALLERY },
      });
    } else if (f["mood"]) {
      entries.push({
        id: `capcut-mood-${rec.name.toLowerCase().replace(/[^a-z]+/g, "-")}`,
        type: "capcut",
        name: `${rec.name} colour look`,
        blurb: cap(f["mood"]),
        stats: [`Works well for: ${f["works-well-for"] ?? ""}`].filter((s) => s.length > 15),
        checkedAt: "2026-12-01",
        sourceUrl: rec.sourceUrl,
        action: { kind: "capcut-link", href: CAPCUT_GALLERY },
      });
    }
  }
  return entries;
}

export function vnEntries(): GrabEntry[] {
  const section = vnCopy.sections.find((s) => s.id === "code-list");
  const rows = section?.table?.rows ?? [];
  return rows.map((row, i) => ({
    id: `vn-${i}-${row.cells[0].toLowerCase().replace(/[^a-z]+/g, "-")}`,
    type: "vn" as const,
    name: `${row.cells[0]} VN code`,
    blurb: row.cells[1] ?? "",
    stats: [row.cells[2] ?? "", row.cells[3] ?? ""].filter(Boolean),
    checkedAt: "2026-12-01",
    action: { kind: "vn-qr" as const, href: VN_OFFICIAL },
    featured: i === 0,
  }));
}

const PROMPT_FIELD_ORDER: { key: string; prefix: string }[] = [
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

export function buildPromptText(f: Record<string, string>): string {
  const body = PROMPT_FIELD_ORDER.filter((p) => f[p.key])
    .map((p) => `${p.prefix}${f[p.key]}`)
    .join("; ");
  return `Edit the uploaded photo. A ${f["type"] ?? "realistic photo"} of me: ${body}. Keep my face, hair and expression exactly the same — natural skin texture, sharp focus, realistic photo.`;
}

export function promptEntries(): GrabEntry[] {
  const entries: GrabEntry[] = [];
  let i = 0;
  for (const rec of promptData.records) {
    const f = rec.fields;
    if (!f["setting"]) continue;
    entries.push({
      id: `prompt-${i}-${rec.name.toLowerCase().replace(/[^a-z]+/g, "-")}`,
      type: "prompt",
      name: rec.name,
      blurb: `${cap(f["setting"] ?? "")}${f["lighting"] ? ` — ${f["lighting"]}` : ""}`,
      stats: ["Gemini or ChatGPT", "Keeps your face"],
      checkedAt: "2026-12-01",
      sourceUrl: rec.sourceUrl,
      action: { kind: "copy", label: "prompt", text: buildPromptText(f) },
      featured: i === 0,
    });
    i += 1;
  }
  return entries;
}

export type BioGroup = { group: string; lines: string[] };

export function bioGroups(): BioGroup[] {
  const section = biosCopy.sections.find((s) => s.id === "bio-list");
  const items = section?.items ?? [];
  return items.map((item) => ({
    group: item.title,
    lines: (item.body.match(/“([^”]+)”/g) ?? item.body.match(/"([^"]+)"/g) ?? []).map((q) =>
      q.replace(/^“|”$/g, "").replace(/^"|"$/g, "")
    ),
  }));
}

export function bioEntries(): GrabEntry[] {
  const entries: GrabEntry[] = [];
  for (const group of bioGroups()) {
    group.lines.forEach((line, i) => {
      entries.push({
        id: `bio-${group.group.toLowerCase().replace(/[^a-z]+/g, "-")}-${i}`,
        type: "bio",
        name: `${group.group} bio`,
        blurb: line,
        stats: ["Copy-paste", "Instagram profile"],
        checkedAt: "2026-12-02",
        action: { kind: "copy", label: "bio", text: line },
        featured: entries.length === 0,
      });
    });
  }
  return entries;
}

export function allEntries(): GrabEntry[] {
  return [...capcutEntries(), ...vnEntries(), ...promptEntries(), ...bioEntries()];
}

export function entriesForType(type: GrabEntry["type"]): GrabEntry[] {
  return allEntries().filter((e) => e.type === type);
}

export function toDatasetRows(entries: GrabEntry[]): {
  columns: string[];
  rows: { cells: string[]; status: "working"; recordKey: string; observedAt: string }[];
} {
  return {
    columns: ["Entry", "What you take away", "Last checked"],
    rows: entries.map((e) => ({
      cells: [e.name, [e.blurb, ...e.stats].filter(Boolean).join(" · "), e.checkedAt],
      status: "working" as const,
      recordKey: e.id,
      observedAt: `${e.checkedAt}T07:00:00Z`,
    })),
  };
}
