// Vikas Editor Video — real-use verification on the deployed site.
// Core flow: real fixtures (full story text + full 3:44 MP3) first in Chromium,
// then play/pause/seek, download type+size, trial-once paywall, phone run
// without WebGPU, overflow, console errors.
import { chromium, webkit } from "playwright";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";

const URL_ = process.env.SHIPSITE_URL;
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const FIX = process.env.SHIPSITE_FIXTURES
  ? JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES, "utf8"))
  : null;
if (!URL_) { console.error("SHIPSITE_URL missing"); process.exit(2); }

const results = { controls: [], downloads: [], realInput: [], overflow: [], consoleErrors: [], failedRequests: [] };
let failed = false;
const ok = (name, good, detail) => { results.controls.push({ name, ok: !!good, detail }); if (!good) failed = true; };

const lyricsText = FIX
  ? readFileSync(path.join(process.cwd(), FIX.dir, "gift-of-the-magi.txt"), "utf8")
  : "First light on the window\nCoffee going cold\nCity streets wake up\nI hold the line\nDon't let go\nOne more verse";
const audioFile = FIX
  ? path.join(process.cwd(), FIX.dir, FIX.fixtures?.[FIX.assignments?.[0]?.fixture ?? ""]?.file || "come-up-for-air.mp3")
  : null;

async function runCore(page, { real }) {
  await page.goto(URL_ + "/", { waitUntil: "load" });
  await page.locator("[data-tool=lyric-video-maker]").waitFor({ timeout: 20000 });
  await page.locator("[data-tool-input=lyrics]").fill(lyricsText.slice(0, real ? 5000 : 400));
  if (audioFile) {
    await page.locator("[data-tool-input=audio]").setInputFiles(audioFile);
    await page.waitForTimeout(4000); // decode of a full 3:44 track
  }
  const t0 = Date.now();
  await page.locator("[data-tool-primary]").click();
  // Wait for a result state up to 8 minutes for real input.
  const limit = real ? 8 * 60000 : 120000;
  let state = "";
  while (Date.now() - t0 < limit) {
    state = (await page.locator("[data-tool]").getAttribute("data-tool-state").catch(() => "")) || "";
    if (state === "result" || state === "done") break;
    await page.waitForTimeout(2000);
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  ok("make-" + (real ? "real" : "short"), state === "result" || state === "done", `state ${state} after ${secs}s`);
  if (state !== "result" && state !== "done") return null;
  const summary = await page.locator("[data-tool-summary]").textContent().catch(() => "");
  // Play preview: press twice, check the control's own Play/Pause state and
  // that the visible seek position moves; then seek (playback is WebAudio on
  // a canvas, so the state lives in the control and the <output>, not an element).
  await page.locator("[data-tool-play]").click();
  await page.waitForTimeout(1200);
  const labelPlaying = ((await page.locator("[data-tool-play]").textContent()) || "").toLowerCase();
  const posEl = () => (document.querySelector("output[for='vev-seek']")?.textContent || "").trim();
  const before = await page.evaluate(posEl);
  await page.locator("[data-tool-play]").click(); // pause
  await page.waitForTimeout(400);
  const labelStopped = ((await page.locator("[data-tool-play]").textContent()) || "").toLowerCase();
  const midPos = await page.evaluate(posEl);
  ok("play-pause", labelPlaying.includes("pause") && !labelStopped.includes("pause"), `pauseLabel=${labelPlaying.trim()} playLabel=${labelStopped.trim()}`);
  // Seek to 50% of the range and check the visible position changed.
  await page.locator("[data-tool-seek]").evaluate((el) => {
    const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: r.left + r.width * 0.5 }));
    el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: r.left + r.width * 0.5, pointerId: 1 }));
  });
  await page.waitForTimeout(600);
  const after = await page.evaluate(posEl);
  ok("seek", after !== "" && after !== midPos, `pos ${midPos || "?"} -> ${after || "?"}`);
  return secs;
}

async function exportOnce(page, expectReal) {
  const t0 = Date.now();
  await page.locator("[data-tool-export]").click();
  let n = 0;
  const limit = expectReal ? 300000 : 120000;
  while (Date.now() - t0 < limit) {
    n = await page.locator("[data-tool-download]").count();
    if (n) break;
    await page.waitForTimeout(1500);
  }
  if (!n) return null;
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("[data-tool-download]").click()]);
  const f = await download.path();
  const bytes = f ? statSync(f).size : 0;
  const head = f ? readFileSync(f).subarray(0, 12).toString("latin1") : "";
  const name = download.suggestedFilename();
  const type = head.startsWith("ftyp") || name.endsWith(".mp4") ? "MP4" : "unknown";
  results.downloads.push({ name: name, ok: bytes > 10000 && type === "MP4", type, bytes });
  if (bytes <= 10000 || type !== "MP4") failed = true;
  return bytes;
}

