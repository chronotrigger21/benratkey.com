// One-off: full-page screenshots of the Ghost site before it's retired.
// Usage: . ~/.local/share/ms-playwright/env.sh && node tools/capture-ghost.mjs <urls.txt> <outDir> [desktop|phone]
// Desktop: 1440 px wide at 1x. Phone: 412 px wide at 2x. Full-page JPEGs (quality 82).
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("/home/ben/projects/mosswick/node_modules/playwright-core");
const [list, out] = process.argv.slice(2);
const urls = readFileSync(list, "utf8").split("\n").filter(Boolean);
const only = process.argv[4];
const sizes = [
  ["desktop", { width: 1440, height: 900 }, false, 1],
  ["phone", { width: 412, height: 915 }, true, 2],
];
const browser = await chromium.launch();
for (const [name, viewport, mobile, dpr] of sizes) {
  if (only && name !== only) continue;
  mkdirSync(`${out}/${name}`, { recursive: true });
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile });
  for (const u of urls) {
    const page = await ctx.newPage();
    await page.goto(u, { waitUntil: "networkidle", timeout: 60000 });
    // scroll to the bottom in steps so lazy images load, then back to the top
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle");
    await page.evaluate(async () => { await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 8000))]); });
    await page.waitForTimeout(800);
    let slug = u.replace("https://www.benratkey.com/", "").replace(/\/$/, "").replace(/\//g, "_") || "index";
    await page.screenshot({ path: `${out}/${name}/${slug}.jpg`, fullPage: true, type: "jpeg", quality: 82 });
    const h = await page.evaluate(() => document.body.scrollHeight);
    console.log(name, slug, h);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
