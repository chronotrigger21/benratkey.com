#!/usr/bin/env node
// The Guestbook's phase 2 concepts (step 6; docs/sections/guestbook.md): each one is the real world
// with the Guestbook island taken over by a concept in sketches/sections/guestbook/<nn-name>/
// (concept.js and notes.md; the shared layer is ../_shared/). This writes each concept's world
// pages (its overview and /guestbook/), renders as the site's build would, with the world's entry
// swapped for the concept, then builds them all into sketches/sections/guestbook/concepts/,
// served with the gallery: http://masamune:8472/sections/guestbook/concepts/
//
//   npm run guestbook
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadContent } from './prerender/content.mjs';
import { html } from './prerender/html.mjs';
import { renderRoute } from './prerender/render.mjs';
import { routes } from './prerender/routes.mjs';

const root = join(import.meta.dirname, '..');
const src = join(root, 'sketches', 'sections', 'guestbook');
const pages = join(root, 'tools', 'guestbook', 'pages');
const concepts = readdirSync(src).filter((d) => /^(\d\d-|[a-z]+-study$)/.test(d) && existsSync(join(src, d, 'concept.js'))).sort();
if (!concepts.length) { console.error('no concepts in sketches/sections/guestbook/'); process.exit(1); }

const content = loadContent(join(root, 'content'));
const all = routes(content, 'staging');
const boot = readFileSync(join(root, 'site', 'boot.js'), 'utf8');
const ctx = { content, env: 'staging', build: { sha: 'guestbook', builtAt: new Date().toISOString() }, bootSrc: '@BOOT@' };
rmSync(pages, { recursive: true, force: true });
const inputs = {};
const names = {};
for (const c of concepts) {
  const notes = existsSync(join(src, c, 'notes.md')) ? readFileSync(join(src, c, 'notes.md'), 'utf8') : '';
  names[c] = (notes.match(/^# (.+)$/m) || [])[1] || c;
  mkdirSync(join(pages, c), { recursive: true });
  writeFileSync(join(pages, c, 'entry.js'), `import '../../../../sketches/sections/guestbook/${c}/concept.js';\n`);
  for (const [path, out, up] of [['/', '', './'], ['/guestbook/', 'guestbook', '../']]) {
    const route = all.find((r) => r.path === path);
    let page = renderRoute(route, ctx, () => html`<script type="module" src="${up}entry.js"></script>`);
    page = page
      .replace('<script src="@BOOT@"></script>', () => `<script>\n${boot}</script>`)
      .replace(/<html([^>]*)>/, (m, a) => `<html${a} data-base="/sections/guestbook/concepts/${c}/">`)
      .replace(/<title>[^<]*<\/title>/, `<title>${names[c].replace(/&/g, '&amp;')} · Guestbook concept</title>`)
      .replace(/<link rel="(icon|alternate|canonical)"[^>]*>\n?/g, '');
    mkdirSync(join(pages, c, out), { recursive: true });
    writeFileSync(join(pages, c, out, 'index.html'), page);
    inputs[`${c}${out ? '-' + out : ''}`] = join(pages, c, out, 'index.html');
  }
}
// the index: one line per concept
writeFileSync(join(pages, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Guestbook concepts · phase 2</title><meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="./index.css"></head>
<body><main><p class="k">benratkey.com · step 6 · the Guestbook, phase 2</p><h1>Guestbook concepts</h1>
<p>Each is the real world with the Guestbook island taken over. Tap the island to start. The visitors are invented (demo only), and nothing you sign is saved: it stays in this browser as a pencil outline.</p>
${[['The mix: 08’s lobby with 09’s book (Ben’s pick, 2026-12-15)', (c) => +c.slice(0, 2) >= 10], ['Round 2: going in to the front desk (rated 2026-12-15)', (c) => +c.slice(0, 2) >= 7 && +c.slice(0, 2) <= 9], ['The fill study', (c) => /study$/.test(c)], ['Round 1 (rated 2026-12-13: 04 and 05 kept)', (c) => +c.slice(0, 2) <= 6]]
  .map(([h, f]) => [h, concepts.filter(f)]).filter(([, l]) => l.length)
  .map(([h, l]) => `<h2>${h}</h2><ol>${l.map((c) => `<li><a href="./${c}/guestbook/">${names[c]}</a> <small>${c}</small></li>`).join('')}</ol>`).join('\n')}
<p class="s">Switches on every page: <code>?fill=0|8|40|150</code> · <code>?inn=</code> · <code>?amb=night</code> · <code>?mode=dev</code>. The <a href="../bench/">knick-knack bench</a>.</p></main></body></html>
`);
writeFileSync(join(pages, 'index.css'), `body{margin:0;background:#efe6d2;color:#2a2a22;font:16px/1.5 system-ui,sans-serif}main{max-width:40rem;margin:0 auto;padding:2rem 1.2rem}
.k{font-size:.75rem;letter-spacing:.12em;text-transform:uppercase;color:#7a7356}h1{margin:.2em 0 .6em}h2{font-size:1.05rem;margin:1.4em 0 .2em}ol{padding-left:1.4em}li{margin:.4em 0}
a{color:#7a2e28}small{color:#7a7356;margin-left:.4em}.s{font-size:.85rem;color:#5d5a44}code{font-size:.85em}
`);
inputs.index = join(pages, 'index.html');
writeFileSync(join(pages, 'inputs.json'), JSON.stringify(inputs));

const r = spawnSync(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', join(root, 'tools', 'guestbook', 'vite.config.js')], { stdio: 'inherit', cwd: root });
if (r.status) process.exit(r.status);
console.log(`built ${concepts.length} concept(s) into sketches/sections/guestbook/concepts/ · http://masamune:8472/sections/guestbook/concepts/`);
