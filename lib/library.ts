// Builds the grabber's verified entries. The CapCut and VN lists come from
// lib/datasets/verified-entries.json: every entry there was verified by
// opening its official page (CapCut template-detail deep link; VN template
// share page) on 2026-12-02. Each usage figure is the exact figure the
// entry's own official page displays, kept in the page's rounded form
// (e.g. "606.55K uses") — a figure the page does not display is not
// printed. Entries without a working official
// link are not listed at all (a checked date with no link is not a
// verification). Prompts and bios are this site's own copy text.
import verified from "@/lib/datasets/verified-entries.json";
import promptLibrary from "@/lib/datasets/prompt-library.json";
import biosCopy from "@/content/instagram-bios.json";

type VerifiedRecord = {
  trendRank?: number;
  id: string;
  type: "capcut" | "vn";
  trend: string;
  name: string;
  href: string;
  blurb: string;
  bestFor: string;
  author?: string;
  usesLabel?: string;
  checkedAt?: string;
};

type DatasetRecord = { name: string; fields: Record<string, string>; sourceUrl?: string };
type Dataset = { collection: string; observedAt: string; recordCount: number; records: DatasetRecord[] };

export type GrabEntry = {
  id: string;
  type: "capcut" | "vn" | "prompt" | "bio";
  name: string;
  blurb: string;
  stats: string[];
  checkedAt: string; // YYYY-MM-DD
  trend?: string;
  trendRank?: number;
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

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const verifiedData = verified as { observedAt: string; entries: VerifiedRecord[] };

function verifiedEntries(type: VerifiedRecord["type"]): VerifiedRecord[] {
  return verifiedData.entries
    .filter((e) => e.type === type)
    .sort((a, b) => (a.trendRank ?? 99) - (b.trendRank ?? 99));
}

export function capcutEntries(): GrabEntry[] {
  return verifiedEntries("capcut").map((rec, i) => ({
    id: rec.id,
    type: "capcut" as const,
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
    action: { kind: "capcut-link" as const, href: rec.href },
    featured: i === 0,
  }));
}

export function vnEntries(): GrabEntry[] {
  return verifiedEntries("vn").map((rec, i) => ({
    id: rec.id,
    type: "vn" as const,
    name: rec.name,
    blurb: rec.blurb,
    stats: [
      "Official VN template page",
      rec.bestFor ? `Best for: ${rec.bestFor}` : "",
    ].filter(Boolean),
    checkedAt: rec.checkedAt ?? LIB_LAST_CHECKED,
    trend: rec.trend,
    trendRank: i + 1,
    action: { kind: "vn-qr" as const, href: rec.href },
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
  const promptData = promptLibrary as unknown as Dataset;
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
      checkedAt: LIB_LAST_CHECKED,
      trend: f["style"] ?? f["type"] ?? "AI photo prompts",
      // prompts are one stable library: keep insertion order after the dated lists
      trendRank: 100 + i,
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
        checkedAt: LIB_LAST_CHECKED,
        trend: group.group,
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

export type GrabListType = GrabEntry["type"] | "all";

// The week's picks across all four lists — the finder's default view on
// the home page. It keeps the week's core take-away (copy a prompt or
// bio, open an official CapCut link, scan a VN QR) on one free screen,
// so no visitor has to switch lists to reach any one action.
export function weekPicks(): GrabEntry[] {
  // One working take-away of each kind leads (open a CapCut link, scan a VN
  // code, copy a prompt, copy a bio), then a second CapCut and VN entry:
  // six rows keep the finder's result inside the home page's length budget
  // while all three free actions sit at the top of the result.
  const caps = capcutEntries();
  const vns = vnEntries();
  const prompts = promptEntries();
  const bios = bioEntries();
  return [caps[0], vns[0], prompts[0], bios[0], caps[1], vns[1]].filter(
    (e): e is GrabEntry => Boolean(e),
  );
}

export function entriesForList(type: GrabListType): GrabEntry[] {
  return type === "all" ? weekPicks() : entriesForType(type);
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
      observedAt: `${e.checkedAt}T08:00:00Z`,
    })),
  };
}
