// Guard for the standing owner rule on this site: every usage number printed
// anywhere equals the number the page it cites actually displays, or it is
// dropped. CapCut template pages display a rounded label ("606.55K uses"),
// never a comma-grouped integer, so any usage cell in the approved copy must
// be byte-equal to the dataset's usesLabel for the same record — both are read
// from the same official page on the same check date. This keeps the directory
// table (content/*.json) and the grabber/API (lib/datasets/verified-entries.json)
// from drifting apart; the drift shipped twice and blocked QA both times
// (run_9b7b0d60-22c, run_ff81be20-f2f).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dataset = JSON.parse(readFileSync("lib/datasets/verified-entries.json", "utf8"));
const byId = new Map(dataset.entries.map((e) => [e.id, e]));

const failures = [];

for (const name of readdirSync("content").filter((n) => n.endsWith(".json"))) {
  const page = JSON.parse(readFileSync(join("content", name), "utf8"));
  const sections = Array.isArray(page.sections) ? page.sections : [];
  for (const section of sections) {
    const table = section.table;
    if (!table || !Array.isArray(table.columns)) continue;
    const usesIdx = table.columns.findIndex((c) => /uses/i.test(String(c)));
    if (usesIdx === -1) continue;
    for (const row of table.rows ?? []) {
      const cell = String(row.cells?.[usesIdx] ?? "").trim();
      const where = `${name} #${section.id} row ${row.recordKey ?? "(no recordKey)"}`;
      if (!cell || cell === "—") continue; // dropping the number is allowed
      const entry = row.recordKey ? byId.get(row.recordKey) : undefined;
      if (!entry || !entry.usesLabel) {
        failures.push(`${where}: usage cell "${cell}" has no verified dataset record — a number may be printed only for a verified entry, never invented`);
        continue;
      }
      if (cell !== entry.usesLabel) {
        failures.push(`${where}: usage cell "${cell}" must be byte-equal to the official page's displayed label "${entry.usesLabel}" (${entry.href})`);
      }
    }
  }
}

// Prose guard: a raw integer glued to "uses" is never the form the official
// pages display ("606.55K uses"), so it can never stand as a usage count.
const scanned = [
  ...readdirSync("content").filter((n) => n.endsWith(".json")).map((n) => join("content", n)),
  "lib/datasets/verified-entries.json",
];
for (const path of scanned) {
  const raw = readFileSync(path, "utf8");
  const hitWithUses = raw.match(/(?:\d{1,3}(?:,\d{3})+|\d{5,})\s*uses\b/i);
  if (hitWithUses) {
    failures.push(`${path}: prints a raw usage integer ("${hitWithUses[0]}") — use the official page's displayed form or drop the number`);
  }
}

if (failures.length) {
  console.error("check-usage-values failed:\n" + failures.map((f) => ` - ${f}`).join("\n"));
  process.exit(1);
}
console.log("check-usage-values: ok — every printed usage number is byte-equal to its verified dataset label");
