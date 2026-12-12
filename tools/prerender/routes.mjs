// Every path on the site, each prerendered to its own HTML file.
// A route is { path, entry, page, boot? }: `entry` is the Vite entry (relative
// to site/) whose JS and CSS the page loads, `page(ctx)` returns
// { title, description, body }, and `boot` adds site/boot.js to <head> (the
// world's paths need it before first paint).

import { adminPage } from '../../site/pages/admin.mjs';
import { notFoundPage } from '../../site/pages/not-found.mjs';
import { frontPage, issuePage, morguePage, postPage, visiblePosts, wirePage } from '../../site/pages/gazette.mjs';
import { postYears } from './gazette.mjs';
import { islandPage, overviewPage, projectPage } from '../../site/pages/world.mjs';
import { TABS, islandIds, projectList } from './world.mjs';

const WORLD = { entry: 'entries/world.js', boot: true, world: true };

const GAZETTE = { entry: 'entries/gazette.js', gazette: true };

// `env` decides which posts exist: drafts on staging and in dev, never in production.
export function routes(content, env = 'staging') {
  const list = [{ path: '/', ...WORLD, page: overviewPage }];
  // An island with a `page:` of its own (Writing: /writing/, the Gazette) has no world path; the world hands off to it.
  for (const id of islandIds(content)) if (!content.world.islands[id].page) list.push({ path: `/${id}/`, ...WORLD, page: islandPage(id) });
  for (const p of projectList(content)) {
    for (const t of TABS) {
      list.push({ path: `/projects/${p.slug}/${t.path ? `${t.path}/` : ''}`, ...WORLD, page: projectPage(p.slug, t) });
    }
  }
  // The Gazette (r3-02): the front page, back issues, the posts, the Morgue and the Wire.
  const posts = visiblePosts({ content, env });
  const years = postYears(posts);
  list.push({ path: '/writing/', ...GAZETTE, page: frontPage });
  for (const y of years.slice(0, -1)) list.push({ path: `/writing/issue/${y}/`, ...GAZETTE, page: issuePage(y) });
  for (const p of posts) list.push({ path: p.path, ...GAZETTE, page: postPage(p.slug) });
  list.push({ path: '/writing/morgue/', ...GAZETTE, page: morguePage });
  list.push({ path: '/writing/wire/', ...GAZETTE, page: wirePage });
  // The admin app: logged in, never indexed (robots.txt disallows it too).
  list.push({ path: '/admin/', entry: 'entries/admin.js', page: adminPage });
  // nginx serves this for any path that has no file (error_page 404).
  list.push({ path: '/404.html', entry: 'entries/plain.js', page: notFoundPage, status: 404 });
  return list;
}

// "/" -> "index.html", "/writing/" -> "writing/index.html", "/404.html" -> "404.html".
export function outputFile(path) {
  if (!path.startsWith('/')) throw new Error(`Route "${path}" must start with /`);
  if (path.endsWith('.html')) return path.slice(1);
  if (!path.endsWith('/')) throw new Error(`Route "${path}" must end with / or .html`);
  if (path.includes('//') || /(^|\/)\.\.?(\/|$)/.test(path)) throw new Error(`Bad route "${path}"`);
  return `${path.slice(1)}index.html`;
}

// The route that serves a request path in dev (mirrors nginx's try_files).
export function matchRoute(list, urlPath) {
  return list.find((r) => r.path === urlPath || (urlPath === r.path.slice(0, -1) && r.path.endsWith('/')));
}
