// The Gazette's posts (content/writing/, tools/prerender/writing.mjs): the import kept Ben's words
// exactly, and the loader refuses a bad file with a message that says what's wrong.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadContent } from '../../tools/prerender/content.mjs';
import { htmlText, openingLines, postDate, readPost, splitPost, imageVariants } from '../../tools/prerender/writing.mjs';
import { imageSize } from '../../tools/prerender/image-size.mjs';

const ROOT = join(import.meta.dirname, '../..');
const content = loadContent(join(ROOT, 'content'));
const posts = content.posts;
const ctx = { contentDir: join(ROOT, 'content'), projects: content.projects, series: content.gazette.series };
const words = (s) => s.replace(/[\s ]+/g, ' ').trim().split(' ');

describe('the imported posts', () => {
  it('are all here, newest first, with their form labels', () => {
    expect(posts.map((p) => [p.slug, p.form])).toEqual([
      ['weekly-round-up-03', 'Round up'],
      ['weekly-round-up-02', 'Round up'],
      ['weekly-round-up-01', 'Round up'],
      ['books-i-read-in-2023', 'Review'],
      ['advice-to-my-past-self', 'Letter'],
      ['philadelphia-and-vibecamp', 'Dispatch'],
      ['an-open-letter-to-jesus-christ', 'Letter'],
      ['worldview-interview-with-deepfates', 'Interview'],
      ['worldview-interview-with-beast', 'Interview'],
    ]);
    expect(posts.some((p) => p.draft)).toBe(false);
  });

  // Word for word: each post's text against the page Ghost served (archive/2026-ghost/html/), or
  // for Philadelphia, the 2023 site's page (archive/2023-courier/).
  for (const p of posts) {
    it(`keeps every word of "${p.title}"`, () => {
      let ref;
      if (p.imported === 'ghost') {
        const page = readFileSync(join(ROOT, `archive/2026-ghost/html/${p.slug}.html`), 'utf8');
        const i = page.indexOf('<section class="gh-content');
        ref = htmlText(page.slice(page.indexOf('>', i) + 1, page.indexOf('</section>', i)));
      } else {
        expect(p.imported).toBe('2023-site');
        const page = readFileSync(join(ROOT, 'archive/2023-courier/philadelphia-01.html'), 'utf8');
        const start = '<em>Monday, June 12, 2023</em></p>';
        ref = htmlText(page.slice(page.indexOf(start) + start.length, page.lastIndexOf('</div>\n                </div>')));
      }
      expect(words(p.text)).toEqual(words(ref));
    });
  }

  it('keeps the series numbers in date order', () => {
    const no = Object.fromEntries(posts.filter((p) => p.series).map((p) => [p.slug, `${p.series} ${p.no}`]));
    expect(no).toEqual({
      'weekly-round-up-01': 'roundup 1',
      'weekly-round-up-02': 'roundup 2',
      'weekly-round-up-03': 'roundup 3',
      'worldview-interview-with-beast': 'worldview 1',
      'worldview-interview-with-deepfates': 'worldview 2',
    });
  });

  it('keeps the feature images and their credits', () => {
    const r1 = posts.find((p) => p.slug === 'weekly-round-up-01');
    expect(r1.image.caption).toContain('<em>Image Credit: ClaudePlaysPokemon</em>');
    expect(r1.image.caption).toContain('href="https://www.youtube.com/watch?v=fxI8PNMcl10"');
    const r2 = posts.find((p) => p.slug === 'weekly-round-up-02');
    expect(r2.html).toContain('<figcaption>');
    // every image the posts use is a file in content/writing/<slug>/, and the build knows its size
    for (const p of posts) {
      for (const img of p.images) {
        expect(imageSize(readFileSync(img.path))).toEqual({ width: img.width, height: img.height });
        expect(img.variants.at(-1).width).toBe(Math.min(img.width, 1600));
      }
    }
  });

  it('uses no remote images and no Ghost card markup', () => {
    for (const p of posts) {
      expect(p.html).not.toMatch(/<img[^>]+src="https?:/);
      expect(p.html).not.toMatch(/kg-card|kg-image|data-kg/);
    }
  });
});

describe('postDate', () => {
  it('reads a day or a full stamp', () => {
    expect(postDate('2023-06-12', 'x')).toMatchObject({ day: '2023-06-12', year: 2023, hasTime: false });
    expect(postDate('2023-07-13T09:00:00-07:00', 'x')).toMatchObject({ day: '2023-07-13', year: 2023, hasTime: true });
  });
  it('refuses anything else', () => {
    expect(() => postDate('July 13', 'x')).toThrow(/x/);
    expect(() => postDate(undefined, 'x')).toThrow(/x/);
  });
});

describe('openingLines', () => {
  it('takes whole sentences from the first run of paragraphs', () => {
    expect(openingLines('# Head\n\nOne two three. Four five six.\n\nSeven.', 5)).toBe('One two three.');
    expect(openingLines('One. Two.\n\n- a list\n\nAfter the list.', 45)).toBe('One. Two.');
  });
  it('stops at a bare link', () => {
    expect(openingLines('Read these:\n\nhttps://example.com/a\n\nMore.', 45)).toBe('Read these:');
  });
});

describe('imageVariants', () => {
  it('makes 600, 1200 and the original up to 1600, never wider than the original', () => {
    expect(imageVariants('s', 'a.png', { width: 2000, height: 1000 }).map((v) => v.width)).toEqual([600, 1200, 1600]);
    expect(imageVariants('s', 'a.png', { width: 900, height: 450 }).map((v) => v.width)).toEqual([600, 900]);
    expect(imageVariants('s', 'a.png', { width: 400, height: 200 }).map((v) => v.width)).toEqual([400]);
    expect(imageVariants('s', 'photo.jpg', { width: 400, height: 200 })[0].file).toBe('/writing/s/photo-400.webp');
  });
});

describe('readPost refuses a bad file', () => {
  const post = (front, body = 'Text.') => `---\n${front}\n---\n${body}\n`;
  const ok = 'title: T\ndate: 2026-01-01\nform: Letter';
  const bad = (slug, src) => () => readPost(slug, src, ctx);
  it('reads a good one', () => {
    const p = readPost('a-post', post(ok, 'Hello *there*.'), ctx);
    expect(p).toMatchObject({ slug: 'a-post', path: '/writing/a-post/', title: 'T', form: 'Letter', words: 2, excerpt: 'Hello there.' });
  });
  it('names what is wrong', () => {
    expect(() => splitPost('no front matter', 'w')).toThrow(/front matter/);
    expect(bad('Bad_Slug', post(ok))).toThrow(/slug/);
    expect(bad('wire', post(ok))).toThrow(/taken/);
    expect(bad('a', post(`${ok}\nsubtitle: x`))).toThrow(/unknown field: subtitle/);
    expect(bad('a', post('date: 2026-01-01\nform: Letter'))).toThrow(/no title/);
    expect(bad('a', post('title: T\ndate: 2026-01-01\nform: "Le-tter!"'))).toThrow(/Morse/);
    expect(bad('a', post(`${ok}\nseries: nope`))).toThrow(/no series "nope"/);
    expect(bad('a', post(`${ok}\nprojects: [nope]`))).toThrow(/no such project: nope/);
    expect(bad('a', post(`${ok}\ndraft: maybe`))).toThrow(/true or false/);
    expect(bad('a', post(`${ok}\npull: words not in it`))).toThrow(/pull quote/);
    expect(bad('a', post(ok, '![x](a/missing.png)'))).toThrow(/no image content\/writing\/a\/missing\.png/);
    expect(bad('a', post(ok, '![x](https://example.com/x.png)'))).toThrow(/images must be local/);
    expect(bad('a', post(ok, '![x](other/x.png)'))).toThrow(/images go in content\/writing\/a\//);
    expect(bad('a', post(ok, '<img src="x.png">'))).toThrow(/couldn't read/);
  });
  it('takes a pull quote that is in the post word for word', () => {
    expect(readPost('a', post(`${ok}\npull: "it’s here"`, 'Yes, it\'s here.'), ctx).pull).toBe('it’s here');
  });
});
