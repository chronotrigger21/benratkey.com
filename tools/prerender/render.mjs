// Renders routes to HTML. Shared by the build (tools/prerender.mjs) and the
// dev server (vite-plugin.mjs), so both produce the same pages.

import { layout } from '../../site/pages/layout.mjs';
import { render } from './html.mjs';
import { outputFile, routes } from './routes.mjs';

export const ENVS = ['development', 'staging', 'production'];

// ctx: { content, env, build: { sha, builtAt } }
// assetsFor(entry) returns the asset tags for a route's Vite entry.
export function renderRoute(route, ctx, assetsFor) {
  const routeCtx = { ...ctx, route };
  const page = route.page(routeCtx);
  return render(layout({ page, ctx: routeCtx, assets: assetsFor(route.entry) }));
}

export function renderSite(ctx, assetsFor) {
  return routes(ctx.content).map((route) => ({
    path: route.path,
    file: outputFile(route.path),
    html: renderRoute(route, ctx, assetsFor),
  }));
}

export function robotsTxt(env) {
  // Staging is also behind a password and sends X-Robots-Tag: noindex.
  if (env !== 'production') return 'User-agent: *\nDisallow: /\n';
  return 'User-agent: *\nDisallow: /admin/\nDisallow: /api/\n';
}
