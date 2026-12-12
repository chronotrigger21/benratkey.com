// The Gazette's posts at build time: every content/writing/<slug>.md, checked and rendered.
//
// A post is Markdown with front matter:
//
//   ---
//   title: books I read in 2023
//   date: 2024-01-17T09:00:00-08:00     # or a day alone: 2023-06-12
//   form: Review                         # the form label; the Morse rule spells it
//   series: roundup                      # optional: a key of `series` in content/gazette.yaml
//   image: books-i-read-in-2023/cover.jpg   # optional lead image, relative to content/writing/
//   image_alt: ""                        # optional
//   caption: "*Image credit*"            # optional, Markdown (inline)
//   excerpt: ""                          # optional: Ben's own standfirst; otherwise the opening lines
//   pull: ""                             # optional: a sentence from the post, word for word
//   projects: [mosswick]                 # optional "Connected to" links
//   draft: true                          # optional: staging and dev only
//   imported: ghost                      # where an old post came from (ghost, 2023-site)
//   ---
//
// Images sit in content/writing/<slug>/ and are referenced relative to content/writing/. The
// build publishes them as WebP copies at /writing/<slug>/<name>-<width>.webp (images.mjs).
//
// A bad file stops the build, in every environment, like the Wire.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import MarkdownIt from 'markdown-it';
import YAML from 'yaml';
import { words } from '../../api/telegram-text.js';
import { imageSize } from './image-size.mjs';

const KEYS = ['title', 'date', 'form', 'series', 'image', 'image_alt', 'caption', 'excerpt', 'pull', 'projects', 'draft', 'imported'];
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const STAMP = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?([+-]\d{2}:\d{2}|Z)$/;
const FORM = /^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/;
const RESERVED = new Set(['wire', 'morgue', 'issue', 'feed.xml']);

// The widths the build makes of each image (never wider than the original), and the largest.
export const IMAGE_WIDTHS = [600, 1200];
export const IMAGE_MAX = 1600;

export const md = new MarkdownIt({ html: true, linkify: false, typographer: false });

// ---------- text ----------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…', bull: '•' };

/** Decodes the HTML entities a page might use. */
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** An HTML fragment's text: tags out, entities decoded, every run of space (nbsp too) one space. */
export function htmlText(html) {
  return decodeEntities(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/[\s ]+/g, ' ').trim();
}

// ---------- dates ----------

/** A post's date as { stamp, day: "2024-01-17", year, ms }. A day alone counts as noon UTC for order. */
export function postDate(value, where) {
  const v = String(value ?? '');
  let m = DAY.exec(v);
  if (m) return { stamp: v, day: v, year: Number(m[1]), ms: Date.parse(`${v}T12:00:00Z`), hasTime: false };
  m = STAMP.exec(v);
  if (!m || Number.isNaN(Date.parse(v))) throw new Error(`${where}: \`date\` must be a day (2023-06-12) or a time with its offset (2024-01-17T09:00:00-08:00), not "${v}".`);
  return { stamp: v, day: v.slice(0, 10), year: Number(m[1]), ms: Date.parse(v), hasTime: true };
}

// ---------- images ----------

/** The WebP copies the build makes of one image: [{ width, height, file }], smallest first. */
export function imageVariants(slug, name, size) {
  const top = Math.min(size.width, IMAGE_MAX);
  const widths = [...new Set([...IMAGE_WIDTHS.filter((w) => w < top), top])];
  const base = name.replace(/\.[a-z0-9]+$/i, '');
  return widths.map((w) => ({ width: w, height: Math.round((size.height * w) / size.width), file: `/writing/${slug}/${base}-${w}.webp` }));
}

