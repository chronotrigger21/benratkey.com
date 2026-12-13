// The Gazette at build time: the Morse rules, the front page's columns, the editions, its pages and
// their microformats, the three feeds, the redirects from the old sites, "Connected to", and what
// the world gets for the hand-off.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mf2 } from 'microformats-parser';
import { loadContent } from '../../tools/prerender/content.mjs';
import { buildItems, edition, morseBars, morseCode, morseSvg, packRows, postYears, spanFor, volume } from '../../tools/prerender/gazette.mjs';
import { feeds } from '../../tools/prerender/feeds.mjs';
import { exactRedirects, nginxRedirects, parseNginxRedirects, redirectFor } from '../../tools/prerender/redirects.mjs';
import { renderSite } from '../../tools/prerender/render.mjs';
import { routes } from '../../tools/prerender/routes.mjs';
import { worldData } from '../../tools/prerender/world.mjs';
import { connectedTo, handoffHead } from '../../site/pages/gazette.mjs';
import { formatTelegram, readTelegram } from '../../api/telegram.js';
import { numberTelegrams } from '../../api/telegram-text.js';

const ROOT = join(import.meta.dirname, '../..');
const real = loadContent(join(ROOT, 'content'));
const build = { sha: 'abc1234', builtAt: '2026-12-12T12:00:00Z' };
const site = (content = real, env = 'staging') => renderSite({ content, env, build, bootSrc: '/b.js' }, () => '');
const page = (pages, path) => pages.find((p) => p.path === path)?.html;
const telegram = (sent, text, extra = {}) => readTelegram(`content/wire/2026/${sent.slice(0, 16).replace(':', '')}.md`, formatTelegram({ sent, text, ...extra }));

describe('Morse', () => {
  it('spells labels, letters split by one space and words by two', () => {
    expect(morseCode('Round up')).toBe('.-. --- ..- -. -..  ..- .--.');
    expect(morseCode('sos')).toBe('... --- ...');
    expect(() => morseCode('Q&A')).toThrow(/No Morse for "&"/);
  });
  it('draws r3-02 geometry: dot 3, dash 10, gap 3, letter 9, word 19', () => {
    expect(morseBars('E').bars).toEqual([{ x: 0, w: 3 }]);
    expect(morseBars('T')).toEqual({ bars: [{ x: 0, w: 10 }], width: 10 });
    expect(morseBars('EE').bars.map((b) => b.x)).toEqual([0, 3 + 9]);
    expect(morseBars('E E').bars.map((b) => b.x)).toEqual([0, 3 + 19]);
    expect(morseBars('A').width).toBe(3 + 3 + 10);
  });
  it('is an aria-hidden SVG, sized when asked', () => {
    const svg = morseSvg('Letter', { height: 13 });
    expect(svg).toMatch(/^<svg viewBox="-2 0 \d+ 13" width="\d+" height="13"/);
    expect(svg).toContain('aria-hidden="true"');
    expect(morseSvg('E')).toMatch(/^<svg viewBox="-2 0 7 13" preserveAspectRatio/);
  });
});

describe('the front page', () => {
  const fake = (slug, words, series = null) => ({ slug, words, series, date: { year: 2026 } });
  it('sizes stories by length', () => {
    expect([300, 950, 1500, 3000].map(spanFor)).toEqual([3, 4, 5, 6]);
  });
  it('puts the lead first with its own series beside it, and every row fills 12 columns', () => {
    const posts = [fake('r3', 754, 'roundup'), fake('r2', 778, 'roundup'), fake('a', 1063), fake('b', 872), fake('c', 299), fake('d', 5009, 'worldview')];
    const items = buildItems(posts);
    expect(items.map((i) => i.type)).toEqual(['lead', 'series', 'story', 'story', 'story', 'series']);
    expect(items[1].members.map((p) => p.slug)).toEqual(['r2']);
    const rows = packRows(items);
    for (const row of rows) expect(row.reduce((s, c) => s + c.span, 0)).toBe(12);
  });
  it('pairs short stories two across on a phone', () => {
    const rows = packRows(buildItems([fake('lead', 4000), fake('a', 300), fake('b', 300), fake('c', 300), fake('d', 300)]));
    const shorts = rows.flat().filter((i) => i.type === 'story');
    expect(shorts.filter((i) => i.ph === 'half').length).toBe(shorts.filter((i) => i.ph === 'half right').length);
    expect(shorts.some((i) => i.ph)).toBe(true);
  });
  it('packs the real posts the same way every build', () => {
    const layout = () => packRows(buildItems(real.posts)).map((r) => r.map((c) => `${c.type}:${c.post?.slug ?? c.id}:${c.span}`));
    expect(layout()).toEqual(layout());
    expect(layout().flat()).toHaveLength(buildItems(real.posts).length);
  });
});

