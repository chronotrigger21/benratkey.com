#!/usr/bin/env node
// The Guestbook's knick-knack models and their bench (step 6; docs/sections/guestbook.md, phase 1).
//
//   npm run knickbench            check every model, then build the bench into
//                                 sketches/sections/guestbook/bench/
//   npm run knickbench -- --check only check the models
//
// A model is sketches/sections/guestbook/knick-knacks/<round>/<id>.js: a default export with no
// imports (site/world/knicks/kit.js describes the format). Rounds are kept forever: a new round is
// a new folder. The bench: http://masamune:8472/sections/guestbook/bench/
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { local, defaults } from '../site/world/knicks/kit.js';
import { MATS } from '../site/world/palette.js';
import { loadContent } from './prerender/content.mjs';
import { html } from './prerender/html.mjs';
import { renderRoute } from './prerender/render.mjs';
import { routes } from './prerender/routes.mjs';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'sketches', 'sections', 'guestbook', 'knick-knacks');
const checkOnly = process.argv.includes('--check');
const MAX_FACES = 260; // a piece is a few dozen faces; the island may hold hundreds of them
const MAX_INN_FACES = 900; // the inn is one building, the island's centrepiece

let bad = 0, total = 0;
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
/** Check one model file: no imports, the fields, every option value builds with known stocks. */
async function check(folder, f, label, ids, { inn = false } = {}) {
  try {
    const src = readFileSync(join(folder, f), 'utf8');
    if (/^\s*import\s/m.test(src)) throw new Error('imports something: everything comes in through k');
    const m = (await import(pathToFileURL(join(folder, f)).href)).default;
    for (const k of ['id', 'name', inn ? 'kind' : 'group', 'build']) if (!m[k]) throw new Error(`no ${k}`);
    if (`${m.id}.js` !== f) throw new Error(`id "${m.id}" doesn't match the file name`);
    if (ids.has(m.id)) throw new Error('duplicate id');
    ids.add(m.id);
    for (const w of m.where || ['land']) if (!['land', 'beach', 'water'].includes(w)) throw new Error(`where: "${w}"`);
    const combos = [defaults(m)];
    for (const opt of m.options || []) for (const v of opt.values) combos.push({ ...defaults(m), [opt.id]: opt.type === 'choice' ? v[0] : v });
    let faces = 0, top = 0, r = 0;
    for (const o of combos) {
      const p = local(m, o);
      const n = p.meshes.reduce((a, x) => a + x.faces.length, 0);
      faces = Math.max(faces, n); top = Math.max(top, p.top); r = Math.max(r, p.r);
      for (const x of p.meshes) for (const fc of x.faces) {
        if (!MATS[fc.mat]) throw new Error(`unknown card stock "${fc.mat}"`);
        if (fc.p.some((pt) => pt.length !== 3 || pt.some((v) => !Number.isFinite(v)))) throw new Error('a bad point');
      }
      for (const opt of m.options || []) if (opt.type === 'colour') for (const v of opt.values) if (!MATS[v]) throw new Error(`option ${opt.id}: unknown stock "${v}"`);
    }
    if (faces > (inn ? MAX_INN_FACES : MAX_FACES)) throw new Error(`${faces} faces (max ${inn ? MAX_INN_FACES : MAX_FACES})`);
    total++;
    console.log(`  ${label.padEnd(22)} ${m.name.padEnd(28)} ${String(faces).padStart(3)} faces · ${top.toFixed(1)} tall · r ${r.toFixed(1)}`);
  } catch (e) {
    console.error(`✗ ${label}: ${e.message}`);
    bad++;
  }
}
for (const round of readdirSync(dir).filter((d) => /^r\d+$/.test(d) && isDir(join(dir, d))).sort()) {
  const ids = new Set();
  for (const f of readdirSync(join(dir, round)).filter((f) => f.endsWith('.js')).sort()) await check(join(dir, round), f, `${round}/${f}`, ids);
}
// the inn designs
const innDir = join(root, 'sketches', 'sections', 'guestbook', 'inns');
if (isDir(innDir)) {
  const ids = new Set();
  for (const f of readdirSync(innDir).filter((f) => f.endsWith('.js')).sort()) await check(innDir, f, `inns/${f}`, ids, { inn: true });
}
if (bad) { console.error(`${bad} model(s) failed`); process.exit(1); }
console.log(`${total} models OK`);
if (checkOnly) process.exit(0);

// The island view's pages: the real world page for /guestbook/ (and / for the overview), rendered as
// the site's build would, with the world's entry swapped for the bench's island.js and boot.js
// inlined. <html data-base> lets the router run under the bench's path. Generated, not committed.
const islandDir = join(root, 'tools', 'knickbench', 'island');
const content = loadContent(join(root, 'content'));
const all = routes(content, 'staging');
const boot = readFileSync(join(root, 'site', 'boot.js'), 'utf8');
const ctx = { content, env: 'staging', build: { sha: 'knickbench', builtAt: new Date().toISOString() }, bootSrc: '@BOOT@' };
for (const [path, out, up] of [['/', '', '../'], ['/guestbook/', 'guestbook', '../../']]) {
  const route = all.find((r) => r.path === path);
  let page = renderRoute(route, ctx, () => html`<script type="module" src="${up}island.js"></script>`);
  page = page
    .replace('<script src="@BOOT@"></script>', () => `<script>\n${boot}</script>`)
    .replace(/<html([^>]*)>/, (m, a) => `<html${a} data-base="/sections/guestbook/bench/island/">`)
    .replace(/<title>[^<]*<\/title>/, '<title>On the island · Knick-knack bench</title>')
    .replace(/<link rel="(icon|alternate|canonical)"[^>]*>\n?/g, '');
  mkdirSync(join(islandDir, out), { recursive: true });
  writeFileSync(join(islandDir, out, 'index.html'), page);
}

const r = spawnSync(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', join(root, 'tools', 'knickbench', 'vite.config.js')], { stdio: 'inherit', cwd: root });
if (r.status) process.exit(r.status);
console.log('built sketches/sections/guestbook/bench/ · http://masamune:8472/sections/guestbook/bench/ (and island/)');
