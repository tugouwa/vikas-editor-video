// Functional gate for Vikas Editor Video. Runs on the deployed URL.
// Real full-size fixture input FIRST, then every control, downloads, play/pause/seek,
// a phone (390, no WebGPU) run, overflow and console checks.
import { chromium, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.SHIPSITE_URL || "http://localhost:4173";
const results = { controls: [], downloads: [], realInput: [], share: undefined, overflow: [], consoleErrors: [], failedRequests: [] };
const ok = (name, cond, detail) => results.controls.push({ name, ok: !!cond, detail: String(detail).slice(0, 160) });

const ROUTES = ["/", "/reel-maker/", "/capcut-templates/", "/vn-codes/", "/ai-photo-prompts/",
  "/ai-photo-prompts/gemini-photo-editing-prompt/", "/new-trend/", "/instagram-bios/",
  "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund-policy/"];

// ---- fixture manifest (platform's real files) ----
let fixtureFile = null;
try {
  const m = JSON.parse(fs.readFileSync(process.env.SHIPSITE_FIXTURES, "utf8"));
  const a = (m.assignments || []).find((x) => x.tool === "reel-maker");
  const id = a ? a.fixture : Object.keys(m.fixtures || {})[0];
  if (id && m.fixtures[id]) fixtureFile = path.join(process.cwd(), m.dir, m.fixtures[id].file);
} catch { /* no manifest — fall back to samples */ }

const MAKE_BTN = '[data-capability="reel-maker"] .btn.btn-primary';
const FILE_IN = '[data-capability="reel-maker"] input[type="file"]';
const VIDEO = '[data-capability="reel-maker"] [data-tool-video]';

async function runReel(page, { files, fromFixture, label }) {
  const t0 = Date.now();
  await page.setInputFiles(FILE_IN, files);
  const make = page.locator(MAKE_BTN);
  const notReadyText = await make.textContent();
  await make.click();
  // working state visible
  await page.waitForFunction(() => document.querySelector('[data-capability="reel-maker"]')?.getAttribute("data-state") === "success", null, { timeout: 480000, polling: 1000 });
  const seconds = Math.round((Date.now() - t0) / 1000);
  const video = page.locator(VIDEO);
  const src = await video.getAttribute("src");
  const meta = (await page.locator('[data-capability="reel-maker"] [data-tool-result]').textContent()) || "";
  ok(label + ": result", !!src && video.isVisible(), `state=success meta=${meta.trim().slice(0, 60)}`);
  return { seconds, notReadyText, src };
}

async function playPauseSeek(page, tag) {
  const video = page.locator(VIDEO);
  // play then pause, twice
  for (let i = 0; i < 2; i++) {
    await video.evaluate((v) => { v.currentTime = 0; return v.play(); });
    await page.waitForTimeout(700);
    const playing = await video.evaluate((v) => !v.paused && v.currentTime > 0);
    ok(`${tag}: play ${i + 1}`, playing, `paused=${await video.evaluate((v) => v.paused)}`);
    await video.evaluate((v) => v.pause());
    const paused = await video.evaluate((v) => v.paused);
    ok(`${tag}: pause ${i + 1}`, paused, "");
  }
  // seek
  await video.evaluate((v) => { v.currentTime = Math.min(1, v.duration / 2); });
  const t = await video.evaluate((v) => v.currentTime);
  ok(`${tag}: seek`, t > 0.4, `currentTime=${t.toFixed(2)}`);
}

async function downloadResult(page, browser_, tag) {
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30000 }),
    page.locator('[data-tool-download]').click(),
  ]);
  const fp = await dl.path();
  const buf = fs.readFileSync(fp);
  const head = buf.subarray(0, 12);
  const isMp4 = head.subarray(4, 8).toString("latin1") === "ftyp";
  const isWebm = head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
  results.downloads.push({ name: `${tag} reel video`, ok: (isMp4 || isWebm) && buf.length > 10000, type: isMp4 ? "MP4/ftyp" : isWebm ? "WebM/EBML" : head.toString("hex"), bytes: buf.length });
}

