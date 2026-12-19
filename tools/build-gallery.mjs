// Builds the sketch gallery data and screenshots.
// Usage: . ~/.local/share/ms-playwright/env.sh && node tools/build-gallery.mjs [--only r1-01,r1-02,memex/01-library] [--no-shots]
// Pop-up concepts (sketches/popups/concepts.json, from `npm run workbench`) are shot from the workbench's frame page.
// Reads each listed sketch's notes.md (rounds 1 to 3), screenshots each built sketch (desktop 1440x900, phone 412x915) from the
// tailnet gallery server (100.121.146.27:8472) into sketches/_shots/, and writes sketches/gallery-data.js.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "sketches");
const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;
const noShots = args.includes("--no-shots");

const SKETCHES = [
  ["r1-01-papercraft-archipelago", "Papercraft archipelago", "A"],
  ["r1-02-diorama-table", "Diorama on a table", "A"],
  ["r1-03-dev-mode-archipelago", "Dev-mode archipelago", "A"],
  ["r1-04-growing-world", "Growing world", "A"],
  ["r1-05-popup-atlas", "Pop-up book atlas", "A"],
  ["r1-06-contour-survey", "Contour survey", "A"],
  ["r1-07-endpaper-map", "Endpaper map", "A"],
  ["r1-08-book-of-maps", "Book of maps", "A"],
  ["r1-09-fog-of-war", "Fog-of-war archipelago", "A"],
  ["r1-10-transit-map", "Transit map", "A"],
  ["r1-11-star-chart", "Star chart", "A"],
  ["r1-12-papercraft-overworld", "Papercraft overworld", "A"],
  ["r1-13-ambience-showcase", "Ambience showcase", "A"],
  ["r1-14-power-on", "Power on", "B"],
  ["r1-15-cartridge-shelf", "Cartridge shelf", "B"],
  ["r1-16-the-manual", "The manual", "B"],
  ["r1-17-bound-book", "The bound book", "C"],
  ["r1-18-almanac", "Yearly almanac", "C"],
  ["r1-19-field-guide", "Field guide", "C"],
  ["r1-20-commonplace-book", "Commonplace book", "C"],
  ["r1-21-encyclopedia", "Encyclopedia", "C"],
  ["r1-22-bayeux-loom", "Bayeux scroll and loom", "D"],
  ["r1-23-unweaving", "Unweaving", "D"],
  ["r1-24-illuminated", "Illuminated manuscript", "D"],
  ["r1-25-stained-glass", "Stained glass", "D"],
  ["r1-26-gazette", "The Gazette", "E"],
  ["r1-27-memory-card", "Memory card", "E"],
  ["r1-28-dev-console", "Developer console", "E"],
  // Round 3: the combined world and its forks (R3W), the combined blog (R3B).
  ["r3-01-world", "World: combined", "R3W"],
  ["r3-03-mainland-lobes", "Mainland: lobes", "R3W"],
  ["r3-04-mainland-swell", "Mainland: swell", "R3W"],
  ["r3-05-page-side-by-side", "Project page: side by side", "R3W"],
  ["r3-06-page-popup", "Project page: pop-up folder", "R3W"],
  ["r3-07-page-in-world", "Project page: in the world", "R3W"],
  ["r3-02-gazette", "Gazette: combined", "R3B"],
  // Round 2: blog variants (R2B), world prototypes (R2W, added after the bench), and unrated bench pages (BENCH).
  ["r2-01-gazette-refined", "Gazette: Refined", "R2B"],
  ["r2-02-gazette-dense", "Gazette: Dense", "R2B"],
  ["r2-03-gazette-gilded", "Gazette: Gilded", "R2B"],
  ["r2-04-gazette-evening", "Gazette: Evening edition", "R2B"],
  ["r2-05-gazette-display", "Gazette: Display face", "R2B"],
  ["r2-06-world-base", "World: base", "R2W"],
  ["r2-07-world-ambience", "World: base + ambience", "R2W"],
  ["r2-08-world-console", "World: base + console", "R2W"],
  ["r2-09-world-island", "World: Projects island variant", "R2W"],
  ["r2-10-world-transition", "World: transition variant", "R2W"],
  ["r2-11-world-palette", "World: wireframe palette variant", "R2W"],
  ["r2-12-island-plots", "Mainland: surveyed plots", "R2W"],
  ["r2-13-island-spiral", "Mainland: spiral", "R2W"],
  ["r2-14-island-rings", "Mainland: growth rings", "R2W"],
  ["r2-15-island-terraces", "Mainland: terraced hill", "R2W"],
  ["r2-bench-run", "Run every bench", "BENCH"],
  ["r2-bench-baseline", "Bench: baseline (r1-03 as-is)", "BENCH"],
  ["r2-bench-svg", "Bench: optimized SVG", "BENCH"],
  ["r2-bench-canvas", "Bench: Canvas 2D", "BENCH"],
  ["r2-bench-webgl", "Bench: WebGL", "BENCH"],
];
// r1-01-slug -> r1-01; r2-bench-svg -> r2-bench-svg
const idOf = (folder) => folder.match(/^r\d-(?:bench-[a-z]+|\d\d)/)[0];

