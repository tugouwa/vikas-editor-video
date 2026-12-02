// Full-pack copy (Pro): every prompt of the library composed into one text
// block, served only through /api/pro/full-pack after the server checks the
// session and the active Pro subscription. The same field order the site's
// prompt cards use, so the pack matches what a visitor copies card by card.
import promptLibrary from "../lib/datasets/prompt-library.json";

const FIELD_ORDER = [
  "setting",
  "clothing",
  "action",
  "surroundings",
  "background",
  "weather-detail",
  "lighting",
  "expression",
  "mood",
  "style",
  "type",
];

function records() {
  return Array.isArray(promptLibrary) ? promptLibrary : (promptLibrary.records ?? []);
}

function promptRecordText(rec) {
  const parts = [];
  const fields = rec.fields ?? rec;
  for (const key of FIELD_ORDER) {
    const v = fields[key];
    if (typeof v === "string" && v.trim()) parts.push(v.trim());
  }
  const head = typeof rec.name === "string" ? rec.name.trim() : "";
  return head ? `${head} — ${parts.join(", ")}` : parts.join(", ");
}

export function fullPackText(type) {
  if (type !== "prompt") return "";
  return records().map(promptRecordText).join("\n\n");
}

export function promptPackCount() {
  return records().length;
}
