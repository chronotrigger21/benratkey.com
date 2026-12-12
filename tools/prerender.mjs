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
import { feeds } from './prerender/feeds.mjs';
import { writeImages } from './prerender/images.mjs';
import { renderSite, robotsTxt, sitemap } from './prerender/render.mjs';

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
  if (!content.gazette?.signup?.buttondown?.trim()) {
    console.error('Production build stopped: no Buttondown username in content/gazette.yaml (signup.buttondown), so the email sign-up can’t send.');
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
for (const f of feeds({ content, env })) writeFileSync(join(dist, f.file), f.body);
const fresh = await writeImages(content.posts.filter((p) => env !== 'production' || !p.draft), dist);
writeFileSync(join(dist, 'robots.txt'), robotsTxt(env));
if (env === 'production') writeFileSync(join(dist, 'sitemap.xml'), sitemap(content, pages));
// build.json lets CI (and Ben) check which commit is live. On staging it's the
// one path outside basic auth.
writeFileSync(
  join(dist, 'build.json'),
  `${JSON.stringify({ ...build, env, telegrams: content.wire.length, posts: content.posts.length, paths: pages.map((p) => p.path) }, null, 2)}\n`,
);
// The manifest is only for this script; don't publish it.
rmSync(join(dist, '.vite'), { recursive: true, force: true });

console.log(`prerendered ${pages.length} page(s) and 3 feeds for ${env} at ${build.sha.slice(0, 7)} (${fresh} image copies made)`);

function gitSha() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}