function section(md, label) {
  const m = md.match(new RegExp(`\\*\\*${label}:\\*\\*([\\s\\S]*?)(?=\\n\\*\\*[A-Z][^*\\n]*:\\*\\*|$)`));
  return m ? m[1].trim() : "";
}

// Per-sketch localStorage set before a screenshot, e.g. to show r1-03's dev mode on the phone shot.
const PRESET = {
  "r1-03": { phone: { "r1-03-mode": "dev" } },
  "r1-28": { phone: { "r1-28:demo": "1" } },
};

// Per-sketch query string for a screenshot, e.g. to show r2-11's palettes, which only appear in dev mode.
const QUERY = {
  "r2-07": { phone: "?amb=golden" },
  "r2-08": { phone: "?mode=dev" },
  "r2-11": { phone: "?mode=dev" },
  "r3-01": { desktop: "?amb=golden", phone: "?mode=dev" },
  // Mainland variants: their Projects island. Page variants: a project page (each phone shot shows another project).
  "r3-03": { desktop: "?amb=golden#/projects", phone: "?amb=golden#/projects" },
  "r3-04": { desktop: "?amb=golden#/projects", phone: "?amb=golden#/projects" },
  "r3-05": { desktop: "?amb=golden#/projects/monoco", phone: "?amb=golden#/projects/memex" },
  "r3-06": { desktop: "?amb=golden#/projects/mosswick", phone: "?amb=golden#/projects/monoco" },
  "r3-07": { desktop: "?amb=golden#/projects/monoco", phone: "?amb=golden#/projects/mosswick" },
};
// Extra settle time (ms) for heavy WebGL scenes under headless software rendering.
const WAIT = {
  "r2-09": 15000, "r2-12": 15000, "r2-13": 15000, "r2-14": 15000, "r2-15": 15000,
  "r3-01": 15000, "r3-03": 15000, "r3-04": 15000, "r3-05": 15000, "r3-06": 15000, "r3-07": 15000,
};

// Ben's recorded verdicts from docs/sketch-round-N-results.md ("r2-07 Title: ★ - note"), shown on past rounds
// cards when this browser has no rating of its own stored.
const VERDICT = {};
const MARKS = { "★": "star", "✓": "yes", "✗": "no" };
for (const n of [1, 2, 3]) {
  const f = join(root, "..", "docs", `sketch-round-${n}-results.md`);
  if (!existsSync(f)) continue;
  for (const m of readFileSync(f, "utf8").matchAll(/^(r\d-\d\d) [^\n]+?: (★|✓|✗|\?)(?: - (.*))?$/gm)) {
    VERDICT[m[1]] = { r: MARKS[m[2]], n: (m[3] || "").trim() };
  }
}

