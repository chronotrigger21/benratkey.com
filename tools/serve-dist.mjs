#!/usr/bin/env node
// Serves dist/ the way deploy/nginx-*.conf does: /x/ -> x/index.html, a
// directory without its slash -> 301, anything else missing -> 404.html with
// status 404. No SPA fallback, so a missing page fails loudly. The old sites'
// URLs redirect as deploy/redirects-benratkey.conf says (production's nginx
// includes that file at launch). Used by `npm run preview` and the Playwright
// smoke test.
//
//   node tools/serve-dist.mjs [port]      (default 4173, all interfaces)

import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { parseNginxRedirects, redirectFor } from './prerender/redirects.mjs';

const dist = join(import.meta.dirname, '..', 'dist');
const port = Number(process.argv[2] ?? process.env.PORT ?? 4173);
const headersConf = readFileSync(join(import.meta.dirname, '..', 'deploy', 'benratkey-security-headers.conf'), 'utf8');
const csp = /add_header Content-Security-Policy "([^"]+)"/.exec(headersConf)?.[1];
if (!csp) throw new Error('No Content-Security-Policy in deploy/benratkey-security-headers.conf');
const redirects = parseNginxRedirects(readFileSync(join(import.meta.dirname, '..', 'deploy', 'redirects-benratkey.conf'), 'utf8'));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/atom+xml; charset=utf-8',
};

function stat(p) {
  try {
    return statSync(p);
  } catch {
    return null;
  }
}

function send(res, status, file) {
  res.writeHead(status, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Content-Security-Policy': csp });
  createReadStream(file).pipe(res);
}

createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  const to = redirectFor(redirects, urlPath);
  if (to) {
    res.writeHead(301, { Location: to }).end();
    return;
  }
  const file = normalize(join(dist, urlPath));
  if (!file.startsWith(dist)) {
    res.writeHead(400).end();
    return;
  }
  const s = stat(file);
  if (s?.isFile()) return send(res, 200, file);
  if (s?.isDirectory()) {
    if (!urlPath.endsWith('/')) {
      res.writeHead(301, { Location: `${urlPath}/` }).end();
      return;
    }
    const index = join(file, 'index.html');
    if (stat(index)?.isFile()) return send(res, 200, index);
  }
  send(res, 404, join(dist, '404.html'));
}).listen(port, () => console.log(`serving dist/ on http://localhost:${port}`));
