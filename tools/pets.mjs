#!/usr/bin/env node
// The About pets and their bench (step 6; docs/sections/about.md, phase 1).
//
//   npm run petbench            check every model, then build the bench into
//                               sketches/sections/about/bench/
//   npm run petbench -- --check only check the models
//
// A pet is sketches/sections/about/pets/<round>/<id>.js: a default export with no imports, in the
// knick-knack format (site/world/knicks/kit.js) plus time: build(k, o, t) may move the pet with t
// (seconds), and the bench rebuilds it every frame while it moves (as eggs.js does in the world).
//   export default { id, name, coat, options: [{ id: 'pose', type: 'choice', values: [...] }, ...],
//                    moves: { <pose>: 'what moves' }, build(k, o, t) { return { meshes }; } }
// Rounds are kept forever: a new round is a new folder. The bench: http://masamune:8472/sections/about/bench/
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { local, defaults } from '../site/world/knicks/kit.js';
import { MATS } from '../site/world/palette.js';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'sketches', 'sections', 'about', 'pets');
const checkOnly = process.argv.includes('--check');
const MAX_FACES = 1200; // a pet is drawn close up in the study, but it's still one small sprite

let bad = 0, total = 0;
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
for (const round of readdirSync(dir).filter((d) => /^r\d+$/.test(d) && isDir(join(dir, d))).sort()) {
  const ids = new Set();
  for (const f of readdirSync(join(dir, round)).filter((f) => f.endsWith('.js')).sort()) {
    const label = `${round}/${f}`;
    try {
      const src = readFileSync(join(dir, round, f), 'utf8');
      if (/^\s*import\s/m.test(src)) throw new Error('imports something: everything comes in through k');
      const m = (await import(pathToFileURL(join(dir, round, f)).href)).default;
      for (const k of ['id', 'name', 'build']) if (!m[k]) throw new Error(`no ${k}`);
      if (`${m.id}.js` !== f) throw new Error(`id "${m.id}" doesn't match the file name`);
      if (ids.has(m.id)) throw new Error('duplicate id');
      ids.add(m.id);
      const pose = (m.options || []).find((o) => o.id === 'pose');
      if (!pose) throw new Error('no pose option');
      // every pose with every other option's values, at rest and moving
      const combos = [];
      for (const [p] of pose.values) {
        combos.push({ ...defaults(m), pose: p });
        for (const opt of m.options) if (opt.id !== 'pose') for (const v of opt.values) combos.push({ ...defaults(m), pose: p, [opt.id]: opt.type === 'choice' ? v[0] : v });
      }
      let faces = 0, top = 0, r = 0;
      for (const o of combos) for (const t of [0, 0.37, 1.9]) {
        const p = local(m, o, t);
        const n = p.meshes.reduce((a, x) => a + x.faces.length, 0);
        faces = Math.max(faces, n); top = Math.max(top, p.top); r = Math.max(r, p.r);
        for (const x of p.meshes) for (const fc of x.faces) {
          if (!MATS[fc.mat]) throw new Error(`unknown card stock "${fc.mat}" (pose ${o.pose})`);
          if (fc.p.some((pt) => pt.length !== 3 || pt.some((v) => !Number.isFinite(v)))) throw new Error(`a bad point (pose ${o.pose}, t ${t})`);
        }
      }
      if (faces > MAX_FACES) throw new Error(`${faces} faces (max ${MAX_FACES})`);
      total++;
      console.log(`  ${label.padEnd(16)} ${m.name.padEnd(10)} ${String(pose.values.length).padStart(2)} poses · up to ${String(faces).padStart(4)} faces · ${top.toFixed(1)} tall · r ${r.toFixed(1)}`);
    } catch (e) {
      console.error(`✗ ${label}: ${e.message}`);
      bad++;
    }
  }
}
if (bad) { console.error(`${bad} model(s) failed`); process.exit(1); }
console.log(`${total} pets OK`);
if (checkOnly) process.exit(0);
const r = spawnSync(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', join(root, 'tools', 'petbench', 'vite.config.js')], { stdio: 'inherit', cwd: root });
if (r.status) process.exit(r.status);
console.log('built sketches/sections/about/bench/ · http://masamune:8472/sections/about/bench/');