/** An <img> with srcset, size and lazy loading for one of a post's images. */
function imgTag(img, alt, { eager = false, sizes = '(max-width: 760px) 100vw, 640px' } = {}) {
  const v = img.variants;
  const src = v.filter((x) => x.width <= 1200).at(-1) ?? v[0];
  const big = v.at(-1);
  const srcset = v.length > 1 ? ` srcset="${v.map((x) => `${x.file} ${x.width}w`).join(', ')}" sizes="${sizes}"` : '';
  return `<img src="${src.file}"${srcset} width="${big.width}" height="${big.height}" alt="${escAttr(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
}
const escAttr = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

// ---------- one post ----------

/** Splits a post file into its front matter (YAML) and Markdown body. */
export function splitPost(source, where) {
  const src = String(source).replace(/\r\n?/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(src);
  if (!m) throw new Error(`${where}: a post starts with front matter between two --- lines.`);
  let meta;
  try {
    meta = YAML.parse(m[1]) ?? {};
  } catch (e) {
    throw new Error(`${where}: its front matter isn't valid YAML: ${e.message}`);
  }
  if (typeof meta !== 'object' || Array.isArray(meta)) throw new Error(`${where}: its front matter must be fields.`);
  return { meta, body: m[2] };
}

/**
 * The post's own opening lines: whole sentences from its first run of paragraphs, up to about
 * `max` words. Headings, images and rules before the first paragraph are skipped; the run stops at
 * the next block that isn't a paragraph (a list, a heading, a quote) or at a bare link, so the
 * lines always read straight on.
 */
