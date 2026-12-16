// Writes api/guestbook-pieces.json: what the API needs to check a signature's knick-knack (its id,
// where it can stand, and each option's allowed values), from site/world/guestbook/pieces/. The API
// ships on its own (api/ only), so it can't import the models. A test fails when the file is stale.
//   node tools/guestbook/pieces.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TRAY } from '../../site/world/guestbook/pieces/index.js';

export function piecesJson() {
  const out = {};
  for (const m of TRAY) {
    out[m.id] = {
      where: m.where || ['land'],
      options: Object.fromEntries((m.options || []).map((o) => [o.id, o.values.map((v) => (o.type === 'choice' ? v[0] : v))])),
    };
  }
  return JSON.stringify(out, null, 1) + '\n';
}

const file = join(import.meta.dirname, '..', '..', 'api', 'guestbook-pieces.json');
if (import.meta.main) {
  const text = piecesJson();
  if (process.argv.includes('--check')) {
    if (readFileSync(file, 'utf8') !== text) { console.error('api/guestbook-pieces.json is stale: run node tools/guestbook/pieces.mjs'); process.exit(1); }
  } else { writeFileSync(file, text); console.log(`wrote ${file}`); }
}
