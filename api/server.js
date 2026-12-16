// Starts the API. Settings come from the environment, or from the file named by BR_ENV_FILE
// (KEY=value lines; on the VPS, /var/www/benratkey-api/<env>/shared/.env, readable only by ubuntu).
//
//   BR_ENV               development | staging | production
//   PORT                 default 8787; listens on 127.0.0.1 only (nginx passes /api/ through)
//   BR_DB                SQLite file (default ./benratkey.db)
//   BR_ORIGINS           comma-separated origins allowed to POST/PUT, e.g. https://next.benratkey.com
//   ADMIN_PASSWORD_HASH  from `node api/hash-password.js`
//   IP_SALT              any long random string (login rate limits store hashed addresses)
//   CONTENT_SOURCE       github (default) | local (dev: reads and writes ../content on disk,
//                        or $CONTENT_ROOT/content)
//   GITHUB_TOKEN         fine-grained token: this repo only, Contents read and write
//   GITHUB_REPO          default chronotrigger21/benratkey.com
//   COPY_BRANCH          where Copy and Telegram saves commit (default reboot until launch)
//   NTFY_TOPIC           the Guestbook's push topic (no push when unset); NTFY_SERVER (default
//                        https://ntfy.sh), NTFY_TOKEN (optional access token)
//   SITE_URL             the site's address for the push's tap (default: the first of BR_ORIGINS)

import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { createApp } from './app.js';
import { ntfy } from './guestbook.js';
import { openDb } from './db.js';
import { githubSource, localSource, missingSource } from './source.js';

if (process.env.BR_ENV_FILE) {
  for (const line of readFileSync(process.env.BR_ENV_FILE, 'utf8').split('\n')) {
    const m = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
}
const env = process.env;
const ENV = env.BR_ENV || 'development';
const dev = ENV === 'development';
const need = (k) => { if (!env[k]) throw new Error(`Set ${k}.`); return env[k]; };

const source = env.CONTENT_SOURCE === 'local'
  ? localSource(env.CONTENT_ROOT || join(import.meta.dirname, '..'))
  : env.GITHUB_TOKEN
    ? githubSource({ token: env.GITHUB_TOKEN, repo: env.GITHUB_REPO || 'chronotrigger21/benratkey.com', branch: env.COPY_BRANCH || 'reboot' })
    : missingSource('GITHUB_TOKEN');

// In dev, with no hash set, the password is "local-dev-password" (the API listens on 127.0.0.1 only).
const passwordHash = env.ADMIN_PASSWORD_HASH || (dev ? await (await import('./auth.js')).hashPassword('local-dev-password') : '');

const log = (msg) => console.log(`${new Date().toISOString()} ${msg}`);
const origins = (env.BR_ORIGINS || (dev ? 'http://localhost:5173,http://masamune:5173,http://100.121.146.27:5173' : '')).split(',').map((s) => s.trim()).filter(Boolean);
const app = createApp({
  db: openDb(env.BR_DB || 'benratkey.db'),
  source,
  config: {
    env: ENV,
    origins,
    secureCookies: !dev,
    trustProxy: !dev,
    passwordHash,
    ipSalt: dev ? 'dev' : need('IP_SALT'),
  },
  log,
  notify: ntfy({ server: env.NTFY_SERVER || 'https://ntfy.sh', topic: env.NTFY_TOPIC, token: env.NTFY_TOKEN, site: env.SITE_URL || origins[0] || 'http://masamune:5173' }, { log }),
});

const port = Number(env.PORT || 8787);
createServer(app).listen(port, '127.0.0.1', () => console.log(`benratkey api (${ENV}, ${source.name}) on 127.0.0.1:${port}`));