describe('editions', () => {
  const posts = real.posts;
  it('counts volumes from the first post’s year', () => {
    expect(postYears(posts)).toEqual([2021, 2022, 2023, 2024, 2026]);
    expect(volume(2021, 2021)).toBe('Vol. I');
    expect(volume(2026, 2021)).toBe('Vol. VI');
  });
  it('makes back issues of the front page as it stood', () => {
    const ed = edition(posts, 2023);
    expect(ed).toMatchObject({ year: 2023, back: true, date: '2023-07-13', no: 5, volume: 'Vol. III' });
    expect(ed.posts.every((p) => p.date.year <= 2023)).toBe(true);
  });
  it('dates today’s paper by its newest post or telegram', () => {
    expect(edition(posts, 2026).date).toBe('2026-06-24');
    const wire = numberTelegrams([telegram('2026-12-11T22:03:41-08:00', 'Hello')]);
    expect(edition(posts, 2026, wire)).toMatchObject({ back: false, date: '2026-12-11', no: 9 });
  });
});

describe('the pages', () => {
  const pages = site();
  it('has a front page, a page per post, the back issues, the Morgue and the Wire', () => {
    const paths = routes(real).map((r) => r.path).filter((p) => p.startsWith('/writing/'));
    expect(paths).toEqual([
      '/writing/',
      '/writing/issue/2021/',
      '/writing/issue/2022/',
      '/writing/issue/2023/',
      '/writing/issue/2024/',
      ...real.posts.map((p) => p.path),
      '/writing/morgue/',
      '/writing/wire/',
    ]);
  });
  it('gives the Writing island no world page: /writing/ is the Gazette', () => {
    expect(page(pages, '/writing/')).toContain('class="gz gz-front"');
    expect(page(pages, '/writing/')).not.toContain('world-shell');
  });
  it('prints each post whole, with its rail and its neighbours', () => {
    const html = page(pages, '/writing/advice-to-my-past-self/');
    expect(html).toContain('<title>advice to my past self · What Hath God Wrought</title>');
    expect(html).toContain('<meta property="og:type" content="article">');
    expect(html).toContain('<dt>Form</dt><dd>Letter</dd>');
    expect(html).not.toMatch(/<\/dd>\s*0\s*<\/dl>/); // no stray "0" when nothing is connected
    expect(html).toContain('href="/writing/books-i-read-in-2023/"'); // newer
    expect(html).toContain('href="/writing/philadelphia-and-vibecamp/"'); // older
  });
  it('lists every post in the Morgue', () => {
    const html = page(pages, '/writing/morgue/');
    for (const p of real.posts) expect(html).toContain(`href="${p.path}"`);
  });
  it('shows copy slots on staging, and leaves empty ones out in production', () => {
    expect(page(pages, '/writing/')).toContain('data-slot="gazette.signup.heading"');
    const prod = site({ ...real, gazette: { ...real.gazette, signup: { ...real.gazette.signup, buttondown: 'benratkey' } } }, 'production');
    expect(page(prod, '/writing/')).not.toContain('copy-slot');
    expect(page(prod, '/writing/')).toContain('action="https://buttondown.com/api/emails/embed-subscribe/benratkey"');
  });
  it('disables the sign-up until there is a Buttondown username, then posts to it', () => {
    const none = site({ ...real, gazette: { ...real.gazette, signup: { ...real.gazette.signup, buttondown: '' } } });
    expect(page(none, '/writing/')).toMatch(/<button[^>]*disabled[^>]*>Subscribe<\/button>/);
    const html = page(pages, '/writing/');
    expect(html).toContain(`action="https://buttondown.com/api/emails/embed-subscribe/${real.gazette.signup.buttondown}"`);
    expect(html).not.toMatch(/<button[^>]*disabled[^>]*>Subscribe<\/button>/);
  });
});

