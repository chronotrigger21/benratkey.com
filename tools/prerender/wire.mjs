// The Wire at build time: every telegram in content/wire/<year>/, checked, charged and numbered
// (api/telegram.js does the work, so the build counts exactly as the admin app and the API do).
//
// A bad file stops the build, in every environment: a broken front matter, a file name that
// doesn't match `sent`, a charge over the limit, or a project that doesn't exist. The admin app
// can't write such a file, so this catches hand edits.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { numberTelegrams, readTelegram } from '../../api/telegram.js';

/** content/wire/** as telegrams, newest first, each with `no` and `charge`. */
export function loadWire(contentDir, projects = {}) {
  const dir = join(contentDir, 'wire');
  if (!existsSync(dir)) return [];
  const list = [];
  const errors = [];
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || e.name === '.gitkeep') continue;
    const path = `content/${relative(contentDir, join(e.parentPath, e.name)).split(sep).join('/')}`;
    try {
      const t = readTelegram(path, readFileSync(join(e.parentPath, e.name), 'utf8'));
      const unknown = t.projects.filter((p) => !(p in projects));
      if (unknown.length) throw new Error(`${path}: no such project: ${unknown.join(', ')}.`);
      list.push(t);
    } catch (err) {
      errors.push(err.message);
    }
  }
  if (errors.length) throw new Error(`The Wire has ${errors.length} bad telegram file(s):\n  ${errors.sort().join('\n  ')}`);
  return numberTelegrams(list);
}