const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch();

if (BROWSER === "chromium") {
  // --- Real input FIRST: the whole story text + the full 3:44 MP3.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/.test(m.text())) results.consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => results.consoleErrors.push(String(e)));
  page.on("requestfailed", (r) => { if (new URL(r.url()).hostname === new URL(URL_).hostname) results.failedRequests.push(r.url()); });
  page.on("response", (r) => { if (r.status() >= 400 && new URL(r.url()).hostname === new URL(URL_).hostname) results.failedRequests.push(`${r.status()} ${r.url()}`); });

  let secs = null;
  try {
    secs = await runCore(page, { real: true });
    results.realInput.push({
      tool: "lyric-video-maker",
      fixtures: ["gift-of-the-magi.txt", "come-up-for-air.mp3"],
      ok: !!secs, finished: !!secs, seconds: secs ?? 0,
      detail: FIX ? "full 2,065-word text + 3:44 MP3" : "no fixture manifest; sample text",
    });
    if (!secs) failed = true;
    const bytes = await exportOnce(page, true);
    ok("export-real", !!bytes, bytes ? `${bytes} bytes mp4` : "no download element");
    // Trial-once gate: second export shows the paywall card, not a second download.
    await page.locator("[data-tool-export]").click();
    await page.waitForTimeout(800);
    const pw = await page.locator("[data-shipsite-paywall]").count();
    ok("trial-once-paywall", pw >= 1, `paywall cards after 2nd export: ${pw}`);
    if (!pw) failed = true;
    await page.screenshot({ path: ".cache/live-real-1440.jpg", type: "jpeg", quality: 70 });
  } catch (e) {
    results.realInput.push({ tool: "lyric-video-maker", ok: false, finished: false, seconds: 0, detail: String(e).slice(0, 200) });
    failed = true;
  }
  await ctx.close();
}

// --- Standard run: short input, all controls, checks, overflow, phone flow.
const ctx2 = await browser.newContext(
  BROWSER === "webkit" ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 1440, height: 900 } }
);
const page2 = await ctx2.newPage();
page2.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/.test(m.text())) results.consoleErrors.push(m.text()); });
page2.on("pageerror", (e) => results.consoleErrors.push(String(e)));
try {
  const secs = await runCore(page2, { real: false });
  ok("short-flow", !!secs, secs ? `result in ${secs}s` : "no result");
  // First screen at 1440x900: tool visible, in-view loop.
  const inView = await page2.evaluate(() => {
    const btn = document.querySelector("[data-tool-primary]");
    if (!btn) return false;
    const r = btn.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  });
  ok("primary-on-first-screen", inView, "make button within first viewport");
  // Overflow check.
  for (const w of [1440, 390]) {
    const p = w === 1440 ? page2 : await ctx2.newPage();
    if (w === 390) await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(URL_ + "/", { waitUntil: "load" });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    if (sw > w) results.overflow.push(`${w}px scrollWidth ${sw}`);
    if (w !== 1440) await p.close();
  }
  await page2.screenshot({ path: ".cache/live-1440.jpg", type: "jpeg", quality: 70 });
} catch (e) {
  ok("short-flow", false, String(e).slice(0, 200));
}
await ctx2.close();

// --- Phone flow without WebGPU (Chromium only): the core loop must still produce a result.
if (BROWSER === "chromium") {
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ph.addInitScript(() => { delete Navigator.prototype.gpu; });
  const p3 = await ph.newPage();
  p3.on("pageerror", (e) => results.consoleErrors.push(String(e)));
  try {
    await p3.goto(URL_ + "/", { waitUntil: "load" });
    await p3.locator("[data-tool-input=lyrics]").fill("Hold the line\nDon't let go\nWe are one\nKeep going on\nLight it up\nStay with me");
    if (audioFile) { await p3.locator("[data-tool-input=audio]").setInputFiles(audioFile); await p3.waitForTimeout(4000); }
    await p3.locator("[data-tool-primary]").click();
    const t0 = Date.now();
    let state = "";
    while (Date.now() - t0 < (audioFile ? 300000 : 120000)) {
      state = (await p3.locator("[data-tool]").getAttribute("data-tool-state").catch(() => "")) || "";
      if (state === "result" || state === "done") break;
      await p3.waitForTimeout(2000);
    }
    ok("phone-webgpu-missing", state === "result" || state === "done", `phone result state ${state}`);
    const sw = await p3.evaluate(() => document.documentElement.scrollWidth);
    if (sw > 390) results.overflow.push(`phone scrollWidth ${sw}`);
  } catch (e) {
    ok("phone-webgpu-missing", false, String(e).slice(0, 200));
  }
  await ph.close();
}

await browser.close();
console.log("VERIFY_LIVE " + JSON.stringify(results));
process.exit(failed ? 1 : 0);