describe('microformats', () => {
  const pages = site();
  const parse = (path) => mf2(page(pages, path), { baseUrl: `https://benratkey.com${path}` });
  it('makes the front page an h-feed of h-entries', () => {
    const feed = parse('/writing/').items.find((i) => i.type.includes('h-feed'));
    expect(feed.properties.name[0]).toBe('What Hath God Wrought');
    const entries = feed.children.filter((c) => c.type.includes('h-entry'));
    expect(entries.length).toBeGreaterThanOrEqual(real.posts.length);
  });
  it('makes a post an h-entry with an author, a date and its content', () => {
    const entry = parse('/writing/books-i-read-in-2023/').items.find((i) => i.type.includes('h-entry'));
    expect(entry.properties.name[0]).toBe('books I read in 2023');
    expect(entry.properties.url[0]).toBe('https://benratkey.com/writing/books-i-read-in-2023/');
    expect(entry.properties.published[0]).toMatch(/^2024-01-17/);
    expect(entry.properties.author[0].properties.name[0]).toBe('Ben Ratkey');
    expect(entry.properties.content[0].value.length).toBeGreaterThan(1000);
  });
  it('makes each telegram an h-entry', () => {
    const entries = parse('/writing/wire/').items.find((i) => i.type.includes('h-feed')).children;
    expect(entries.length).toBe(real.wire.length);
    expect(entries[0].properties.url[0]).toMatch(/\/writing\/wire\/#t-/);
  });
});

/** Well-formed enough: every tag closes in order, and nothing in it is a stray < or &. */
function wellFormed(xml) {
  const body = xml.replace(/^<\?xml[^>]*\?>\s*/, '');
  const stack = [];
  for (const m of body.matchAll(/<(\/?)([a-zA-Z:]+)([^>]*?)(\/?)>/g)) {
    if (m[4]) continue;
    if (m[1]) { if (stack.pop() !== m[2]) return false; } else stack.push(m[2]);
  }
  const text = body.replace(/<\/?[a-zA-Z:]+[^>]*>/g, '');
  return stack.length === 0 && !/[<>]/.test(text) && !/&(?!amp;|lt;|gt;|quot;|#\d+;|#x[0-9a-f]+;)/i.test(text);
}

describe('feeds', () => {
  const content = { ...real, wire: numberTelegrams([telegram('2026-12-11T22:03:41-08:00', 'A <b>bold</b> claim: https://example.com/x.')]) };
  const all = feeds({ content, env: 'staging' });
  const byPath = Object.fromEntries(all.map((f) => [f.path, f.body]));
  it('writes three well-formed Atom feeds', () => {
    expect(Object.keys(byPath)).toEqual(['/feed.xml', '/writing/feed.xml', '/writing/wire/feed.xml']);
    for (const body of Object.values(byPath)) expect(wellFormed(body)).toBe(true);
  });
  it('puts every post in the writing feed, in full, with absolute links', () => {
    const f = byPath['/writing/feed.xml'];
    expect(f.match(/<entry>/g).length).toBe(real.posts.length);
    expect(f).toContain('<id>https://benratkey.com/writing/advice-to-my-past-self/</id>');
    expect(f).not.toMatch(/(src|href)=&quot;\/(?!\/)/); // no site-relative links left in the content
    expect(f).toContain('https://benratkey.com/writing/weekly-round-up-01/');
  });
  it('escapes a telegram and links its URLs', () => {
    const f = byPath['/writing/wire/feed.xml'];
    expect(f).toContain('<title>Telegram No. 001</title>');
    expect(f).toContain('A &amp;lt;b&amp;gt;bold&amp;lt;/b&amp;gt; claim');
    expect(f).toContain('<updated>2026-12-11T22:03:41-08:00</updated>');
  });
  it('mixes both in the everything feed, newest first', () => {
    const titles = [...byPath['/feed.xml'].matchAll(/<entry>\s*<title>([^<]*)<\/title>/g)].map((m) => m[1]);
    expect(titles[0]).toBe('Telegram No. 001');
    expect(titles[1]).toBe('Weekly round up #03');
    expect(titles.length).toBe(real.posts.length + 1);
  });
  it('is the same every build (no build time in it)', () => {
    expect(feeds({ content, env: 'staging' })).toEqual(all);
  });
});

describe('redirects from the old sites', () => {
  const rules = parseNginxRedirects(nginxRedirects(real.posts));
  const paths = new Set(routes(real).map((r) => r.path));
  const images = new Set(real.posts.flatMap((p) => p.images.flatMap((i) => i.variants.map((v) => v.file))));
  const lands = (to) => paths.has(to) || images.has(to) || ['/writing/feed.xml', '/sitemap.xml'].includes(to);
  it('matches the committed nginx map (npm run redirects)', () => {
    expect(readFileSync(join(ROOT, 'deploy/redirects-benratkey.conf'), 'utf8')).toBe(nginxRedirects(real.posts));
  });
  it('lands every URL Ghost served on a real page', () => {
    const urls = readFileSync(join(ROOT, 'archive/2026-ghost/urls.txt'), 'utf8').split('\n').filter(Boolean);
    for (const u of urls) {
      const path = new URL(u).pathname;
      const to = redirectFor(rules, path) ?? path;
      expect(lands(to), `${path} -> ${to}`).toBe(true);
    }
  });
  it('sends each Ghost post to its new page, with or without the slash, and AMP too', () => {
    expect(redirectFor(rules, '/advice-to-my-past-self/')).toBe('/writing/advice-to-my-past-self/');
    expect(redirectFor(rules, '/advice-to-my-past-self')).toBe('/writing/advice-to-my-past-self/');
    expect(redirectFor(rules, '/advice-to-my-past-self/amp/')).toBe('/writing/advice-to-my-past-self/');
    expect(redirectFor(rules, '/rss/')).toBe('/writing/feed.xml');
    expect(redirectFor(rules, '/tag/books/')).toBe('/writing/');
    expect(redirectFor(rules, '/philadelphia-01.html')).toBe('/writing/philadelphia-and-vibecamp/');
    expect(redirectFor(rules, '/about/')).toBe(null); // the world has its own
  });
  it('sends every Ghost image to a published copy', () => {
    const imgs = exactRedirects(real.posts).filter(([from]) => from.startsWith('/content/images/'));
    expect(imgs.length).toBeGreaterThan(40);
    for (const [, to] of imgs) expect(images.has(to), to).toBe(true);
    const [from] = imgs[0];
    const sized = from.replace('/content/images/', '/content/images/size/w600/');
    expect(redirectFor(rules, sized)).toBe(from);
  });
});

describe('"Connected to"', () => {
  const content = {
    ...real,
    posts: real.posts.map((p, i) => (i === 3 ? { ...p, projects: ['memex'] } : p)),
    wire: numberTelegrams([telegram('2026-12-11T22:03:41-08:00', 'one two three four five six seven eight nine', { projects: ['memex'] })]),
  };
  it('lists the posts and telegrams that name a project, newest first', () => {
    expect(connectedTo({ content, env: 'staging' }, 'memex')).toEqual([
      { kind: 'Telegram', title: 'No. 001: one two three four five six seven eight …', href: '/writing/wire/#t-2026-12-11T2203', date: 'Dec 11, 2026' },
      { kind: 'Review', title: 'books I read in 2023', href: '/writing/books-i-read-in-2023/', date: 'Jan 17, 2024' },
    ]);
    expect(connectedTo({ content, env: 'staging' }, 'monoco')).toEqual([]);
  });
  it('shows them in the Notes tab of the plain page, and the world gets them', () => {
    const pages = site(content);
    expect(page(pages, '/projects/memex/notes/')).toContain('<h3>In the Gazette</h3>');
    expect(page(pages, '/projects/monoco/notes/')).not.toContain('In the Gazette');
    expect(page(pages, '/writing/books-i-read-in-2023/')).toContain('<dt>Connected to</dt><dd><a href="/projects/memex/">Memex</a></dd>');
    const memex = worldData(content, 'staging').projects.find((p) => p.slug === 'memex');
    expect(memex.connected).toHaveLength(2);
  });
});

describe('the hand-off', () => {
  const data = worldData(real, 'staging');
  it('sends the Writing island to the Gazette, listing the newest posts', () => {
    expect(data.islands.writing.page).toBe('/writing/');
    expect(data.islands.writing.items.map((i) => i.href)).toEqual(real.posts.slice(0, 5).map((p) => p.path));
    expect(data.islands.about.page).toBeUndefined();
  });
  it('gives the world the same top bar and nameplate the Gazette prints', () => {
    const head = handoffHead({ content: real, env: 'staging' });
    expect(data.gazette).toEqual(head);
    const front = page(site(), '/writing/');
    expect(front).toContain(head.topbar.trim());
    expect(front).toContain(head.nameplate.trim());
  });
});
