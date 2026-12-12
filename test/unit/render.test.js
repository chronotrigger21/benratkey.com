import { describe, expect, it } from 'vitest';
import { prodAssets } from '../../tools/prerender/assets.mjs';
import { join } from 'node:path';
import { loadContent, parseContent } from '../../tools/prerender/content.mjs';
import { html, raw, render } from '../../tools/prerender/html.mjs';
import { renderSite, robotsTxt } from '../../tools/prerender/render.mjs';
import { matchRoute, outputFile, routes } from '../../tools/prerender/routes.mjs';
import { slot } from '../../site/pages/slot.mjs';

// The real content/, with site.yaml swapped for a test one.
const real = loadContent(join(import.meta.dirname, '../../content'));
function content(description = '') {
  const { data, slots } = parseContent(
    `title: Ben Ratkey\nurl: https://benratkey.com\ndescription: ${JSON.stringify(description)}  # required · One sentence\n`,
    'site',
  );
  return { ...real, site: data, slots: new Map([...real.slots, ...slots]) };
}
const build = { sha: '0123456789abcdef', builtAt: '2026-12-11T12:00:00Z' };
const bootSrc = '/assets/boot-x.js';
const assets = () => raw('<script type="module" src="/assets/x.js"></script>');

describe('html', () => {
  it('escapes interpolations but not nested html or raw()', () => {
    const name = '<b>"Ben" & co</b>';
    expect(render(html`<p title="${name}">${name}</p>`)).toBe(
      '<p title="&lt;b&gt;&quot;Ben&quot; &amp; co&lt;/b&gt;">&lt;b&gt;&quot;Ben&quot; &amp; co&lt;/b&gt;</p>',
    );
    expect(render(html`<div>${html`<i>${'a'}</i>`}${raw('<br>')}</div>`)).toBe('<div><i>a</i><br></div>');
  });
  it('joins arrays and drops null, undefined and false', () => {
    expect(render(html`${['a', 'b']}${null}${undefined}${false}${0}`)).toBe('ab0');
  });
});

describe('routes', () => {
  it('maps paths to files', () => {
    expect(outputFile('/')).toBe('index.html');
    expect(outputFile('/writing/')).toBe('writing/index.html');
    expect(outputFile('/projects/memex/story/')).toBe('projects/memex/story/index.html');
    expect(outputFile('/404.html')).toBe('404.html');
  });
  it('rejects paths that are not clean directories', () => {
    expect(() => outputFile('writing/')).toThrow();
    expect(() => outputFile('/writing')).toThrow();
    expect(() => outputFile('/a/../b/')).toThrow();
    expect(() => outputFile('/a//b/')).toThrow();
  });
  it('has unique paths, each with a page and an entry', () => {
    const list = routes(content());
    expect(new Set(list.map((r) => r.path)).size).toBe(list.length);
    for (const r of list) {
      expect(typeof r.page).toBe('function');
      expect(r.entry).toMatch(/^entries\/.+\.js$/);
    }
  });
  it('matches a directory path with or without its slash', () => {
    const list = [{ path: '/' }, { path: '/writing/' }];
    expect(matchRoute(list, '/writing/').path).toBe('/writing/');
    expect(matchRoute(list, '/writing').path).toBe('/writing/');
    expect(matchRoute(list, '/nope/')).toBeUndefined();
  });
});

describe('slots', () => {
  it('shows a dashed box for an empty slot on staging', () => {
    const out = render(slot({ content: content(), env: 'staging' }, 'site.description'));
    expect(out).toContain('class="copy-slot');
    expect(out).toContain('One sentence');
  });
  it('shows nothing for an empty slot in production', () => {
    expect(render(slot({ content: content(), env: 'production' }, 'site.description'))).toBe('');
  });
  it("renders Ben's words, escaped, when filled", () => {
    const out = render(slot({ content: content('Paper & <moss>'), env: 'production' }, 'site.description'));
    expect(out).toBe('<p class="">Paper &amp; &lt;moss&gt;</p>');
  });
  it('throws for an unknown slot', () => {
    expect(() => slot({ content: content(), env: 'staging' }, 'site.nope')).toThrow(/site\.nope/);
  });
});

