#!/usr/bin/env node
// The pop-up concepts and their workbench (build step 3; docs/build-plan.md "Projects and pop-ups").
//
//   npm run workbench            check every concept, write sketches/popups/concepts.json, build the
//                                workbench into sketches/popups/workbench/
//   npm run workbench -- --check only check the concepts (no build)
//
// A concept is a folder sketches/popups/<project>/<nn-name>/ with:
//   model.js   export default function model(k) { ... } (no imports; the kit is site/world/popup/parts.js)
//   notes.md   "# <project>/<nn-name> · <Title>", then the same sections as a sketch's notes
// Concepts are kept forever: a new idea is a new folder. The workbench is served with the gallery:
// http://masamune:8472/popups/workbench/?c=<project>/<nn-name>
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { KIT } from '../site/world/popup/parts.js';
import { loadContent } from './prerender/content.mjs';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'sketches', 'popups');
const checkOnly = process.argv.includes('--check');
const slugs = new Set(Object.keys(loadContent(join(root, 'content')).projects ?? {}));

const concepts = [];
let bad = 0;
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
for (const project of readdirSync(dir).filter((d) => !d.startsWith('_') && d !== 'workbench' && isDir(join(dir, d))).sort()) {
  if (!slugs.has(project)) console.warn(`! sketches/popups/${project}/: no content/projects/${project}.yaml`);
  for (const name of readdirSync(join(dir, project)).filter((d) => /^\d\d-[a-z0-9-]+$/.test(d)).sort()) {
    const id = `${project}/${name}`;
    const folder = join(dir, project, name);
    if (!existsSync(join(folder, 'model.js'))) { console.warn(`! ${id}: no model.js`); bad++; continue; }
    const notes = existsSync(join(folder, 'notes.md')) ? readFileSync(join(folder, 'notes.md'), 'utf8') : '';
    const title = (notes.match(/^# \S+ · (.+)$/m) || [])[1] || '';
    try {
      const src = readFileSync(join(folder, 'model.js'), 'utf8');
      if (/^\s*import\s/m.test(src)) throw new Error('model.js imports something: everything comes in through k');
      const m = (await import(pathToFileURL(join(folder, 'model.js')).href)).default(KIT);
      if (!Array.isArray(m.pieces)) throw new Error('no pieces');
      concepts.push({ id, project, name, title, pieces: m.pieces.length });
      console.log(`  ${id}${title ? ` · ${title}` : ''} (${m.pieces.length} pieces)`);
    } catch (e) {
      console.error(`✗ ${id}: ${e.message}`);
      bad++;
    }
  }
}
if (bad) { console.error(`${bad} concept(s) failed`); process.exit(1); }
if (checkOnly) process.exit(0);

writeFileSync(join(dir, 'concepts.json'), JSON.stringify(concepts, null, 1) + '\n');
console.log(`wrote sketches/popups/concepts.json (${concepts.length} concepts)`);
const r = spawnSync(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', join(root, 'tools', 'workbench', 'vite.config.js')], { stdio: 'inherit', cwd: root });
if (r.status) process.exit(r.status);
console.log('built sketches/popups/workbench/ · http://masamune:8472/popups/workbench/');
