#!/usr/bin/env node
// One-off: turns Ghost's JSON export into content/writing/<slug>.md, plus the
// 2023 site's "philadelphia and vibecamp" (never on Ghost). Run once on
// 2026-12-12 (build step 5, docs/build-step-5.md); kept for the record and in
// case a post needs re-importing.
//
//   node tools/import-ghost.mjs <export.json | export.zip> [--force]
//
// The export itself never enters the repo (the repo is public); only the
// published posts do. Drafts and pages are skipped. The words come across
// exactly: Turndown only changes the markup (HTML -> Markdown), and
// test/unit/writing.test.js checks every post, word for word, against its
// Ghost page in archive/2026-ghost/html/ (and Philadelphia against
// archive/2023-courier/).
//
// Images come from archive/2026-ghost/images/ (the originals Ghost served),
// copied into content/writing/<slug>/.
//
// Form labels and series were approved by Ben on 2026-12-12.

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import TurndownService from 'turndown';
import YAML from 'yaml';

const root = join(import.meta.dirname, '..');
const outDir = join(root, 'content', 'writing');
const imagesDir = join(root, 'archive', '2026-ghost', 'images');

const FORMS = {
  'worldview-interview-with-beast': { form: 'Interview', series: 'worldview' },
  'worldview-interview-with-deepfates': { form: 'Interview', series: 'worldview' },
  'an-open-letter-to-jesus-christ': { form: 'Letter' },
  'advice-to-my-past-self': { form: 'Letter' },
  'books-i-read-in-2023': { form: 'Review' },
  'weekly-round-up-01': { form: 'Round up', series: 'roundup' },
  'weekly-round-up-02': { form: 'Round up', series: 'roundup' },
  'weekly-round-up-03': { form: 'Round up', series: 'roundup' },
  'philadelphia-and-vibecamp': { form: 'Dispatch' },
};

const [src, ...flags] = process.argv.slice(2);
if (!src) {
  console.error('usage: node tools/import-ghost.mjs <export.json | export.zip> [--force]');
  process.exit(1);
}
const force = flags.includes('--force');

const json = src.endsWith('.zip') ? execFileSync('unzip', ['-p', src, 'export.json'], { maxBuffer: 64 << 20 }) : readFileSync(src);
const data = JSON.parse(json).db[0].data;
const meta = new Map(data.posts_meta.map((m) => [m.post_id, m]));

const td = new TurndownService({
  headingStyle: 'atx',
  hr: '---',
  bulletListMarker: '-',
  emDelimiter: '*',
  strongDelimiter: '**',
  br: '\\',
});
// Ghost's raw-HTML cards (the book cards in "books I read in 2023") stay HTML,
// without their inline style: <div class="book">.
td.addRule('ghost-html-card', {
  filter: (node) => node.nodeName === 'DIV' && node.getAttribute('data-ghost-card') === 'html',
  replacement: (_content, node) => `\n\n<div class="book">${node.innerHTML.replace(/\s+$/, '')}\n</div>\n\n`,
});
// A captioned image stays a <figure> (Markdown has no captions).
td.addRule('ghost-figure-caption', {
  filter: (node) => node.nodeName === 'FIGURE' && node.querySelector('figcaption'),
  replacement: (_content, node) => {
    const img = node.querySelector('img');
    const cap = node.querySelector('figcaption').innerHTML;
    return `\n\n<figure><img src="${img.getAttribute('src')}" alt="${img.getAttribute('alt') ?? ''}"><figcaption>${cap}</figcaption></figure>\n\n`;
  },
});
// Image cards: just the image (Ghost's srcset and sizes are rebuilt by the build).
td.addRule('ghost-image', {
  filter: 'img',
  replacement: (_content, node) => `![${node.getAttribute('alt') ?? ''}](${node.getAttribute('src')})`,
});

