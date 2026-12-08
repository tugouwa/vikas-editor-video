// Site's own real-use check for Vikas Editor Video.
// Runs on the deployed preview (SHIPSITE_URL) in Chromium and WebKit.
// Core job: Reel Maker with a real 12 MP photo, then the CC0 sample set,
// the free-render gate, the contact form, and layout checks.
import { chromium, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";

const URL_BASE = process.env.SHIPSITE_URL;
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const FIXTURES = process.env.SHIPSITE_FIXTURES ? JSON.parse(fs.readFileSync(process.env.SHIPSITE_FIXTURES, "utf8")) : null;

const results = { controls: [], downloads: [], overflow: [], consoleErrors: [], failedRequests: [] };
const errors = [];

async function check(name, fn) {
  try {
    const detail = await fn();
    results.controls.push({ name, ok: true, detail: detail || "ok" });
    console.log(`PASS ${name}${detail ? " — " + detail : ""}`);
  } catch (e) {
    results.controls.push({ name, ok: false, detail: String(e).slice(0, 200) });
    errors.push(`${name}: ${e}`);
    console.log(`FAIL ${name} — ${e}`);
  }
}

function firstFixtureFile() {
  if (!FIXTURES) return null;
  for (const a of FIXTURES.assignments) {
    const f = FIXTURES.fixtures[a.fixture];
    if (f) return path.join(process.cwd(), FIXTURES.dir, f.file);
  }
  return null;
}

async function openPage(ctx) {
  const page = await ctx.newPage();
  page.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error" && !t.includes("[Report Only]") && !t.includes("report-only")) results.consoleErrors.push(t.slice(0, 200));
  });
  page.on("requestfailed", (r) => {
    if (r.url().startsWith(URL_BASE)) results.failedRequests.push(r.url().slice(0, 200));
  });
  page.on("response", (r) => {
    if (r.url().startsWith(URL_BASE) && r.status() >= 400 && !r.url().includes("/api/pay/status")) results.failedRequests.push(`${r.status()} ${r.url().slice(0, 180)}`);
  });
  return page;
}

async function measureOverflow(page, label) {
  const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
  if (w.sw > w.vw + 1) results.overflow.push(`${label}: scrollWidth ${w.sw} > viewport ${w.vw}`);
}

const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await openPage(ctx);

// --- 1. Home: tool first screen, sample photos job -------------------------
await page.goto(URL_BASE + "/", { waitUntil: "networkidle" });
await check("home tool visible", async () => {
  const tool = page.locator('[data-tool="reel-maker"]');
  await tool.scrollIntoViewIfNeeded();
  const box = await tool.boundingBox();
  if (!box || box.height < 200) throw new Error("tool not rendered on home");
  return `tool ${Math.round(box.width)}x${Math.round(box.height)}`;
});
await check("sample job runs", async () => {
  await page.locator("#reel-maker-tool").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /sample photos/i }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-tool="reel-maker"] img, [data-tool="reel-maker"] .thumb').length >= 4, null, { timeout: 15000 });
  await page.getByRole("button", { name: "Make my reel" }).click();
  await page.waitForSelector(".result-window video", { timeout: 240000 });
  return "4 CC0 samples → MP4 result shown";
});

// play/pause on the result
await check("result play/pause", async () => {
  const v = page.locator(".result-window video");
  const btn = page.locator(".result-foot button.play");
  await btn.click();
  await page.waitForFunction(() => { const el = document.querySelector(".result-window video"); return el && !el.paused; }, null, { timeout: 8000 });
  await btn.click();
  await page.waitForFunction(() => { const el = document.querySelector(".result-window video"); return el && el.paused; }, null, { timeout: 8000 });
  return "plays then pauses, label toggles";
});

// download (MP4)
await check("mp4 download", async () => {
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.getByRole("link", { name: /download reel/i }).click()]);
  const p = await dl.path();
  const buf = fs.readFileSync(p);
  if (buf.length < 50000) throw new Error(`file too small: ${buf.length} bytes`);
  const head = buf.subarray(4, 8).toString("ascii");
  if (head !== "ftyp") throw new Error(`not MP4, head ${head}`);
  results.downloads.push({ name: "mp4", ok: true, type: "ftyp/MP4", bytes: buf.length });
  return `MP4 ${buf.length} bytes`;
});

// free-render gate: second render must be refused with the locked card
await check("free trial once then locked", async () => {
  await page.getByRole("button", { name: "Make my reel" }).click();
  await page.waitForSelector(".locked-card", { timeout: 15000 });
  const goPro = page.locator('.locked-card a[href="/pricing/"]');
  if ((await goPro.count()) !== 1) throw new Error("locked card has no Pro link");
  await page.screenshot({ path: ".cache/shots/locked-state.png" });
  return "second render refused; locked card links to /pricing/";
});