describe('renderSite', () => {
  it('marks staging pages noindex and production pages not', () => {
    const staging = renderSite({ content: content(), env: 'staging', build, bootSrc }, assets);
    const prod = renderSite({ content: content('A papercraft world.'), env: 'production', build, bootSrc }, assets);
    for (const p of staging) expect(p.html).toContain('<meta name="robots" content="noindex, nofollow">');
    for (const p of prod) if (p.path !== '/admin/') expect(p.html).not.toContain('noindex');
  });
  it('never indexes the admin app, and gives it no canonical URL', () => {
    const prod = renderSite({ content: content('A papercraft world.'), env: 'production', build, bootSrc }, assets);
    const admin = prod.find((p) => p.path === '/admin/');
    expect(admin.html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(admin.html).not.toContain('rel="canonical"');
    expect(admin.html).toContain('<link rel="manifest" href="/admin/manifest.webmanifest">');
  });
  it('gives the home page a canonical URL and the 404 none', () => {
    const pages = renderSite({ content: content(), env: 'staging', build, bootSrc }, assets);
    const home = pages.find((p) => p.path === '/');
    const missing = pages.find((p) => p.path === '/404.html');
    expect(home.html).toContain('<link rel="canonical" href="https://benratkey.com/">');
    expect(missing.html).not.toContain('rel="canonical"');
  });
  it('uses the description slot for link previews once filled', () => {
    const [home] = renderSite({ content: content('A papercraft world.'), env: 'production', build, bootSrc }, assets);
    expect(home.html).toContain('<meta name="description" content="A papercraft world.">');
    expect(home.html).toContain('<meta property="og:description" content="A papercraft world.">');
  });
  it('loads the boot script on world pages only', () => {
    const pages = renderSite({ content: content(), env: 'staging', build, bootSrc }, assets);
    expect(pages.find((p) => p.path === '/projects/memex/').html).toContain('<script src="/assets/boot-x.js"></script>');
    expect(pages.find((p) => p.path === '/404.html').html).not.toContain('boot-x');
  });
  it('gives every world page its shell and its plain page', () => {
    for (const p of renderSite({ content: content(), env: 'staging', build, bootSrc }, assets)) {
      if (['/404.html', '/admin/'].includes(p.path) || p.path.startsWith('/writing/')) continue; // the Gazette is its own site
      expect(p.html).toContain('<div class="world-shell">');
      expect(p.html).toContain('<div id="plain" class="plain">');
    }
  });
  it('titles project tabs after the project and the tab', () => {
    const pages = renderSite({ content: content(), env: 'staging', build, bootSrc }, assets);
    expect(pages.find((p) => p.path === '/projects/hard-17/how-its-built/').html).toContain('<title>Hard 17: How it’s built · Ben Ratkey</title>');
    expect(pages.find((p) => p.path === '/about/').html).toContain('<title>About · Ben Ratkey</title>');
  });
  it('shows the build stamp on staging only', () => {
    const [stg] = renderSite({ content: content(), env: 'staging', build, bootSrc }, assets);
    const [prod] = renderSite({ content: content('x'), env: 'production', build, bootSrc }, assets);
    expect(stg.html).toContain('0123456');
    expect(prod.html).not.toContain('build-stamp');
  });
});

describe('prodAssets', () => {
  const manifest = {
    'entries/world.js': { file: 'assets/world-A.js', isEntry: true, imports: ['_shared-B.js'], css: ['assets/world-C.css'] },
    '_shared-B.js': { file: 'assets/shared-B.js', css: ['assets/shared-D.css'] },
  };
  it('links the entry, its CSS and its imports’ CSS, and preloads imports', () => {
    const out = render(prodAssets(manifest, 'entries/world.js'));
    expect(out).toContain('<link rel="stylesheet" href="/assets/world-C.css">');
    expect(out).toContain('<link rel="stylesheet" href="/assets/shared-D.css">');
    expect(out).toContain('<link rel="modulepreload" href="/assets/shared-B.js">');
    expect(out).toContain('<script type="module" src="/assets/world-A.js"></script>');
  });
  it('throws for a missing entry', () => {
    expect(() => prodAssets(manifest, 'entries/nope.js')).toThrow();
  });
});

describe('robotsTxt', () => {
  it('blocks everything off production', () => {
    expect(robotsTxt('staging')).toBe('User-agent: *\nDisallow: /\n');
    expect(robotsTxt('production')).not.toContain('Disallow: /\n');
  });
});