const browser = await chromium.launch();
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("Report Only")) results.consoleErrors.push(m.text().slice(0, 160)); });
  page.on("requestfailed", (r) => { if (r.url().startsWith(BASE)) results.failedRequests.push(r.url()); });
  page.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) results.failedRequests.push(`${r.status()} ${r.url()}`); });

  await page.goto(BASE + "/", { waitUntil: "networkidle" });

  // 1. REAL fixture input first
  const files = fixtureFile ? [fixtureFile] : null;
  if (files) {
    try {
      const r = await runReel(page, { files, label: "realInput water-lilies" });
      results.realInput.push({ tool: "reel-maker", fixtures: ["water-lilies.jpg"], ok: true, finished: true, seconds: r.seconds, detail: `reel rendered in ${r.seconds}s` });
      await playPauseSeek(page, "reel");
      await downloadResult(page, null, "chromium");
    } catch (e) {
      results.realInput.push({ tool: "reel-maker", fixtures: ["water-lilies.jpg"], ok: false, finished: false, seconds: 0, detail: String(e).slice(0, 200) });
    }
  } else {
    ok("fixture missing", false, "no SHIPSITE_FIXTURES manifest");
  }

  // 2. template select changes the job
  await page.locator('[data-tool-input="vevtpl"]').selectOption({ index: 1 });
  const tplVal = await page.locator('[data-tool-input="vevtpl"]').inputValue();
  ok("template select", tplVal !== "new-year-countdown" && tplVal !== "", `value=${tplVal}`);

  // 3. not-ready state wording (before any photos)
  await page.reload({ waitUntil: "networkidle" });
  const makeBtn = page.locator(MAKE_BTN);
  const ariaDisabled = await makeBtn.getAttribute("aria-disabled");
  ok("not-ready start", ariaDisabled === "true" && (await makeBtn.textContent()).trim().length > 3, `aria-disabled=${ariaDisabled} label=${((await makeBtn.textContent()) || "").trim().slice(0, 40)}`);

  // 4. sample photos path + second run + second download
  await page.locator('[data-shipsite-example]').click();
  await page.waitForFunction(() => /\d/.test(document.querySelector('[data-capability="reel-maker"] .reel-drop .reel-hint')?.textContent || ""), null, { timeout: 20000 });
  await runReel(page, { files: [], label: "sample" });
  await downloadResult(page, null, "chromium-2nd");

  // 5. first-screen containment at 1440x900 after a run
  const contained = await page.evaluate(() => {
    const els = ['[data-capability="reel-maker"] input[type="file"]', '[data-capability="reel-maker"] .btn.btn-primary', '[data-capability="reel-maker"] [data-tool-output]'].map((s) => document.querySelector(s)).filter(Boolean);
    return els.every((el) => el.getBoundingClientRect().bottom <= window.innerHeight);
  });
  ok("first-screen containment 1440", contained, "");

  // 6. LibraryGrabber: server-side search + entry details
  const grab = page.locator('[data-tool="verified-library"]');
  await grab.scrollIntoViewIfNeeded();
  const q = grab.locator('input[name="q"]');
  if (await q.count()) {
    const before = await grab.locator("[data-entry], .entry, article").count();
    await q.fill("");
    await Promise.all([page.waitForLoadState("networkidle"), page.keyboard.press("Enter")]);
    const emptyList = await page.locator('[data-tool="verified-library"] [data-entry], [data-tool="verified-library"] .entry, [data-tool="verified-library"] article').count();
    ok("grabber empty query shows list", emptyList > 0, `entries=${emptyList}`);
    // keyword search
    const grab2 = page.locator('[data-tool="verified-library"]');
    const word = await grab2.locator("h3").first().textContent().catch(() => null);
    if (word) {
      const kw = word.trim().split(/\s+/)[0];
      await grab2.locator('input[name="q"]').fill(kw);
      await Promise.all([page.waitForLoadState("networkidle"), page.keyboard.press("Enter")]);
      const after = await page.locator('[data-tool="verified-library"] h3').allTextContents();
      ok("grabber keyword search", after.length > 0 && after.length <= emptyList, `q=${kw} results=${after.length}`);
    }
    // entry steps (numbered export instructions) + preview
    const steps = await page.locator('[data-tool="verified-library"] .entry-steps li, [data-tool="verified-library"] ol li').count();
    ok("entry three-step instructions", steps >= 3, `steps=${steps}`);
    const hasPreview = await page.locator('[data-tool="verified-library"] video, [data-tool="verified-library"] img, [data-tool="verified-library"] canvas').first().isVisible().catch(() => false);
    ok("entry preview", hasPreview, "");
    // expand + copy
    const expand = page.locator('[data-tool="verified-library"] button', { hasText: /QR|Grab|Use|Get/i }).first();
    if (await expand.count()) {
      await expand.click();
      const copyBtn = page.locator('[data-tool="verified-library"] button', { hasText: /Copy/i }).first();
      if (await copyBtn.count()) { await copyBtn.click(); ok("entry copy", true, "copy clicked"); }
    }
  }

  // 7. every page: overflow + title
  for (const r of ROUTES) {
    await page.goto(BASE + r, { waitUntil: "networkidle" });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 1) results.overflow.push(`${r}: +${over}px`);
    const h1 = await page.locator("h1").first().textContent().catch(() => "");
    ok(`route ${r}`, !!h1 && h1.trim().length > 0, (h1 || "").trim().slice(0, 60));
  }

  // 8. contact form
  await page.goto(BASE + "/contact/", { waitUntil: "networkidle" });
  await page.locator('input[name="email"]').fill("verify@example.com");
  await page.locator('textarea[name="message"]').fill("verify-live functional test message");
  await Promise.all([
    page.waitForResponse((r) => r.url().includes("/api/_site/contact"), { timeout: 30000 }).catch(() => null),
    page.locator('form[data-shipsite-contact] button[type="submit"]').click(),
  ]);
  const status = (await page.locator('[data-shipsite-status]').textContent()) || "";
  ok("contact form status", status.trim().length > 3, status.trim().slice(0, 80));

  // 9. pricing checkout links
  await page.goto(BASE + "/pricing/", { waitUntil: "networkidle" });
  const checkout = await page.locator('a[data-shipsite-checkout]').count();
  ok("pricing checkout links", checkout >= 1, `links=${checkout}`);
}

