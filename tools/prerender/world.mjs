// The world's data, worked out at build time from content/: the project list in
// growth order, each island's card, the copy the world shows, and the Projects
// mainland grown from the list (decision 5 of docs/build-plan.md: growth runs at
// build time, one shape for every device, on the seed Ben picks).
//
// Shared by the prerender (the plain HTML of each world path) and the Vite
// plugin, which hands worldData() to the browser as `virtual:world-data`.

import { growMainland } from '../../site/world/grow.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isEmpty } from './content.mjs';
import { connectedTo, fmtDate, handoffHead, visiblePosts } from '../../site/pages/gazette.mjs';

// An island whose page lives outside the world (content/world.yaml `page:`): the Writing island's
// card lists the newest posts, read from content/writing/.
const LATEST = 5;
function islandItems(content, env, id, c) {
  if (id === 'writing') {
    return visiblePosts({ content, env }).slice(0, LATEST).map((p) => ({ name: p.title, meta: fmtDate(p.date.day), href: p.path }));
  }
  return (c.items ?? []).map((it) => ({ name: it.name, ...(it.meta && { meta: it.meta }), ...(it.href && { href: it.href }) }));
}

// Pop-up models: content/projects/<slug>.yaml `popup: <id>` -> site/world/popup/models/<id>.js
const MODELS_DIR = join(import.meta.dirname, '..', '..', 'site', 'world', 'popup', 'models');
const MODEL_ID = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;

// A project folder's tabs. The first is the folder's own path; the others add a
// segment: /projects/<slug>/, /projects/<slug>/screenshots/, ...
export const TABS = [
  { id: 'story', path: '', label: 'Story' },
  { id: 'shots', path: 'screenshots', label: 'Screenshots' },
  { id: 'built', path: 'how-its-built', label: 'How it’s built' },
  { id: 'notes', path: 'notes', label: 'Notes' },
];

// The copy slots in a project file, in the order the folder shows them.
export const PROJECT_SLOTS = ['summary', 'story', 'audience', 'shots', 'built', 'notes'];

const LANDMARKS = new Set(['books', 'cards', 'airstrip', 'mushroom', 'monoco', 'serverHut', 'lamppost', 'castle', 'clockTower', 'workshop']);
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// The projects in growth order: by `added`, then slug. A new project (the
// latest `added`) joins the end, so every plot that's already built stays put.
export function projectList(content) {
  const list = Object.entries(content.projects ?? {}).map(([slug, p]) => {
    if (!SLUG.test(slug)) throw new Error(`content/projects/${slug}.yaml: the file name must be a slug (a-z, 0-9, dashes)`);
    if (!p?.name) throw new Error(`content/projects/${slug}.yaml: no name`);
    if (isEmpty(p.added)) throw new Error(`content/projects/${slug}.yaml: no "added" date`);
    if (!LANDMARKS.has(p.landmark)) throw new Error(`content/projects/${slug}.yaml: unknown landmark "${p.landmark}"`);
    return {
      slug,
      name: String(p.name),
      label: String(p.label ?? p.name),
      landmark: p.landmark,
      added: String(p.added),
      page: p.popup ? 'popup' : 'folder',
      ...(p.popup && { popup: modelId(slug, p.popup) }),
      ...(p.url && { url: String(p.url) }),
      ...(p.private && { private: String(p.private) }),
      ...(Array.isArray(p.stack) && p.stack.length && { stack: p.stack.map(String) }),
    };
  });
  return list.sort((a, b) => a.added.localeCompare(b.added) || a.slug.localeCompare(b.slug));
}

function modelId(slug, id) {
  id = String(id);
  if (!MODEL_ID.test(id)) throw new Error(`content/projects/${slug}.yaml: popup "${id}" isn't a model id (a-z, 0-9, dashes; folders with /)`);
  if (!existsSync(join(MODELS_DIR, `${id}.js`))) throw new Error(`content/projects/${slug}.yaml: no pop-up model site/world/popup/models/${id}.js`);
  return id;
}

export function islandIds(content) {
  return Object.keys(content.world?.islands ?? {});
}

export function mainlandSeed(content) {
  const seed = content.world?.mainland?.seed;
  if (!Number.isInteger(seed) || seed < 0) throw new Error(`content/world.yaml: mainland.seed must be a whole number, not "${seed}"`);
  return seed;
}

// One copy slot as the browser gets it: { v } when Ben has written it, { p } (the
// prompt, shown as a dashed box) when it's empty outside production, and null when
// it's empty in production (where an empty required slot never gets this far).
export function clientSlot(content, env, id) {
  const s = content.slots.get(id);
  if (!s) throw new Error(`No copy slot "${id}" in content/`);
  if (s.value) return { v: s.value };
  return env === 'production' ? null : { p: s.prompt };
}

// Coordinates to two decimals: the mainland is about a third the size, and nobody
// can see a hundredth of a unit.
const round = (_k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v);

export function growFor(list, seed) {
  const { rise, ...ml } = growMainland(list, { seed });
  return JSON.parse(JSON.stringify(ml, round));
}

// Everything the world app needs, as plain JSON.
export function worldData(content, env) {
  const seed = mainlandSeed(content);
  const list = projectList(content);
  const islands = content.world.islands;
  return {
    env,
    seed,
    title: content.site.title,
    intro: clientSlot(content, env, 'world.intro'),
    console: { motd: clientSlot(content, env, 'world.console.motd'), whoami: clientSlot(content, env, 'world.console.whoami') },
    order: islandIds(content),
    islands: Object.fromEntries(
      Object.entries(islands).map(([id, c]) => [
        id,
        {
          path: `/${id}/`,
          ...(c.page && { page: String(c.page) }),
          node: c.node,
          kicker: c.kicker,
          title: c.title,
          ...(c.sub && { sub: c.sub }),
          ...(c.hint && { hint: c.hint }),
          cta: c.cta,
          blurb: clientSlot(content, env, `world.islands.${id}.blurb`),
          items: islandItems(content, env, id, c),
        },
      ]),
    ),
    tabs: TABS,
    // the Guestbook's copy (content/guestbook.yaml): the book's invitation and the signer's lines
    guestbook: Object.fromEntries(['invite', 'tray', 'write', 'place', 'signed'].map((k) => [k, clientSlot(content, env, `guestbook.${k}`)])),
    // the top of the Gazette's front page, for the hand-off sheet (site/world/handoff.js)
    gazette: handoffHead({ content, env }),
    projects: list.map((p) => ({
      ...p,
      copy: Object.fromEntries(PROJECT_SLOTS.map((k) => [k, clientSlot(content, env, `projects.${p.slug}.${k}`)])),
      // the Notes tab's "In the Gazette" ("Connected to"): posts and telegrams that name it
      connected: connectedTo({ content, env }, p.slug),
    })),
    mainland: growFor(list, seed),
  };
}
