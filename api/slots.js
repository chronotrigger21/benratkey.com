// Copy slots in content/*.yaml: find them, and change one slot's value in place.
//
// A copy slot is a field whose comment starts with "required ·" or "optional ·"; the rest of the
// comment is its prompt (the same rule as tools/prerender/content.mjs, which the build uses; a unit
// test checks the two agree on every content file).
//
// Saving rewrites only the one value, in the file's own text: the yaml library can't round-trip
// these files byte for byte (it re-spaces comments and reflows flow lists), so it is used only to
// find the value's position and, afterwards, to check the result. A save that would change
// anything but that one value is refused.

import YAML from 'yaml';

const SLOT_COMMENT = /^\s*(required|optional)\s*·\s*(.+?)\s*$/;
export const MAX_VALUE = 4000;

function slotMeta(comment) {
  const m = comment && SLOT_COMMENT.exec(comment);
  return m ? { required: m[1] === 'required', prompt: m[2] } : null;
}

function parse(source) {
  const doc = YAML.parseDocument(source);
  if (doc.errors.length) throw new Error(doc.errors[0].message);
  return doc;
}

/** Each slot in a YAML source: { key: ['projects', 'memex'...], required, prompt, value }. */
export function findSlots(source) {
  const out = [];
  const walk = (node, path) => {
    if (!YAML.isMap(node)) return;
    for (const pair of node.items) {
      const key = [...path, YAML.isScalar(pair.key) ? String(pair.key.value) : String(pair.key)];
      if (YAML.isMap(pair.value)) { walk(pair.value, key); continue; }
      const meta = slotMeta(pair.value?.comment ?? pair.key?.comment);
      if (!meta) continue;
      const v = YAML.isScalar(pair.value) ? pair.value.value : null;
      out.push({ key, ...meta, value: v == null || String(v).trim() === '' ? '' : String(v) });
    }
  };
  walk(parse(source).contents, []);
  return out;
}

/** A file's name for the admin app: its `name` (projects) or `title` field, if it has one. */
export function fileName(source) {
  try { const d = parse(source).toJS(); return (d && (d.name || d.title)) || null; } catch { return null; }
}

function findPair(node, key) {
  let pair = null;
  for (const k of key) {
    if (!YAML.isMap(node)) return null;
    pair = node.items.find((p) => (YAML.isScalar(p.key) ? String(p.key.value) : String(p.key)) === k);
    if (!pair) return null;
    node = pair.value;
  }
  return pair;
}

/** A value as Ben typed it: Unix newlines, no trailing whitespace. */
export function normalize(value) {
  return String(value ?? '').replace(/\r\n?/g, '\n').replace(/\s+$/, '');
}

/**
 * Returns `source` with the slot at `key` set to `value`. Throws if the slot doesn't exist, the
 * value is too long, or the result would differ from the original anywhere but that one value.
 */
export function setSlot(source, key, value) {
  value = normalize(value);
  if (value.length > MAX_VALUE) throw new Error(`Too long: ${value.length} characters (the limit is ${MAX_VALUE}).`);
  const before = findSlots(source);
  const slot = before.find((s) => s.key.join('.') === key.join('.'));
  if (!slot) throw new Error(`No copy slot "${key.join('.')}" in this file.`);

  const doc = parse(source);
  const pair = findPair(doc.contents, key);
  const v = YAML.isScalar(pair.value) ? pair.value : null;
  const keyStart = pair.key.range[0];
  const indent = keyStart - (source.lastIndexOf('\n', keyStart - 1) + 1);
  const colon = source.indexOf(':', pair.key.range[1]);
  const multiline = value.includes('\n');
  // A literal block can't start with a space without an indentation indicator: quote those.
  const block = multiline && !/^[ \t]/.test(value);

  let out;
  const raw = v?.range ? source.slice(v.range[0], v.range[1]) : '';
  const flowOneLine = raw.trim() !== '' && !raw.includes('\n')
    && v.type !== 'BLOCK_LITERAL' && v.type !== 'BLOCK_FOLDED';
  if (flowOneLine && !block) {
    // The common case: swap the quoted value and leave the spacing and comment exactly as they were.
    out = source.slice(0, v.range[0]) + JSON.stringify(value) + source.slice(v.range[1]);
  } else {
    // Rebuild the value part of the line (and a block's body), keeping the slot comment.
    let end = raw.trim() !== '' ? v.range[1] : colon + 1;
    while (end > colon + 1 && source[end - 1] === '\n') end--;
    let lineEnd = source.indexOf('\n', end);
    if (lineEnd === -1) lineEnd = source.length;
    const comment = `#${pair.value?.comment ?? pair.key?.comment}`;
    const pad = ' '.repeat(indent + 2);
    const text = block
      ? ` |-   ${comment}\n${value.split('\n').map((l) => (l ? pad + l : '')).join('\n')}`
      : ` ${JSON.stringify(value)}   ${comment}`;
    out = source.slice(0, colon + 1) + text + source.slice(lineEnd);
  }

  // Check: the same slots with the same prompts, this one holding the new value, the rest unchanged.
  const after = findSlots(out);
  const want = JSON.stringify(before.map((s) => (s === slot ? { ...s, value } : s)));
  if (JSON.stringify(after) !== want) throw new Error('Saving this would change other copy in the file; nothing was saved.');
  const expected = parse(source).toJS();
  let o = expected;
  for (const k of key.slice(0, -1)) o = o[k];
  o[key.at(-1)] = value;
  if (JSON.stringify(parse(out).toJS()) !== JSON.stringify(expected)) throw new Error('Saving this would change other fields in the file; nothing was saved.');
  return out;
}
