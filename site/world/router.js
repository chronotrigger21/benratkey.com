// Real paths (decision 1 of docs/build-plan.md). Every one is also a prerendered HTML file, so a
// reload or a shared link lands in the same place; inside the world, history.pushState moves
// between them without a page load.
//
//   /                               the overview
//   /<island>/                      landed on an island, its card open (projects, about, ...); an
//                                   island with a page of its own (writing: the Gazette) hands off
//   /projects/<slug>/               a project's folder, on its first tab (Story)
//   /projects/<slug>/<tab>/         the folder on another tab (screenshots, how-its-built, notes)
//
// Every navigation the app makes goes through go(), which pushes a history entry tagged with where
// it came from. up() then knows whether "×" can simply be history.back() (the parent is the
// previous entry: the back button and × behave the same) or has to replace the entry (a deep link
// opened straight into a page, so there is nothing of ours to go back to). Switching a folder's tab
// replaces the entry, so × and back both leave the folder.
//
// The query string (?mode=dev, ?debug, ...) rides along unchanged.
import { DATA } from './projects.js';

export const ISLAND_IDS = DATA.order;
const TAB_PATHS = DATA.tabs.filter((t) => t.path).map((t) => t.path);

// A copy of the world served below a sub-path (a section concept or a bench in the gallery) sets
// <html data-base="/sections/guestbook/bench/island/">: routes are read and written relative to it.
// The site itself sets none, so its paths are unchanged.
const BASE = (typeof document !== 'undefined' && document.documentElement.dataset.base || '/').replace(/\/?$/, '/');
const strip = (p) => (BASE !== '/' && (p + '/').startsWith(BASE) ? '/' + p.slice(BASE.length) : p);

/** '/projects/hard-17/notes/' -> { path, island: 'projects', project: 'hard-17', tab: 'notes', valid } */
export function parse(pathname = strip(location.pathname)) {
  let parts;
  try { parts = pathname.split('/').filter(Boolean).map(decodeURIComponent); } catch (e) { parts = ['?']; }
  const island = ISLAND_IDS.includes(parts[0]) ? parts[0] : null;
  const project = island === 'projects' && parts[1] ? parts[1] : null;
  const tab = project && parts[2] && TAB_PATHS.includes(parts[2]) ? parts[2] : null;
  const valid = parts.length === 0 || (!!island && (parts.length === 1 || (!!project && (parts.length === 2 || (!!tab && parts.length === 3)))));
  return { path: format(island, project, tab), island, project, tab, valid };
}
export const format = (...segs) => {
  const s = segs.filter(Boolean).map(encodeURIComponent);
  return s.length ? `/${s.join('/')}/` : '/';
};
/** A folder (any tab) closes to the Projects island; an island to the overview. */
export function parentOf(path) {
  const r = parse(path);
  if (r.project) return '/projects/';
  return '/';
}
/** Accept '/about', 'about/', '/projects/memex' and the like. */
export const normalize = (path) => parse('/' + String(path).replace(/^\/+/, '')).path;

let listener = null, applied = null, enabled = true;
const url = (path) => BASE.slice(0, -1) + path + location.search;

// An island whose page lives outside the world (content/world.yaml `page:`, today Writing's
// /writing/, the Gazette) has no world route: go() hands it to onExternal (handoff.js) instead.
const EXTERNAL = new Map(Object.entries(DATA.islands ?? {}).filter(([, c]) => c.page).map(([id, c]) => [format(id), c.page]));
let onExternal = (page) => location.assign(page);
/** The page an island path leaves the world for, or null. */
export const externalPage = (path) => EXTERNAL.get(normalize(path)) ?? null;
export function setExternal(fn) { onExternal = fn; }

/** Start listening. cb(route, { instant }) is called for the initial route and every change. */
export function start(cb) {
  listener = cb;
  const r = parse();
  if (!history.state) history.replaceState({ d: 0, from: null }, '', url(r.path));
  addEventListener('popstate', () => {
    const now = parse();
    if (now.path === applied) return;
    applied = now.path;
    listener(now, { instant: false, invalid: !now.valid });
  });
  applied = r.path;
  listener(r, { instant: true, invalid: !r.valid });
}

/** Navigate to a path ('/projects/memex/'). No-op if we're already there. */
export function go(path, { replace = false } = {}) {
  path = normalize(path);
  if (enabled && EXTERNAL.has(path)) { onExternal(EXTERNAL.get(path), parse(path).island); return; }
  if (!enabled) { listener?.(parse(path), { instant: false }); return; }
  if (path === current()) return;
  const st = history.state || { d: 0 };
  const state = replace ? { d: st.d || 0, from: st.from ?? null } : { d: (st.d || 0) + 1, from: current() };
  history[replace ? 'replaceState' : 'pushState'](state, '', url(path));
  applied = path;
  listener?.(parse(path), { instant: false });
}

/** Leave the current route for its parent (× / Escape / tapping the sea): history.back() when
 *  the parent is the entry we came from, so × and the back button stay in step. */
export function up() {
  const cur = current();
  if (cur === '/') return;
  const parent = parentOf(cur);
  const st = history.state;
  if (enabled && st && st.d > 0 && st.from === parent) { history.back(); return; }
  go(parent, { replace: true });
}

export const current = () => applied ?? parse().path;
/** Bench mode drives the scene directly; the URL is left alone so the harness's reloads are clean. */
export function disable() { enabled = false; }
