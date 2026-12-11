#!/usr/bin/env node
// The seed contact sheet (build step 2, decision 5 of docs/build-plan.md): the
// same Projects mainland on many seeds, at several project counts, on phone and
// desktop, so Ben can pick the seed that goes into content/world.yaml.
//
// It screenshots the built site (dist/) at the overview, in fixed noon light,
// using the world's dev hooks (?seed=, ?n=; staging builds only), then writes
// sketches/seeds/index.html, served at http://masamune:8472/seeds/.
//
//   npm run build
//   . ~/.local/share/ms-playwright/env.sh
//   PW_CHROMIUM_PATH=$(find ~/.local/share/ms-playwright -path '*/chrome-headless-shell' | sort -V | tail -1) \
//     node tools/seed-sheet.mjs [--seeds 7,42,...] [--counts 10,18,30] [--port 4320]

import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const root = join(import.meta.dirname, '..');
const outDir = join(root, 'sketches', 'seeds');
const args = process.argv.slice(2);
const opt = (name, dflt) => (args.includes(name) ? args[args.indexOf(name) + 1] : dflt);
const seeds = opt('--seeds', '7,42,3,8,11,19,64,101,256,777,1234,2026').split(',').map(Number);
const counts = opt('--counts', '10,18,30').split(',').map(Number);
const port = Number(opt('--port', 4320));
const base = `http://localhost:${port}`;

const build = JSON.parse(readFileSync(join(root, 'dist', 'build.json'), 'utf8'));
if (build.env === 'production') throw new Error('dist/ is a production build: the ?seed and ?n hooks are off. Run `npm run build` (staging).');

