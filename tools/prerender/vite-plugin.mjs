// Two plugins:
//   prerenderDev   dev server: renders the same pages as the build, on request,
//                  through Vite's module runner so edits to templates and content
//                  show on reload.
//   worldData      `virtual:world-data`, the world's data from content/ (with the
//                  mainland grown from the project list), in dev and in the build.

import { join } from 'node:path';

const here = import.meta.dirname;
const contentDir = join(here, '..', '..', 'content');
const VIRTUAL = 'virtual:world-data';
const RESOLVED = `\0${VIRTUAL}`;

export function worldData() {
  let env = 'staging';
  let server = null;
  return {
    name: 'benratkey-world-data',
    configResolved(config) {
      env = config.command === 'serve' ? 'development' : (process.env.SITE_ENV ?? 'staging');
    },
    configureServer(s) {
      server = s;
      // content/ changed: the data is stale (prerenderDev reloads the page)
      s.watcher.on('change', (file) => {
        if (!file.startsWith(contentDir)) return;
        const graph = s.environments.client.moduleGraph;
        const mod = graph.getModuleById(RESOLVED);
        if (mod) graph.invalidateModule(mod);
      });
    },
    resolveId(id) {
      if (id === VIRTUAL) return RESOLVED;
    },
    async load(id) {
      if (id !== RESOLVED) return;
      // In dev, load through the module runner so edits to grow.js take effect.
      const load = (f) => (server ? server.environments.ssr.runner.import(join(here, f)) : import(join(here, f)));
      const { loadContent } = await load('content.mjs');
      const { worldData: data } = await load('world.mjs');
      return `export default ${JSON.stringify(data(loadContent(contentDir), env))};`;
    },
  };
}

export function prerenderDev() {
  return {
    name: 'benratkey-prerender-dev',
    apply: 'serve',
    configureServer(server) {
      server.watcher.add(contentDir);
      const reload = (file) => {
        if (!file.startsWith(contentDir)) return;
        // A telegram shows only on the Wire's page: reload just that one, so a send from the
        // admin app (local mode writes content/wire/) doesn't reload the admin app under it.
        if (file.startsWith(join(contentDir, 'wire'))) server.ws.send({ type: 'full-reload', path: '/writing/wire/index.html' });
        else server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('change', reload);
      server.watcher.on('add', reload);
      server.watcher.on('unlink', reload);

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
            // The feeds and the posts' image copies, made on request (the build writes them to dist/).
            if (urlPath.endsWith('.xml')) {
              const { feeds } = await runner.import(join(here, 'feeds.mjs'));
              const f = feeds({ content, env: 'development' }).find((x) => x.path === urlPath);
              if (f) return void res.writeHead(200, { 'Content-Type': 'application/atom+xml; charset=utf-8' }).end(f.body);
            }
            if (urlPath.startsWith('/writing/') && urlPath.endsWith('.webp')) {
              const { imageJobs, imageCopy } = await runner.import(join(here, 'images.mjs'));
              const job = imageJobs(content.posts).find((j) => j.url === urlPath);
              if (job) return void res.writeHead(200, { 'Content-Type': 'image/webp' }).end(await imageCopy(job.from, job.width));
            }
            const list = routes(content, 'development');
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
            const ctx = { content, env: 'development', build: { sha: 'dev', builtAt: new Date().toISOString() }, bootSrc: '/boot.js' };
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