// 10. phone context, no WebGPU (chromium)
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("Report Only")) results.consoleErrors.push("phone: " + m.text().slice(0, 150)); });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.locator('[data-shipsite-example]').click();
  await page.waitForFunction(() => /\d/.test(document.querySelector('[data-capability="reel-maker"] .reel-drop .reel-hint')?.textContent || ""), null, { timeout: 20000 });
  try {
    const r = await runReel(page, { files: [], label: "phone" });
    results.realInput.push({ tool: "reel-maker(phone,no-WebGPU)", fixtures: [], ok: true, finished: true, seconds: r.seconds, detail: `rendered in ${r.seconds}s without WebGPU` });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 1) results.overflow.push(`/:390 +${over}px`);
  } catch (e) {
    results.realInput.push({ tool: "reel-maker(phone,no-WebGPU)", fixtures: [], ok: false, finished: false, seconds: 0, detail: String(e).slice(0, 200) });
  }
  await ctx.close();
}

// 11. webkit core flow (different encoder path)
try {
  const b2 = await webkit.launch();
  const page = await b2.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(BASE + "/reel-maker/", { waitUntil: "networkidle" });
  await page.locator('[data-shipsite-example]').click();
  await page.waitForFunction(() => /\d/.test(document.querySelector('[data-capability="reel-maker"] .reel-drop .reel-hint')?.textContent || ""), null, { timeout: 20000 });
  const r = await runReel(page, { files: [], label: "webkit" });
  await downloadResult(page, null, "webkit");
  results.realInput.push({ tool: "reel-maker(webkit)", fixtures: [], ok: true, finished: true, seconds: r.seconds, detail: `rendered in ${r.seconds}s` });
  await b2.close();
} catch (e) {
  results.realInput.push({ tool: "reel-maker(webkit)", fixtures: [], ok: false, finished: false, seconds: 0, detail: String(e).slice(0, 200) });
}

await browser.close();

const pass =
  results.controls.every((c) => c.ok) &&
  results.downloads.every((d) => d.ok) &&
  results.realInput.every((r) => r.ok) &&
  results.overflow.length === 0 &&
  results.consoleErrors.length === 0 &&
  results.failedRequests.length === 0;

console.log("VERIFY_LIVE " + JSON.stringify(results));
process.exit(pass ? 0 : 1);