/** Ghost's editor wraps some italics twice (<i><em class="italic" style="…">) and pads spans. */
function tidy(html) {
  return html
    .replace(/<i><em[^>]*>/g, '<em>')
    .replace(/<\/em><\/i>/g, '</em>')
    .replace(/<span style="white-space: ?pre-wrap;?">([\s\S]*?)<\/span>/g, '$1')
    .replace(/<!--kg-card-begin: html-->\s*<div style="text-align:center;">/g, '<div data-ghost-card="html">')
    .replace(/<\/div>\s*<!--kg-card-end: html-->/g, '</div>')
    .replace(/<figure class="[^"]*"/g, '<figure');
}

/** Copies Ghost's images into the post's folder and points the Markdown at them. */
function localImages(text, slug, used) {
  return text.replace(/__GHOST_URL__\/content\/images\/([^)"\s]+)/g, (_m, rel) => local(rel, slug, used));
}
function local(rel, slug, used) {
  const from = join(imagesDir, rel);
  if (!existsSync(from)) throw new Error(`${slug}: no image ${rel} in archive/2026-ghost/images/`);
  const name = basename(rel);
  const prev = used.get(name);
  if (prev && prev !== rel) throw new Error(`${slug}: two different images named ${name}`);
  used.set(name, rel);
  mkdirSync(join(outDir, slug), { recursive: true });
  copyFileSync(from, join(outDir, slug, name));
  return `${slug}/${name}`;
}

/** "2026-05-27T20:53:59.000Z" -> "2026-05-27T13:53:59-07:00" (Ghost's time zone: America/Los_Angeles). */
function laTime(iso) {
  const d = new Date(iso);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'longOffset',
    }).formatToParts(d).map((p) => [p.type, p.value]),
  );
  const off = /GMT([+-]\d{2}:\d{2})/.exec(parts.timeZoneName)[1];
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${off}`;
}

const scalar = (v) => YAML.stringify(v, { lineWidth: 0 }).trimEnd();

function write(slug, fields, body) {
  const file = join(outDir, `${slug}.md`);
  if (existsSync(file) && !force) {
    console.log(`skip ${slug} (exists; --force to overwrite)`);
    return;
  }
  const f = FORMS[slug];
  if (!f) throw new Error(`No form label for ${slug}`);
  const lines = ['---', `title: ${scalar(fields.title)}`, `date: ${fields.date}`, `form: ${f.form}`];
  if (f.series) lines.push(`series: ${f.series}`);
  if (fields.image) lines.push(`image: ${fields.image}`);
  if (fields.caption) lines.push(`caption: ${scalar(fields.caption)}`);
  lines.push(`imported: ${fields.imported}`, '---', '');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(file, `${lines.join('\n')}${body.trim()}\n`);
  console.log(`wrote content/writing/${slug}.md`);
}

for (const p of data.posts) {
  if (p.type !== 'post' || p.status !== 'published') continue;
  const used = new Map();
  const m = meta.get(p.id);
  const body = localImages(td.turndown(tidy(p.html)), p.slug, used);
  const image = p.feature_image ? local(p.feature_image.replace('__GHOST_URL__/content/images/', ''), p.slug, used) : null;
  const caption = m?.feature_image_caption ? td.turndown(tidy(m.feature_image_caption)) : null;
  write(p.slug, { title: p.title, date: laTime(p.published_at), image, caption, imported: 'ghost' }, body);
}

// philadelphia and vibecamp: only on the 2023 site. Its body is everything after the date line.
{
  const page = readFileSync(join(root, 'archive', '2023-courier', 'philadelphia-01.html'), 'utf8');
  const col = /<h1>philadelphia and vibecamp<\/h1>\s*<p><em>Monday, June 12, 2023<\/em><\/p>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/.exec(page);
  if (!col) throw new Error('archive/2023-courier/philadelphia-01.html: post not found');
  const html = col[1].replace(/\s+/g, ' ');
  // The 2023 site gives the day only, so the date has no time.
  write('philadelphia-and-vibecamp', { title: 'philadelphia and vibecamp', date: '2023-06-12', imported: '2023-site' }, td.turndown(html));
}
