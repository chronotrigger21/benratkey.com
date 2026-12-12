// Renders routes to HTML. Shared by the build (tools/prerender.mjs) and the
// dev server (vite-plugin.mjs), so both produce the same pages.

import { layout } from '../../site/pages/layout.mjs';
import { html, render } from './html.mjs';
import { outputFile, routes } from './routes.mjs';

export const ENVS = ['development', 'staging', 'production'];

// ctx: { content, env, build: { sha, builtAt }, bootSrc }
// assetsFor(entry) returns the asset tags for a route's Vite entry. `bootSrc` is
// the URL of site/boot.js, which world routes load first, as a classic script.
export function renderRoute(route, ctx, assetsFor) {
  const routeCtx = { ...ctx, route };
  const page = route.page(routeCtx);
  const boot = route.boot ? html`<script src="${ctx.bootSrc}"></script>\n` : '';
  return render(layout({ page, ctx: routeCtx, assets: html`${boot}${assetsFor(route.entry)}` }));
}

export function renderSite(ctx, assetsFor) {
  return routes(ctx.content, ctx.env).map((route) => ({
    path: route.path,
    file: outputFile(route.path),
    html: renderRoute(route, ctx, assetsFor),
  }));
}

export function robotsTxt(env) {
  // Staging is also behind a password and sends X-Robots-Tag: noindex.
  if (env !== 'production') return 'User-agent: *\nDisallow: /\n';
  return 'User-agent: *\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: https://benratkey.com/sitemap.xml\n';
}

/** sitemap.xml (production only): every page but the admin app and the 404 page. */
export function sitemap(content, pages) {
  const urls = pages.filter((p) => p.path.endsWith('/') && p.path !== '/admin/').map((p) => `  <url><loc>${new URL(p.path, content.site.url).href}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
