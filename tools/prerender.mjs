#!/usr/bin/env node
// Runs after `vite build`: writes one HTML file per route into dist/, plus
// robots.txt and build.json. SITE_ENV picks the target: "staging" (the
// default: copy slots show, noindex) or "production" (refuses empty required
// slots).
//
//   SITE_ENV=production node tools/prerender.mjs

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { emptyRequiredSlots, loadContent } from './prerender/content.mjs';
import { prodAssets } from './prerender/assets.mjs';
import { renderSite, robotsTxt } from './prerender/render.mjs';

const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
const env = process.env.SITE_ENV ?? 'staging';

if (!['staging', 'production'].includes(env)) {
  console.error(`SITE_ENV must be "staging" or "production", not "${env}"`);
  process.exit(1);
}

const content = loadContent(join(root, 'content'));

if (env === 'production') {
  const missing = emptyRequiredSlots(content);
  if (missing.length) {
    console.error(`Production build stopped: ${missing.length} required copy slot(s) are empty.`);
    for (const s of missing) console.error(`  ${s.file}  ${s.id}: ${s.prompt}`);
    console.error('Run `npm run slots` for the full list.');
    process.exit(1);
  }
}

const manifestPath = join(dist, '.vite', 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const build = { sha: gitSha(), builtAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z') };

// site/boot.js runs in <head> before first paint, so it's a classic script, not
// part of Vite's module graph: copy it with a content hash, like Vite's assets.
const boot = readFileSync(join(root, 'site', 'boot.js'));
const bootSrc = `/assets/boot-${createHash('sha256').update(boot).digest('hex').slice(0, 10)}.js`;
mkdirSync(join(dist, 'assets'), { recursive: true });
writeFileSync(join(dist, bootSrc), boot);

const pages = renderSite({ content, env, build, bootSrc }, (entry) => prodAssets(manifest, entry));
for (const page of pages) {
  const out = join(dist, page.file);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, page.html);
}
writeFileSync(join(dist, 'robots.txt'), robotsTxt(env));
// build.json lets CI (and Ben) check which commit is live. On staging it's the
// one path outside basic auth.
writeFileSync(
  join(dist, 'build.json'),
  `${JSON.stringify({ ...build, env, telegrams: content.wire.length, paths: pages.map((p) => p.path) }, null, 2)}\n`,
);
// The manifest is only for this script; don't publish it.
rmSync(join(dist, '.vite'), { recursive: true, force: true });

console.log(`prerendered ${pages.length} page(s) for ${env} at ${build.sha.slice(0, 7)}`);

function gitSha() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}
