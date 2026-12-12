// Reads content/*.yaml and finds the copy slots in it.
//
// A copy slot is any field whose line ends in a comment that starts with
// "required ·" or "optional ·"; the rest of the comment is the prompt:
//
//   description: ""   # required · One sentence for link previews
//
// Ben writes every slot's words. An empty required slot stops a production
// build; on staging and in dev, empty slots render as dashed boxes.

import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import YAML from 'yaml';
import { loadWire } from './wire.mjs';
import { loadWriting } from './writing.mjs';

const SLOT_COMMENT = /^\s*(required|optional)\s*·\s*(.+?)\s*$/;

export function parseSlotComment(comment) {
  const m = comment && SLOT_COMMENT.exec(comment);
  return m ? { required: m[1] === 'required', prompt: m[2] } : null;
}

export function isEmpty(value) {
  return value == null || String(value).trim() === '';
}

// Parses one YAML file. Returns its data as plain JS, plus its slots keyed by
// dotted path ("site.description"). `name` prefixes every slot id.
export function parseContent(source, name) {
  const doc = YAML.parseDocument(source);
  if (doc.errors.length) throw new Error(`${name}: ${doc.errors[0].message}`);
  const slots = new Map();
  walk(doc.contents, [name], slots);
  return { data: doc.toJS() ?? {}, slots };
}

function walk(node, path, slots) {
  if (!YAML.isMap(node)) return;
  for (const pair of node.items) {
    const key = YAML.isScalar(pair.key) ? String(pair.key.value) : String(pair.key);
    const here = [...path, key];
    if (YAML.isMap(pair.value)) {
      walk(pair.value, here, slots);
      continue;
    }
    // An empty value (`key:  # comment`) has a null scalar or no node at all;
    // either way the comment lands on the value or, failing that, the key.
    const meta = parseSlotComment(pair.value?.comment ?? pair.key?.comment);
    if (!meta) continue;
    const value = YAML.isScalar(pair.value) ? pair.value.value : null;
    const id = here.join('.');
    slots.set(id, { id, ...meta, value: isEmpty(value) ? '' : String(value) });
  }
}

// Loads every .yaml file directly in `dir` (recursing into subfolders).
// `content.site` is content/site.yaml, `content.pages.home` is
// content/pages/home.yaml, and so on. `content.slots` holds every slot, and
// `content.wire` every telegram (content/wire/, see wire.mjs), newest first, and
// `content.posts` every post (content/writing/*.md, see writing.mjs), newest
// first, drafts included (the templates leave them out in production).
export function loadContent(dir) {
  const content = { slots: new Map() };
  for (const file of yamlFiles(dir)) {
    const rel = relative(dir, file).replace(/\.ya?ml$/, '');
    const name = rel.split('/').join('.');
    const { data, slots } = parseContent(readFileSync(file, 'utf8'), name);
    setPath(content, rel.split('/'), data);
    for (const [id, slot] of slots) content.slots.set(id, { ...slot, file: relative(join(dir, '..'), file) });
  }
  content.wire = loadWire(dir, content.projects);
  content.posts = loadWriting(dir, { projects: content.projects, series: content.gazette?.series ?? {}, env: 'all' });
  return content;
}

function yamlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && /\.ya?ml$/.test(e.name))
    .map((e) => join(e.parentPath, e.name))
    .sort();
}

function setPath(obj, parts, value) {
  let o = obj;
  for (const p of parts.slice(0, -1)) o = o[p] ??= {};
  o[parts.at(-1)] = value;
}

export function emptyRequiredSlots(content) {
  return [...content.slots.values()].filter((s) => s.required && isEmpty(s.value));
}
