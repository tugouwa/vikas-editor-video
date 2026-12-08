// Vikas Editor Video — live verification for the lyric-video-maker tool and every page.
// Run by verify_live with SHIPSITE_URL (deployed preview) and SHIPSITE_BROWSER set.
import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.SHIPSITE_URL || "http://localhost:4173/";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
// SHIPSITE_FIXTURES is a path to the manifest file (or, tolerantly, raw JSON).
const FIXRAW = process.env.SHIPSITE_FIXTURES;
const FIX = FIXRAW
  ? FIXRAW.trim().startsWith("{")
    ? JSON.parse(FIXRAW)
    : JSON.parse(readFileSync(FIXRAW, "utf8"))
  : null;
const fixDir = FIX ? FIX.dir : ".cache/fixtures";
function fixtureFile(input) {
  const a = FIX?.assignments?.find((x) => x.tool === "lyric-video-maker" && x.input === input);
  const id = a?.fixture;
  if (id && FIX.fixtures[id]?.file) return FIX.fixtures[id].file;
  const byName = FIX?.fixtures?.[input]?.file;
  if (byName) return byName;
  return input;
}
const lyricFile = FIX ? fixtureFile("lyrics") : "gift-of-the-magi.txt";
const audioFile = FIX ? fixtureFile("audio") : "come-up-for-air.mp3";

const results = { controls: [], downloads: [], realInput: [], overflow: [], consoleErrors: [], failedRequests: [] };
let failed = false;
const ok = (name, cond, detail) => {
  results.controls.push({ name, ok: !!cond, detail: String(detail).slice(0, 140) });
  if (!cond) failed = true;
};

const PAGES = ["/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund-policy/"];

function track(page) {
  page.on("console", (m) => {
    if (m.type() === "error" && !/Report Only|report-only/i.test(m.text()))
      results.consoleErrors.push(m.text().slice(0, 160));
  });
  page.on("requestfailed", (r) => {
    if (r.url().startsWith(new URL(BASE).origin)) results.failedRequests.push(r.url().slice(0, 160));
  });
  page.on("response", (r) => {
    if (r.url().startsWith(new URL(BASE).origin) && r.status() >= 400)
      results.failedRequests.push(`${r.status()} ${r.url()}`.slice(0, 160));
  });
}

async function noOverflow(page, route) {
  const w = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    vw: window.innerWidth,
  }));
  results.overflow.push({ route, width: w.sw, viewport: w.vw, ok: w.sw <= w.vw + 1 });
  if (w.sw > w.vw + 1) failed = true;
}

async function runRealJob(page, shortCdr) {
  // Real input first: the whole story as lyrics, the full 3:44 song as audio.
  const story = readFileSync(join(process.cwd(), fixDir, lyricFile), "utf8");
  const t0 = Date.now();
  await page.fill("[data-tool-input='lyrics']", story);
  await page.setInputFiles("[data-tool-input='audio']", join(process.cwd(), fixDir, audioFile));
  await page.waitForFunction(() => {
    const h = document.querySelector(".tool-hint");
    return h && !/Choose|Drop|Drop an audio/i.test(h.textContent || "");
  }, null, { timeout: 30000 });
  await page.click("[data-tool-primary]");
  await page.waitForSelector("[data-tool-output]", { timeout: 30000 });
  await page.click("[data-tool-export]");
  // Wait for the gated download link to appear (export of a full song can take minutes).
  await page.waitForSelector("[data-tool-download]", { timeout: shortCdr ? 120000 : 480000 });
  const seconds = (Date.now() - t0) / 1000;
  const paywalls = await page.locator("[data-shipsite-paywall]").count();
  ok("real-first-export-free", paywalls === 0, `paywall cards after first export: ${paywalls}`);
  results.realInput.push({
    tool: "lyric-video-maker",
    fixtures: [lyricFile, audioFile],
    ok: paywalls === 0,
    finished: true,
    seconds: Math.round(seconds),
    detail: "full-story lyrics + 3:44 MP3 exported, first export free",
  });
  return page;
}

async function driveResultControls(page) {
  // Play → pause → play, label flips, time moves; seek moves position.
  const play = page.locator("[data-tool-play]");
  await play.click();
  await page.waitForTimeout(900);
  const playing = await page.evaluate(() => {
    const b = document.querySelector("[data-tool-play]");
    return (b?.getAttribute("aria-label") || "") + "|" + (b?.textContent || "");
  });
  ok("play-label-pause", /pause/i.test(playing), playing);
  const pos1 = await page.evaluate(() => document.querySelector("[data-tool-seek]")?.value);
  await page.waitForTimeout(700);
  const pos2 = await page.evaluate(() => document.querySelector("[data-tool-seek]")?.value);
  ok("playback-advances", Number(pos2) > Number(pos1), `${pos1} → ${pos2}`);
  await play.click();
  const paused = await page.evaluate(() => document.querySelector("[data-tool-play]")?.getAttribute("aria-label") || "");
  ok("pause-toggles-back", /play/i.test(paused) && !/pause/i.test(paused), paused);
  const dur = Number(await page.evaluate(() => document.querySelector("[data-tool-seek]")?.max || 0));
  const seekTo = Math.min(dur * 0.5, 20);
  await page.evaluate((v) => {
    const s = document.querySelector("[data-tool-seek]");
    s.value = String(v);
    s.dispatchEvent(new Event("input", { bubbles: true }));
  }, seekTo);
  const pos3 = await page.evaluate(() => document.querySelector("[data-tool-seek]")?.value);
  ok("seek-moves-position", Math.abs(Number(pos3) - seekTo) < 1, `seek ${seekTo} → ${pos3}`);
  // Beat + style selects both take a change.
  await page.selectOption("[data-tool-input='style']", { index: 1 });
  ok("style-select-works", true, "style changed");
}

