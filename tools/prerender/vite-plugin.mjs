// Dev server: renders the same pages as the build, on request, through
// Vite's module runner so edits to templates and content show on reload.

import { join } from 'node:path';

const here = import.meta.dirname;

export function prerenderDev() {
  return {
    name: 'benratkey-prerender-dev',
    apply: 'serve',
    configureServer(server) {
      const contentDir = join(here, '..', '..', 'content');
      server.watcher.add(contentDir);
      server.watcher.on('change', (file) => {
        if (file.startsWith(contentDir)) server.ws.send({ type: 'full-reload' });
      });

      // Runs after Vite's own middlewares, so source files and /@vite/* win.
      return () => {
        server.middlewares.use(async (req, res, next) => {
          if (req.method !== 'GET' && req.method !== 'HEAD') return next();
          const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
          try {
            const runner = server.environments.ssr.runner;
            const { loadContent } = await runner.import(join(here, 'content.mjs'));
            const { routes, matchRoute } = await runner.import(join(here, 'routes.mjs'));
            const { renderRoute } = await runner.import(join(here, 'render.mjs'));
            const { devAssets } = await runner.import(join(here, 'assets.mjs'));

            const content = loadContent(contentDir);
            const list = routes(content);
            let route = matchRoute(list, urlPath);
            let status = 200;
            if (route && urlPath !== route.path) {
              // Like nginx: /writing -> /writing/
              res.writeHead(301, { Location: route.path }).end();
              return;
            }
            if (!route) {
              route = list.find((r) => r.path === '/404.html');
              status = 404;
            }
            const ctx = { content, env: 'development', build: { sha: 'dev', builtAt: new Date().toISOString() } };
            const page = await server.transformIndexHtml(req.url, renderRoute(route, ctx, devAssets));
            res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' }).end(page);
          } catch (e) {
            next(e);
          }
        });
      };
    },
  };
}
