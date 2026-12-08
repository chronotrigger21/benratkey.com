// Headless screenshots of a sketch at desktop and phone sizes, plus console errors.
// Usage: . ~/.local/share/ms-playwright/env.sh && node tools/shot.mjs <url> <outPrefix> [--wait ms] [--scale 1|2]
// Writes <outPrefix>-desktop.png (1440x900) and <outPrefix>-phone.png (412x915, Pixel-ish), prints console errors.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("/home/ben/projects/mosswick/node_modules/playwright-core");

const [url, out, ...rest] = process.argv.slice(2);
if (!url || !out) {
  console.error("usage: node tools/shot.mjs <url> <outPrefix> [--wait ms] [--scale n] [--reduced]");
  process.exit(2);
}
const opt = (name, dflt) => {
  const i = rest.indexOf(name);
  return i >= 0 ? rest[i + 1] : dflt;
};
const wait = Number(opt("--wait", 2500));
const scale = Number(opt("--scale", 1));
const reduced = rest.includes("--reduced");

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const sizes = [
  ["desktop", { width: 1440, height: 900 }, false],
  ["phone", { width: 412, height: 915 }, true],
];
let errors = 0;
for (const [name, viewport, mobile] of sizes) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") { errors++; console.log(`[${name}] console.error: ${m.text()}`); }
  });
  page.on("pageerror", (e) => { errors++; console.log(`[${name}] pageerror: ${e.message}`); });
  page.on("requestfailed", (r) => { errors++; console.log(`[${name}] requestfailed: ${r.url()} ${r.failure()?.errorText}`); });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}-${name}.png` });
  await ctx.close();
}
await browser.close();
console.log(errors ? `${errors} error(s)` : "no console errors");
