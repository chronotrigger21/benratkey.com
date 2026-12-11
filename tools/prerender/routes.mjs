// Every path on the site, each prerendered to its own HTML file.
// A route is { path, entry, page }: `entry` is the Vite entry (relative to
// site/) whose JS and CSS the page loads, and `page(ctx)` returns
// { title, description, body }.

import { homePage } from '../../site/pages/home.mjs';
import { notFoundPage } from '../../site/pages/not-found.mjs';

export function routes(/* content */) {
  return [
    { path: '/', entry: 'entries/world.js', page: homePage },
    // nginx serves this for any path that has no file (error_page 404).
    { path: '/404.html', entry: 'entries/world.js', page: notFoundPage, status: 404 },
  ];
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
