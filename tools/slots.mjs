#!/usr/bin/env node
// Lists every copy slot in content/, empty ones first, file by file.
//   npm run slots            all slots
//   npm run slots -- --empty only the empty ones

import { join } from 'node:path';
import { loadContent } from './prerender/content.mjs';

const onlyEmpty = process.argv.includes('--empty');
const content = loadContent(join(import.meta.dirname, '..', 'content'));
const slots = [...content.slots.values()]
  .filter((s) => !onlyEmpty || !s.value)
  .sort((a, b) => a.file.localeCompare(b.file) || Boolean(a.value) - Boolean(b.value) || a.id.localeCompare(b.id));

let file = null;
for (const s of slots) {
  if (s.file !== file) console.log(`\n${(file = s.file)}`);
  const mark = s.value ? '✓' : s.required ? '✗ required' : '· optional';
  console.log(`  ${mark.padEnd(11)} ${s.id}: ${s.prompt}`);
}
const empty = [...content.slots.values()].filter((s) => !s.value);
const required = empty.filter((s) => s.required).length;
console.log(`\n${content.slots.size} slot${content.slots.size === 1 ? '' : 's'}, ${empty.length} empty (${required} required).`);