// Pop-up verdicts, from docs/popups/<project>.md ("memex/03-the-catalogue Title: ✓ - note", quoted or not).
const popDir = join(root, "..", "docs", "popups");
if (existsSync(popDir)) for (const f of readdirSync(popDir).filter((n) => n.endsWith(".md"))) {
  for (const m of readFileSync(join(popDir, f), "utf8").matchAll(/^(?:> )?([a-z0-9-]+\/\d\d-[a-z0-9-]+) [^\n]+?: (★|✓|✗|\?)(?: - (.*))?$/gm)) {
    VERDICT[m[1]] = { r: MARKS[m[2]], n: (m[3] || "").trim() };
  }
}

const shotsDir = join(root, "_shots");
mkdirSync(shotsDir, { recursive: true });

let browser = null;
if (!noShots) {
  const { chromium } = require("/home/ben/projects/mosswick/node_modules/playwright-core");
  browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
}

const data = [];
for (const [folder, title, group] of SKETCHES) {
  const id = idOf(folder);
  const dir = join(root, folder);
  const notesPath = join(dir, "notes.md");
  const raw = existsSync(notesPath) ? readFileSync(notesPath, "utf8") : "";
  // A fork in progress starts as a copy of its source, notes and all: ignore notes that aren't its own,
  // and count it as built only once they are.
  const notes = !raw || raw.startsWith(`# ${id}`) ? raw : "";
  const built = existsSync(join(dir, "index.html")) && (!raw || Boolean(notes));
  const entry = {
    id, folder, title, group, built,
    concept: section(notes, "Concept"),
    judge: section(notes, "Judge"),
    tryIt: section(notes, "Try"),
    shortcuts: section(notes, "Shortcuts"),
    pages: section(notes, "Pages"),
    verdict: VERDICT[id] || null,
    shots: null,
  };
  const desk = join(shotsDir, `${id}-desktop.jpg`);
  const phone = join(shotsDir, `${id}-phone.jpg`);
  if (built && browser && (!only || only.includes(id))) {
    for (const [name, viewport, mobile, out] of [
      ["desktop", { width: 1440, height: 900 }, false, desk],
      ["phone", { width: 412, height: 915 }, true, phone],
    ]) {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
      const preset = PRESET[id]?.[name];
      if (preset) await ctx.addInitScript((kv) => { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); }, preset);
      const page = await ctx.newPage();
      page.on("pageerror", (e) => console.log(`  ERROR ${id} ${name}: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error") console.log(`  ERROR ${id} ${name}: ${m.text()}`); });
      page.on("requestfailed", (r) => console.log(`  ERROR ${id} ${name}: failed ${r.url()}`));
      await page.goto(`http://100.121.146.27:8472/${folder}/${QUERY[id]?.[name] ?? ""}`, { waitUntil: "load" });
      await page.waitForTimeout(WAIT[id] ?? 4000);
      await page.screenshot({ path: out, type: "jpeg", quality: 78 });
      await ctx.close();
      console.log(`shot ${id} ${name}`);
    }
  }
  if (existsSync(desk) && existsSync(phone)) {
    const v = Math.round(statSync(desk).mtimeMs / 1000);
    entry.shots = { desktop: `_shots/${id}-desktop.jpg?v=${v}`, phone: `_shots/${id}-phone.jpg?v=${v}` };
  }
  data.push(entry);
}
// Pop-up concepts (build step 3): one group per project, shot in the workbench's frame (the site's real
// pop-up folder page), open. `00-*` concepts are each project's starting point (r3-06's stand-ins): not rated.
const conceptsFile = join(root, "popups", "concepts.json");
const POP_SIZE = { desktop: [{ width: 1280, height: 800 }, false], phone: [{ width: 412, height: 915 }, true] };
for (const c of existsSync(conceptsFile) ? JSON.parse(readFileSync(conceptsFile, "utf8")) : []) {
  const notes = readFileSync(join(root, "popups", c.id, "notes.md"), "utf8");
  const slug = c.id.replace("/", "--");
  const entry = {
    id: c.id, folder: `popups/${c.id}`, href: `popups/workbench/?c=${c.id}`, title: c.title || c.name,
    group: `POP:${c.project}`, project: c.project, projectName: (readFileSync(join(root, "..", "content", "projects", `${c.project}.yaml`), "utf8").match(/^name: (.+?)\s*(#.*)?$/m) || [])[1] || c.project, built: true, starter: c.name.startsWith("00-"),
    concept: section(notes, "Concept"), judge: section(notes, "Judge"), tryIt: section(notes, "Try"), shortcuts: section(notes, "Shortcuts"), pages: "",
    verdict: VERDICT[c.id] || null, shots: null,
  };
  const out = (n) => join(shotsDir, `pop-${slug}-${n}.jpg`);
  if (browser && (!only || only.includes(c.id))) {
    for (const [name, [viewport, mobile]] of Object.entries(POP_SIZE)) {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => console.log(`  ERROR ${c.id} ${name}: ${e.message}`));
      await page.goto(`http://100.121.146.27:8472/popups/workbench/frame.html?model=${encodeURIComponent(`../${c.id}/model.js`)}&project=${c.project}`, { waitUntil: "load" });
      await page.waitForFunction(() => window.wb?.state?.().pieces > 0, null, { timeout: 60000 }).catch(() => console.log(`  ERROR ${c.id} ${name}: no pop-up`));
      await page.waitForTimeout(1500);
      await page.screenshot({ path: out(name), type: "jpeg", quality: 78 });
      await ctx.close();
      console.log(`shot ${c.id} ${name}`);
    }
  }
  if (existsSync(out("desktop")) && existsSync(out("phone"))) {
    const v = Math.round(statSync(out("desktop")).mtimeMs / 1000);
    entry.shots = { desktop: `_shots/pop-${slug}-desktop.jpg?v=${v}`, phone: `_shots/pop-${slug}-phone.jpg?v=${v}` };
  }
  data.push(entry);
}
// Section concepts (build step 6): the Guestbook's, each the real world with the island taken over
// (npm run guestbook builds them into sections/guestbook/concepts/). Shot landed on the island.
const secDir = join(root, "sections", "guestbook");
const para = (md, label) => (md.match(new RegExp(`\\*\\*${label}\\.\\*\\*\\s*([\\s\\S]*?)(?=\\n\\n)`)) || [])[1]?.trim() || "";
// Ben's verdicts on the concepts, from his pasted reply in docs/sections/guestbook.md ("**✓ Keep (2):**"
// then "- Title — note" lines, after "## Ben's ratings of the six concepts"), matched by title.
const SEC_VERDICT = {};
{
  const f = join(root, "..", "docs", "sections", "guestbook.md");
  const md = existsSync(f) ? readFileSync(f, "utf8") : "";
  const at = md.indexOf("## Ben's ratings of the six concepts");
  let mark = null;
  if (at >= 0) for (const line of md.slice(at).split("\n")) {
    const h = line.match(/^\*\*(★|✓|✗|\?) /); if (h) { mark = MARKS[h[1]] || "maybe"; continue; }
    if (/^## \d/.test(line)) break;
    const m = mark && line.match(/^- (.+?)(?: — (.*))?$/); if (m) SEC_VERDICT[m[1].trim()] = { r: mark, n: (m[2] || "").trim() };
  }
}
for (const id of existsSync(secDir) ? readdirSync(secDir).filter((d) => /^\d\d-/.test(d) && existsSync(join(secDir, d, "notes.md"))).sort() : []) {
  const notes = readFileSync(join(secDir, id, "notes.md"), "utf8");
  const key = `guestbook/${id}`, slug = `sec-guestbook-${id}`;
  const entry = {
    id: key, folder: `sections/guestbook/${id}`, href: `sections/guestbook/concepts/${id}/guestbook/`, title: (notes.match(/^# (.+)$/m) || [])[1] || id,
    group: "SEC:guestbook", built: existsSync(join(secDir, "concepts", id, "guestbook", "index.html")),
    concept: para(notes, "The idea"), judge: para(notes, "Open questions"), tryIt: para(notes, "Signing") || para(notes, "Signing is checking in"), shortcuts: para(notes, "Filling up") || para(notes, "Filling up: annexes") || para(notes, "Filling up: seasons"), pages: "",
    verdict: VERDICT[key] || null, shots: null,
  };
  entry.verdict ||= SEC_VERDICT[entry.title] || null;
  const out = (n) => join(shotsDir, `${slug}-${n}.jpg`);
  if (browser && entry.built && (!only || only.includes(key))) {
    for (const [name, viewport, mobile] of [["desktop", { width: 1440, height: 900 }, false], ["phone", { width: 412, height: 915 }, true]]) {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => console.log(`  ERROR ${key} ${name}: ${e.message}`));
      await page.goto(`http://100.121.146.27:8472/${entry.href}`, { waitUntil: "load" });
      await page.waitForTimeout(9000);
      // the front-desk variants (round 2): shoot the inside, where the book waits on the desk
      if (await page.evaluate(() => { const d = document.querySelector(".fd-door"); d?.click(); return !!d; })) await page.waitForTimeout(5000);
      await page.screenshot({ path: out(name), type: "jpeg", quality: 78 });
      await ctx.close();
      console.log(`shot ${key} ${name}`);
    }
  }
  if (existsSync(out("desktop")) && existsSync(out("phone"))) {
    const v = Math.round(statSync(out("desktop")).mtimeMs / 1000);
    entry.shots = { desktop: `_shots/${slug}-desktop.jpg?v=${v}`, phone: `_shots/${slug}-phone.jpg?v=${v}` };
  }
  data.push(entry);
}
// The About concepts (step 6): each the real world with the About island taken over (npm run about
// builds them into sections/about/concepts/). Their notes use "**Concept:**"-style labels. Shot inside
// (?in opens the room straight away), at noon.
const aboutDir = join(root, "sections", "about");
const label = (md, l) => (md.match(new RegExp(`\\*\\*${l}:\\*\\*\\s*([\\s\\S]*?)(?=\\n\\n|$)`)) || [])[1]?.trim() || "";
for (const id of existsSync(aboutDir) ? readdirSync(aboutDir).filter((d) => /^\d\d-/.test(d) && existsSync(join(aboutDir, d, "notes.md"))).sort() : []) {
  const notes = readFileSync(join(aboutDir, id, "notes.md"), "utf8");
  const key = `about/${id}`, slug = `sec-about-${id}`;
  const entry = {
    id: key, folder: `sections/about/${id}`, href: `sections/about/concepts/${id}/about/?in`, title: (notes.match(/^# (.+)$/m) || [])[1] || id,
    group: "SEC:about", built: existsSync(join(aboutDir, "concepts", id, "about", "index.html")),
    concept: label(notes, "Concept"), judge: label(notes, "Judge"), tryIt: label(notes, "Try"), shortcuts: label(notes, "Shortcuts"), pages: "",
    verdict: VERDICT[key] || null, shots: null,
  };
  const out = (n) => join(shotsDir, `${slug}-${n}.jpg`);
  if (browser && entry.built && (!only || only.includes(key))) {
    for (const [name, viewport, mobile] of [["desktop", { width: 1440, height: 900 }, false], ["phone", { width: 412, height: 915 }, true]]) {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => console.log(`  ERROR ${key} ${name}: ${e.message}`));
      await page.goto(`http://100.121.146.27:8472/${entry.href}&amb=noon`, { waitUntil: "load" });
      await page.waitForTimeout(16000);
      await page.screenshot({ path: out(name), type: "jpeg", quality: 78 });
      await ctx.close();
      console.log(`shot ${key} ${name}`);
    }
  }
  if (existsSync(out("desktop")) && existsSync(out("phone"))) {
    const v = Math.round(statSync(out("desktop")).mtimeMs / 1000);
    entry.shots = { desktop: `_shots/${slug}-desktop.jpg?v=${v}`, phone: `_shots/${slug}-phone.jpg?v=${v}` };
  }
  data.push(entry);
}
if (browser) await browser.close();

writeFileSync(join(root, "gallery-data.js"), `// Generated by tools/build-gallery.mjs. Do not edit.\nwindow.GALLERY = ${JSON.stringify(data, null, 1)};\n`);
console.log(`gallery-data.js: ${data.filter((d) => d.built).length}/${data.length} built`);
