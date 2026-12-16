// The project list and the mainland it grows. Both come from the build (virtual:world-data,
// tools/prerender/world.mjs): content/projects/ in growth order, and the mainland grown from it on
// the seed in content/world.yaml. Nothing grows in the browser unless someone asks to preview:
//
//   - the `grow` console egg (dev mode): future projects on the same seed, for this page only
//   - ?debug (not in production): Add / Remove last / Fill to / New seed
//   - ?seed=N and ?n=N (not in production): start the page on another seed or project count
//     (the seed contact sheet, tools/seed-sheet.mjs, uses these)
//   - ?popups=stand-ins (not in production): Monoco, Memex and Mosswick open as pop-up folders with
//     r3-06's stand-in models (site/world/popup/models/stand-ins/), to try the pop-up framework
//
// Order never shows on the map: each project takes an EMPTY plot picked by a hash of its name and
// the seed (grow.js), so the oldest isn't in the middle and the newest isn't on the coast. The list
// order only decides which plots are still free when a project arrives.
import data from 'virtual:world-data';

/** Dev hooks (?debug, ?bench, ?seed, ?n, ?popups) work everywhere except production. */
export const HOOKS = data.env !== 'production';
export const DATA = data;
export const PROJECTS = data.projects;
if (HOOKS && new URLSearchParams(location.search).get('popups') === 'stand-ins') {
  for (const p of PROJECTS) if (['monoco', 'memex', 'mosswick'].includes(p.slug) && !p.popup) Object.assign(p, { page: 'popup', popup: `stand-ins/${p.slug}` });
}
export const BUILT_SEED = data.seed;

const params = new URLSearchParams(location.search);
let extra = [];      // previewed projects (the egg, ?debug, ?n)
let removed = 0;     // real projects hidden by ?debug's Remove last
let seed = BUILT_SEED;
if (HOOKS && /^\d+$/.test(params.get('seed') || '')) seed = +params.get('seed');
let preview = null;  // the mainland grown in the browser, when the list or seed differs from the build's

/** The live list: the real projects (minus any removed in ?debug) plus previewed ones. */
export function projectList() {
  return [...PROJECTS.slice(0, PROJECTS.length - removed), ...extra];
}
export const findProject = (slug) => projectList().find((p) => p.slug === slug) || null;
export const isReal = (slug) => PROJECTS.some((p) => p.slug === slug);
export const currentSeed = () => seed;
export const isPreview = () => !!preview;

/** The mainland to draw now: the build's, or a preview. */
export function mainland() {
  return preview || data.mainland;
}

/** Grow the preview for the live list (lazily loads grow.js). opts: riseFrom, buildSlug. */
export async function regrow(opts = {}) {
  if (!extra.length && !removed && seed === BUILT_SEED) { preview = null; return mainland(); }
  const { growMainland } = await import('./grow.js');
  preview = growMainland(projectList(), { seed, ...opts });
  return preview;
}

export const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';

/** Preview a project with a generic landmark. Returns it, or null for an empty name. */
export function addProject(name) {
  name = name.trim().slice(0, 40);
  if (!name) return null;
  let slug = slugify(name), n = 2;
  const taken = new Set(projectList().map((p) => p.slug));
  while (taken.has(slug)) slug = `${slugify(name)}-${n++}`;
  const p = { name, slug, landmark: 'workshop', label: name, page: 'folder', added: 'preview', preview: true, copy: {} };
  extra.push(p);
  return p;
}
/** Remove the newest project (previews first, then real ones). Keeps at least one. */
export function removeLast() {
  if (extra.length) return extra.pop();
  if (PROJECTS.length - removed > 1) { removed++; return PROJECTS[PROJECTS.length - removed]; }
  return null;
}
export function resetProjects() { extra = []; removed = 0; }

/** Add generic "Project N" workshops (or remove the newest) until there are n. */
export function fillTo(n) {
  n = Math.max(1, Math.min(80, Math.round(n)));
  while (projectList().length > n) removeLast();
  if (projectList().length < n && removed) { removed = 0; while (projectList().length > n) removeLast(); }
  let k = projectList().length + 1;
  while (projectList().length < n) { addProject(`Project ${k}`); k++; }
}

/** A different seed for the preview (?debug's New seed), written into the URL so a reload keeps it. */
export function setSeed(n) {
  seed = n;
  const u = new URL(location.href);
  if (n === BUILT_SEED) u.searchParams.delete('seed'); else u.searchParams.set('seed', String(n));
  history.replaceState(history.state, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams : '') + u.hash);
}
export function resetSeed() { seed = BUILT_SEED; }

/** Before the world's first build: apply ?n= and ?seed= (dev hooks), growing a preview if needed. */
export async function prepare({ guestbook = true } = {}) {
  const n = HOOKS && params.get('n');
  if (n && /^\d+$/.test(n)) fillTo(+n);
  await Promise.all([
    (extra.length || removed || seed !== BUILT_SEED) && regrow(),
    // the Guestbook's approved entries and its island (from the API), before the first build
    guestbook && !document.documentElement.dataset.base && import('./guestbook/index.js').then((m) => m.prepare({ hooks: HOOKS, copy: data.guestbook })),
  ]);
}