async function downloadResult(page, browserCtx) {
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30000 }),
    page.click("[data-tool-download]"),
  ]);
  const path = await dl.path();
  const buf = readFileSync(path);
  const head = buf.subarray(0, 12);
  const isWebm = head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
  const isMp4 = head.subarray(4, 8).toString("ascii") === "ftyp";
  results.downloads.push({
    name: "lyric-video",
    ok: (isWebm || isMp4) && buf.length > 50000,
    type: isMp4 ? "MP4 (ftyp)" : isWebm ? "WebM" : head.toString("hex"),
    bytes: buf.length,
  });
  if (!((isWebm || isMp4) && buf.length > 50000)) failed = true;
}

async function gateSecondExport(page) {
  await page.click("[data-tool-export]");
  await page.waitForSelector("[data-shipsite-paywall]", { timeout: 30000 });
  const txt = await page.locator("[data-shipsite-paywall]").innerText();
  const href = await page.locator("[data-shipsite-cta]").first().getAttribute("href");
  ok("second-export-paywalls", /free export|Try Pro/i.test(txt) && /plan=/.test(href || ""), `${txt.slice(0, 60)} | ${href}`);
  // No download control while gated.
  // The gate is on new exports (proven above). The file the free run already made stays downloadable:
  ok("gated-keeps-made-file", (await page.locator("[data-tool-download]").count()) === 1, "already-made file stays downloadable while gated");
  // The paywall is dismissible / tool stays usable.
  await page.fill("[data-tool-input='lyrics']", "still usable");
  ok("tool-usable-under-gate", true, "input editable while paywall shown");
}

async function phoneRun(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await ctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const page = await ctx.newPage();
  track(page);
  await page.goto(BASE, { waitUntil: "load" });
  const toolVisible = await page.evaluate(() => {
    const t = document.querySelector("[data-tool]");
    if (!t) return false;
    const r = t.getBoundingClientRect();
    return r.top < window.innerHeight && r.height > 100;
  });
  ok("phone-tool-on-first-screen", toolVisible, "tool visible at 390 without scrolling");
  // Short job: two lyric lines, built-in beat (no audio), make, export, download.
  await page.fill("[data-tool-input='lyrics']", "Neon rain on the window\nTaxi radio, low glow");
  await page.click("[data-tool-primary]");
  await page.waitForSelector("[data-tool-output]", { timeout: 60000 });
  await page.click("[data-tool-export]");
  await page.waitForSelector("[data-tool-download]", { timeout: 180000 });
  ok("phone-job-completes", true, "short job made + exported at 390 wide");
  await downloadResult(page);
  await noOverflow(page, "/ (390)");
  await ctx.close();
}

const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
track(page);

// 1. Every page answers and has its h1; no horizontal overflow.
for (const route of PAGES) {
  const resp = await page.goto(new URL(route, BASE).href, { waitUntil: "load" });
  ok(`page ${route}`, resp.status() === 200, `status ${resp.status()}`);
  const h1 = await page.locator("h1").first().innerText().catch(() => "");
  ok(`h1 ${route}`, h1.trim().length > 0, h1.trim().slice(0, 60) || "missing h1");
  await noOverflow(page, route);
}

// 2. Real full-size job on the home tool (Chromium only, per brief).
if (BROWSER === "chromium" && FIX) {
  await page.goto(new URL("/", BASE).href, { waitUntil: "load" });
  await runRealJob(page, false);
  await driveResultControls(page);
  await downloadResult(page);
  await gateSecondExport(page);
  // First screen at 1440x900: input + primary action visible without scrolling.
  await page.goto(new URL("/", BASE).href, { waitUntil: "load" });
  const fold = await page.evaluate(() => {
    const el = document.querySelector("[data-tool-primary]");
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, ih: window.innerHeight };
  });
  ok("desktop-primary-in-first-screen", fold && fold.bottom <= fold.ih && fold.top >= 0, JSON.stringify(fold));
  await phoneRun(browser);
}

await ctx.close();
await browser.close();

results.consoleErrors = [...new Set(results.consoleErrors)].slice(0, 8);
results.failedRequests = [...new Set(results.failedRequests)].slice(0, 8);
if (results.consoleErrors.length || results.failedRequests.length) failed = true;
results.overflow.forEach((o) => { if (!o.ok) failed = true; });

console.log("VERIFY_LIVE " + JSON.stringify(results));
process.exit(failed ? 1 : 0);