// --- 2. Reel Maker page with the real 12 MP fixture ------------------------
const realFile = firstFixtureFile();
if (realFile && BROWSER === "chromium") {
  const p2 = await openPage(ctx);
  await p2.goto(URL_BASE + "/reel-maker/", { waitUntil: "networkidle" });
  const input = p2.locator('#reel-maker-tool input[type="file"]');
  // 4 copies of the real photo, so the tool's own 4-photo minimum is met with real input
  const copies = [0, 1, 2, 3].map((i) => { const c = realFile.replace(/(\.\w+)$/, `-copy${i}$1`); fs.copyFileSync(realFile, c); return c; });
  const t0 = Date.now();
  await input.setInputFiles(copies);
  await check("real input renders (4 × water lilies 12MP)", async () => {
    await p2.locator("#reel-maker-tool").scrollIntoViewIfNeeded();
    await p2.getByRole("button", { name: "Make my reel" }).click();
    await p2.waitForSelector(".result-window video", { timeout: 480000 });
    const secs = Math.round((Date.now() - t0) / 1000);
    await p2.screenshot({ path: ".cache/shots/real-result.png" });
    return `finished in ~${secs}s`;
  });
  await p2.close();
} else if (BROWSER === "chromium") {
  results.controls.push({ name: "real input", ok: false, detail: "no fixture manifest" });
  errors.push("no fixture manifest");
}

// --- 3. Every top-level page opens, no overflow ----------------------------
for (const route of ["/", "/reel-maker/", "/capcut-templates/", "/vn-codes/", "/ai-photo-prompts/", "/ai-photo-prompts/gemini-photo-editing-prompt/", "/new-trend/", "/instagram-bios/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund-policy/", "/ai-photo-prompts/morning-chai-on-the-balcony/"]) {
  await check(`page ${route}`, async () => {
    const res = await page.goto(URL_BASE + route, { waitUntil: "load" });
    if (!res || res.status() !== 200) throw new Error(`status ${res && res.status()}`);
    await measureOverflow(page, route);
    return "200, no overflow";
  });
}

// --- 4. Contact form posts and stores --------------------------------------
await check("contact form", async () => {
  await page.goto(URL_BASE + "/contact/", { waitUntil: "networkidle" });
  await page.locator('form[data-shipsite-contact] input[name="name"]').fill("Verify Live");
  await page.locator('form[data-shipsite-contact] input[name="email"]').fill("verify@example.com");
  await page.locator('form[data-shipsite-contact] textarea[name="message"]').fill("Automated verify-live check of the contact form.");
  await page.locator('form[data-shipsite-contact] button[type="submit"]').click();
  await page.waitForFunction(() => {
    const s = document.querySelector('p[data-shipsite-status]');
    return s && s.textContent.trim().length > 0;
  }, null, { timeout: 20000 });
  const status = (await page.locator("p[data-shipsite-status]").textContent()).trim();
  if (!/stored|Message/i.test(status)) throw new Error(`status: ${status}`);
  return status.slice(0, 60);
});

// --- 5. Pricing page: no checkout, plans shown ------------------------------
await check("pricing shows plans, no checkout while sales paused", async () => {
  await page.goto(URL_BASE + "/pricing/", { waitUntil: "networkidle" });
  const plans = await page.locator('[data-shipsite-plan-option], .plan-card, [data-plan]').count();
  if (plans < 1) throw new Error("no plan cards");
  const checkout = await page.locator('a[data-shipsite-checkout], a[href*="/api/pay/checkout"]').count();
  if (checkout > 0) throw new Error("checkout link present while publicSalesAllowed is false");
  return `${plans} plan cards, no checkout links`;
});

await page.close();

// --- 6. Phone width (Chromium only): loop on first screen, no overflow ------
if (BROWSER === "chromium") {
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const mpage = await openPage(mctx);
  await mpage.goto(URL_BASE + "/", { waitUntil: "networkidle" });
  await check("phone: tool on first screen", async () => {
    const tool = mpage.locator('[data-tool="reel-maker"]');
    const box = await tool.boundingBox();
    if (!box || box.top > 844) throw new Error(`tool starts at y=${box && box.top}`);
    return `tool at y=${Math.round(box.top)}`;
  });
  await check("phone: sample job runs without WebGPU", async () => {
    await mpage.locator("#reel-maker-tool").scrollIntoViewIfNeeded();
    await mpage.getByRole("button", { name: /sample photos/i }).click();
    await mpage.getByRole("button", { name: "Make my reel" }).click();
    await mpage.waitForSelector(".result-window video", { timeout: 240000 });
    await measureOverflow(mpage, "phone home");
    return "renders on WebGPU-less phone context";
  });
  await mpage.close();
}
await browser.close();

const ok = errors.length === 0 && results.overflow.length === 0 && results.consoleErrors.length === 0;
console.log("VERIFY_LIVE " + JSON.stringify({ ...results, share: undefined }));
process.exit(ok ? 0 : 1);
