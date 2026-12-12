#!/usr/bin/env node
// Writes deploy/redirects-benratkey.conf (the old sites' URLs -> the new ones) from
// tools/prerender/redirects.mjs. Run after adding or renaming an imported post.
//
//   npm run redirects

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadContent } from './prerender/content.mjs';
import { nginxRedirects } from './prerender/redirects.mjs';

const root = join(import.meta.dirname, '..');
const out = join(root, 'deploy', 'redirects-benratkey.conf');
writeFileSync(out, nginxRedirects(loadContent(join(root, 'content')).posts));
console.log('wrote deploy/redirects-benratkey.conf');