const DEVICES = [
  { id: 'desktop', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  { id: 'phone', viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];

const server = spawn(process.execPath, [join(root, 'tools', 'serve-dist.mjs'), String(port)], { stdio: 'ignore' });
process.on('exit', () => server.kill());
for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(`${base}/build.json`)).ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 100));
}

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
mkdirSync(join(outDir, 'shots'), { recursive: true });
const rows = [];
for (const seed of seeds) {
  const row = { seed, shots: {}, info: {} };
  for (const dev of DEVICES) {
    const ctx = await browser.newContext({ ...dev, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    for (const n of counts) {
      await page.goto(`${base}/?seed=${seed}&n=${n}&amb=noon`);
      await page.waitForFunction((n) => window.__ml?.()?.count === n, n, { timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1200);
      const file = `s${seed}-n${n}-${dev.id}.jpg`;
      await page.screenshot({ path: join(outDir, 'shots', file), type: 'jpeg', quality: 82 });
      row.shots[`${n}-${dev.id}`] = file;
      row.info[n] = await page.evaluate(() => {
        const m = window.__ml();
        return { lands: m.lands, capacity: m.capacity, kinds: m.kinds };
      });
      console.log(`seed ${seed} · ${n} projects · ${dev.id}${errors.length ? ` · ERRORS: ${errors.join(' | ')}` : ''}`);
    }
    await ctx.close();
  }
  rows.push(row);
}
await browser.close();
server.kill();

writeFileSync(join(outDir, 'index.html'), page({ rows, counts, build }));
console.log(`wrote sketches/seeds/index.html (${rows.length} seeds)`);

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

function page({ rows, counts, build }) {
  const real = build.paths.filter((p) => /^\/projects\/[^/]+\/$/.test(p)).length;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Seed contact sheet · the Projects mainland</title>
<style>
  @font-face { font-family: "Space Grotesk"; src: url("../r3-01-world/fonts/space-grotesk-latin-wght-normal.woff2") format("woff2-variations"); font-weight: 300 700; }
  :root { --parchment: #efe6d2; --deep: #e2d5b8; --kraft: #c9a878; --forest: #2f3b26; --olive: #6f7446; --oxblood: #7a2e28; --ink: #2a2a22; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--parchment); color: var(--ink); font: 15px/1.45 "Space Grotesk", system-ui, sans-serif; }
  header { max-width: 980px; padding: 24px 18px 8px; }
  h1 { margin: 0 0 6px; font-size: 1.6rem; color: var(--forest); }
  header p { margin: 0 0 8px; max-width: 60em; }
  .bar { position: sticky; top: 0; z-index: 5; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; padding: 10px 18px; background: var(--deep); box-shadow: 0 1px 0 var(--kraft); }
  .bar label { display: flex; gap: 6px; align-items: center; }
  .bar button { font: inherit; padding: 6px 12px; border: 0; border-radius: 4px; background: var(--forest); color: var(--parchment); cursor: pointer; }
  .bar output { color: var(--olive); }
  section { padding: 18px; border-bottom: 1px dashed var(--kraft); scroll-margin-top: 56px; }
  section h2 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; margin: 0 0 10px; font-size: 1.25rem; color: var(--forest); }
  section h2 small { font-size: 0.8rem; font-weight: 400; color: var(--olive); }
  .marks { display: inline-flex; gap: 4px; }
  .marks button { font: inherit; min-width: 40px; padding: 3px 10px; border: 1px solid var(--kraft); border-radius: 99px; background: transparent; cursor: pointer; }
  .marks button[aria-pressed="true"] { background: var(--oxblood); border-color: var(--oxblood); color: var(--parchment); }
  .grid { display: grid; gap: 10px; }
  .grid.desktop { grid-template-columns: repeat(${counts.length}, minmax(0, 1fr)); }
  .grid.phone { grid-template-columns: repeat(${counts.length}, minmax(0, 180px)); margin-top: 10px; }
  figure { margin: 0; }
  figure img { display: block; width: 100%; height: auto; border-radius: 3px; box-shadow: 0 6px 16px -10px rgba(40, 30, 15, 0.5); }
  figcaption { font-size: 0.78rem; color: var(--olive); margin-top: 3px; }
  body.hide-phone .phone, body.hide-desktop .desktop { display: none; }
  @media (max-width: 700px) { .grid.desktop { grid-template-columns: 1fr; } .grid.phone { grid-template-columns: repeat(${counts.length}, minmax(0, 1fr)); } }
</style>
</head>
<body>
<header>
  <h1>Seed contact sheet</h1>
  <p>The Projects mainland on ${rows.length} seeds. Each row is one seed at ${counts.join(', ')} projects (the first ${real} are the real ones; the rest are imagined workshops), on desktop and phone. The island has one shape on every device now, so the phone and desktop shots show the same land framed two ways. Fixed noon light; the overview, as a visitor first sees it. Tap an image to open it full size.</p>
  <p>Mark the one you want ★, and any others worth a second look ✓, then Copy picks. The chosen seed goes into <code>content/world.yaml</code>. Built from ${esc(build.sha.slice(0, 7))} on ${esc(build.builtAt.slice(0, 10))}.</p>
</header>
<div class="bar">
  <label><input type="checkbox" id="desk" checked> desktop</label>
  <label><input type="checkbox" id="phone" checked> phone</label>
  <button type="button" id="copy">Copy picks</button>
  <output id="said"></output>
</div>
${rows
  .map(
    (r) => `<section id="seed-${r.seed}" data-seed="${r.seed}">
  <h2>Seed ${r.seed}
    <span class="marks"><button type="button" data-mark="★" aria-pressed="false">★</button><button type="button" data-mark="✓" aria-pressed="false">✓</button><button type="button" data-mark="✗" aria-pressed="false">✗</button></span>
    <small>${counts.map((n) => `${n}: ${r.info[n].lands} pieces of land, ${r.info[n].capacity} plots${r.info[n].kinds.length ? ` (${r.info[n].kinds.join(', ')})` : ''}`).join(' · ')}</small>
  </h2>
  <div class="grid desktop">${counts.map((n) => `<figure><a href="shots/${r.shots[`${n}-desktop`]}"><img src="shots/${r.shots[`${n}-desktop`]}" alt="Seed ${r.seed}, ${n} projects, desktop" loading="lazy" width="1440" height="900"></a><figcaption>${n} projects · desktop</figcaption></figure>`).join('')}</div>
  <div class="grid phone">${counts.map((n) => `<figure><a href="shots/${r.shots[`${n}-phone`]}"><img src="shots/${r.shots[`${n}-phone`]}" alt="Seed ${r.seed}, ${n} projects, phone" loading="lazy" width="824" height="1830"></a><figcaption>${n} · phone</figcaption></figure>`).join('')}</div>
</section>`,
  )
  .join('\n')}
<script>
  const KEY = 'seed-sheet:marks';
  let marks = {};
  try { marks = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  const paint = () => document.querySelectorAll('section[data-seed]').forEach((s) => s.querySelectorAll('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(marks[s.dataset.seed] === b.dataset.mark))));
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mark]');
    if (!b) return;
    const seed = b.closest('section').dataset.seed;
    if (b.dataset.mark === '★') for (const k of Object.keys(marks)) if (marks[k] === '★') delete marks[k];
    marks[seed] = marks[seed] === b.dataset.mark ? undefined : b.dataset.mark;
    if (!marks[seed]) delete marks[seed];
    localStorage.setItem(KEY, JSON.stringify(marks));
    paint();
  });
  document.getElementById('copy').addEventListener('click', async () => {
    const order = ['★', '✓', '✗'];
    const lines = Object.entries(marks).sort((a, b) => order.indexOf(a[1]) - order.indexOf(b[1])).map(([s, m]) => m + ' seed ' + s);
    const text = 'Seed contact sheet picks:\\n' + (lines.join('\\n') || '(none marked)');
    try { await navigator.clipboard.writeText(text); document.getElementById('said').textContent = 'Copied'; }
    catch (e) { prompt('Copy this:', text); }
  });
  document.getElementById('desk').addEventListener('change', (e) => document.body.classList.toggle('hide-desktop', !e.target.checked));
  document.getElementById('phone').addEventListener('change', (e) => document.body.classList.toggle('hide-phone', !e.target.checked));
  paint();
</script>
</body>
</html>
`;
}
