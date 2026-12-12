// The three Atom feeds (build plan, "Subscriptions"), full text:
//   /feed.xml               everything: posts and telegrams
//   /writing/feed.xml       posts (Buttondown can read this one to email each new post)
//   /writing/wire/feed.xml  telegrams (and this one for a weekly Wire digest)
// Drafts never appear. Every date comes from the content, never the build's clock, so a rebuild
// with nothing new writes the same bytes.

import { linkParts, pad3 } from '../../api/telegram-text.js';
import { slotText } from '../../site/pages/slot.mjs';

const xml = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** A post's date as an RFC 3339 time (a day alone becomes noon UTC). */
const postTime = (p) => (p.date.hasTime ? p.date.stamp : `${p.date.day}T12:00:00Z`);

/** Root-relative src and href made absolute, so feed readers find images and links. */
export function absolutize(html, base) {
  return html.replace(/\b(src|href)="(\/[^"]*)"/g, (_m, a, path) => `${a}="${new URL(path, base).href}"`)
    .replace(/\bsrcset="([^"]*)"/g, (_m, set) => `srcset="${set.split(',').map((c) => {
      const [u, w] = c.trim().split(/\s+/);
      return `${u.startsWith('/') ? new URL(u, base).href : u}${w ? ` ${w}` : ''}`;
    }).join(', ')}"`);
}

/** A telegram's text as feed HTML: paragraphs, line breaks, bare links made links. */
export function telegramHtml(text) {
  return text.split(/\n\n+/).map((para) => `<p>${para.split('\n').map((line) => linkParts(line).map((p) => (p.url ? `<a href="${xml(p.url)}">${xml(p.url)}</a>` : xml(p.text))).join('')).join('<br>')}</p>`).join('');
}

function postEntry(p, base) {
  const url = new URL(p.path, base).href;
  const lead = p.image ? `<figure><img src="${new URL(p.image.variants.at(-1).file, base).href}" alt="${xml(p.image.alt)}">${p.image.caption ? `<figcaption>${p.image.caption}</figcaption>` : ''}</figure>` : '';
  return {
    time: postTime(p),
    xml: `  <entry>
    <title>${xml(p.title)}</title>
    <link rel="alternate" type="text/html" href="${url}"/>
    <id>${url}</id>
    <published>${postTime(p)}</published>
    <updated>${postTime(p)}</updated>
    <category term="${xml(p.form)}"/>
    <summary>${xml(p.excerpt)}</summary>
    <content type="html">${xml(absolutize(lead + p.html, base))}</content>
  </entry>`,
  };
}

function telegramEntry(t, base) {
  const url = new URL(`/writing/wire/#t-${t.slug}`, base).href;
  return {
    time: t.sent,
    xml: `  <entry>
    <title>Telegram No. ${pad3(t.no)}</title>
    <link rel="alternate" type="text/html" href="${url}"/>
    <id>${url}</id>
    <published>${t.sent}</published>
    <updated>${t.edited ?? t.sent}</updated>
    <category term="Telegram"/>
    <content type="html">${xml(telegramHtml(t.text))}</content>
  </entry>`,
  };
}

function feed({ title, subtitle, path, alternate, entries, site }) {
  const base = site.url;
  const sorted = entries.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
  const updated = sorted[0]?.time ?? '2026-01-01T00:00:00Z';
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${xml(title)}</title>
${subtitle ? `  <subtitle>${xml(subtitle)}</subtitle>\n` : ''}  <link rel="self" type="application/atom+xml" href="${new URL(path, base).href}"/>
  <link rel="alternate" type="text/html" href="${new URL(alternate, base).href}"/>
  <id>${new URL(path, base).href}</id>
  <updated>${updated}</updated>
  <author><name>${xml(site.title)}</name><uri>${base}</uri></author>
${sorted.map((e) => e.xml).join('\n')}
</feed>
`;
}

/** The three feeds as [{ path, file, body }]. */
export function feeds(ctx) {
  const { site, gazette } = ctx.content;
  const base = site.url;
  const posts = (ctx.content.posts ?? []).filter((p) => !p.draft);
  const wire = ctx.content.wire ?? [];
  const desc = slotText(ctx, 'gazette.description');
  const wireDesc = slotText(ctx, 'gazette.wire.description');
  const P = () => posts.map((p) => postEntry(p, base));
  const T = () => wire.map((t) => telegramEntry(t, base));
  return [
    { path: '/feed.xml', title: `${site.title}: everything`, subtitle: slotText(ctx, 'site.description'), alternate: '/', entries: [...P(), ...T()] },
    { path: '/writing/feed.xml', title: gazette.title, subtitle: desc, alternate: '/writing/', entries: P() },
    { path: '/writing/wire/feed.xml', title: `The Wire · ${gazette.title}`, subtitle: wireDesc, alternate: '/writing/wire/', entries: T() },
  ].map((f) => ({ path: f.path, file: f.path.slice(1), body: feed({ ...f, site }) }));
}