export function openingLines(body, max = 45) {
  const tokens = md.parse(body, {});
  const paras = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.level !== 0 || t.nesting === -1 || t.type === 'inline') continue;
    const isText = t.type === 'paragraph_open' && tokens[i + 1].children.some((c) => c.type === 'text' && c.content.trim());
    if (!isText) {
      if (paras.length) break;
      continue;
    }
    const text = md.renderer.renderInlineAsText(tokens[i + 1].children, md.options, {}).replace(/\s+/g, ' ').trim();
    if (paras.length && /^https?:\/\/\S+$/.test(text)) break;
    paras.push(text);
    if (paras.join(' ').split(' ').length > max) break;
  }
  const text = paras.join(' ');
  const sentences = text.match(/[^.!?…]+(?:[.!?…]+["'’”)]*|$)\s*/g) ?? [text];
  let out = '';
  for (const s of sentences) {
    if (out && (out + s).trim().split(/\s+/).length > max) break;
    out += s;
  }
  out = out.trim();
  if (out.split(/\s+/).length > max * 1.6) out = `${out.split(/\s+/).slice(0, max).join(' ')}…`;
  return out;
}

/**
 * Reads one post. `ctx` is { contentDir, projects, series }. Returns everything the templates
 * need; throws on anything wrong with the file.
 */
export function readPost(slug, source, ctx) {
  const where = `content/writing/${slug}.md`;
  if (!SLUG.test(slug)) throw new Error(`${where}: the file name must be a slug (a-z, 0-9, dashes).`);
  if (RESERVED.has(slug)) throw new Error(`${where}: "${slug}" is taken by the Gazette's own pages.`);
  const { meta, body } = splitPost(source, where);
  const unknown = Object.keys(meta).filter((k) => !KEYS.includes(k));
  if (unknown.length) throw new Error(`${where}: unknown field${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')} (allowed: ${KEYS.join(', ')}).`);
  if (typeof meta.title !== 'string' || !meta.title.trim()) throw new Error(`${where}: no title.`);
  if (typeof meta.form !== 'string' || !FORM.test(meta.form)) throw new Error(`${where}: \`form\` must be a label of letters, digits and spaces (it's spelled in Morse), not "${meta.form}".`);
  const date = postDate(meta.date, where);
  if (meta.series != null && !(meta.series in (ctx.series ?? {}))) throw new Error(`${where}: no series "${meta.series}" in content/gazette.yaml.`);
  for (const k of ['image_alt', 'caption', 'excerpt', 'pull', 'imported']) {
    if (meta[k] != null && typeof meta[k] !== 'string') throw new Error(`${where}: \`${k}\` must be text.`);
  }
  if (meta.draft != null && typeof meta.draft !== 'boolean') throw new Error(`${where}: \`draft\` must be true or false.`);
  const projects = meta.projects ?? [];
  if (!Array.isArray(projects) || !projects.every((p) => typeof p === 'string')) throw new Error(`${where}: \`projects\` must be a list of project slugs.`);
  const missing = projects.filter((p) => !(p in (ctx.projects ?? {})));
  if (missing.length) throw new Error(`${where}: no such project: ${missing.join(', ')}.`);

  // Images: every one must exist in content/writing/<slug>/.
  const images = new Map();
  const image = (rel) => {
    if (images.has(rel)) return images.get(rel);
    const m = /^([a-z0-9-]+)\/([^/]+\.(?:png|jpe?g|webp|gif))$/i.exec(rel);
    if (!m || m[1] !== slug) throw new Error(`${where}: images go in content/writing/${slug}/ and are written "${slug}/<file>", not "${rel}".`);
    const path = join(ctx.contentDir, 'writing', rel);
    if (!existsSync(path)) throw new Error(`${where}: no image content/writing/${rel}.`);
    const size = imageSize(readFileSync(path));
    if (!size) throw new Error(`${where}: can't read the size of content/writing/${rel}.`);
    const img = { rel, path, ...size, variants: imageVariants(slug, m[2], size) };
    images.set(rel, img);
    return img;
  };

  // The body: Markdown, then every <img> gets its published copies, and an image alone in a
  // paragraph becomes a figure.
  let html = md.render(body);
  html = html.replace(/<img\s+src="([^"]+)"\s+alt="([^"]*)"\s*\/?>/g, (tag, src, alt) => {
    if (/^(https?:)?\/\//.test(src)) throw new Error(`${where}: images must be local, not ${src}.`);
    return imgTag(image(decodeEntities(src)), decodeEntities(alt));
  });
  if (/<img(?![^>]*srcset=|[^>]*\/writing\/)/.test(html)) throw new Error(`${where}: an <img> the build couldn't read (write it as ![alt](${slug}/file.png)).`);
  html = html.replace(/<p>(<img [^>]+>)<\/p>/g, '<figure class="fig">$1</figure>');

  const lead = meta.image ? image(meta.image) : null;
  const text = htmlText(html);
  const pull = meta.pull?.trim() || null;
  if (pull && !text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').includes(pull.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' '))) {
    throw new Error(`${where}: the pull quote isn't in the post word for word: "${pull}".`);
  }
  const excerpt = meta.excerpt?.trim() || null;
  return {
    slug,
    path: `/writing/${slug}/`,
    title: meta.title.trim(),
    date,
    form: meta.form,
    series: meta.series ?? null,
    no: null, // set by loadWriting: the post's number in its series
    draft: meta.draft === true,
    imported: meta.imported ?? null,
    projects: [...new Set(projects)],
    html,
    text,
    words: words(text).length,
    standfirst: excerpt,
    excerpt: excerpt ?? openingLines(body),
    leadExcerpt: excerpt ?? openingLines(body, 90),
    pull,
    image: lead && {
      ...lead,
      alt: meta.image_alt ?? '',
      caption: meta.caption ? md.renderInline(meta.caption) : null,
      tag: (opts) => imgTag(lead, meta.image_alt ?? '', opts),
    },
    images: [...images.values()],
  };
}

// ---------- every post ----------

/**
 * content/writing/*.md as posts, newest first. `env` decides drafts: production leaves them out.
 * Throws one error listing every bad file.
 */
export function loadWriting(contentDir, { projects = {}, series = {}, env = 'staging' } = {}) {
  const dir = join(contentDir, 'writing');
  if (!existsSync(dir)) return [];
  const list = [];
  const errors = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isFile() || !e.name.endsWith('.md')) continue;
    const slug = e.name.slice(0, -3);
    try {
      list.push(readPost(slug, readFileSync(join(dir, e.name), 'utf8'), { contentDir, projects, series }));
    } catch (err) {
      errors.push(err.message);
    }
  }
  if (errors.length) throw new Error(`The Gazette has ${errors.length} bad post file(s):\n  ${errors.sort().join('\n  ')}`);
  const posts = list.filter((p) => env !== 'production' || !p.draft).sort((a, b) => b.date.ms - a.date.ms || a.slug.localeCompare(b.slug));
  // Numbers within a series run in date order, from 1.
  for (const id of Object.keys(series)) {
    posts.filter((p) => p.series === id).reverse().forEach((p, i) => (p.no = i + 1));
  }
  return posts;
}
