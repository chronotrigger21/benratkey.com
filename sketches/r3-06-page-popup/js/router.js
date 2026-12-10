// Hash routes. They survive a reload (the static gallery server can't do real paths) and work
// with the back button.
//
//   #/                      the overview
//   #/<island>              landed on an island, its panel open (projects, writing, about, ...)
//   #/projects/<slug>       a project page open
//   #/projects/<slug>/<tab>          r3-06: a folder tab (screenshots, built, notes; story is the bare page)
//   #/projects/<slug>/screenshots/<n> r3-06: a screenshot enlarged in the lightbox
//
// r3-06: tab changes replace the history entry (the back button doesn't step through tabs); the
// lightbox pushes one, so the back button (and Android's back gesture) closes it first.
//
// Every navigation the app makes goes through go(), which pushes a history entry tagged with
// where it came from. close() then knows whether "×" can simply be history.back() (the parent is
// the previous entry: the back button and × behave the same) or has to replace the entry (a
// deep link opened straight into a page, so there is nothing of ours to go back to).
export const ISLAND_IDS = ['projects', 'writing', 'guestbook', 'about', 'contact', 'friends', 'colophon'];
/** r3-06: the folder's tabs, in order. 'story' is the default and never appears in the URL. */
export const PAGE_TABS = ['story', 'screenshots', 'built', 'notes'];

/** '#/projects/hard-17' -> { path: '/projects/hard-17', island: 'projects', project: 'hard-17' } */
export function parse(hash = location.hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const island = ISLAND_IDS.includes(parts[0]) ? parts[0] : null;
  const project = island === 'projects' && parts[1] ? parts[1] : null;
  let tab = project && PAGE_TABS.includes(parts[2]) ? parts[2] : null;
  const fig = tab === 'screenshots' && /^[1-9]$/.test(parts[3] || '') ? +parts[3] : null;
  const valid = parts.length === 0 || (island && (parts.length === 1 || (project && (parts.length === 2
    || (parts.length === 3 && tab) || (parts.length === 4 && fig)))));
  if (tab === 'story') tab = null;
  return { path: format(island, project, tab, fig), island, project, tab, fig, valid };
}
export const format = (island, project, tab = null, fig = null) => '/' + [island, project, tab, fig].filter(Boolean).map((v) => encodeURIComponent(v)).join('/');
/** The parent of a route. A tab is a view of its page, so a tab's parent is the page's parent;
 *  an enlarged screenshot's parent is its tab. */
export function parentOf(path) {
  const s = path.split('/').filter(Boolean);
  if (s[0] === 'projects' && s.length === 3) return '/projects';
  return s.slice(0, -1).reduce((a, x) => a + '/' + x, '') || '/';
}

let listener = null, applied = null, enabled = true;

/** Start listening. cb(route, { instant }) is called for the initial route and every change. */
export function start(cb) {
  listener = cb;
  const r = parse();
  if (!r.valid) history.replaceState({ d: 0 }, '', '#/');
  else if (!history.state) history.replaceState({ d: 0, from: null }, '', '#' + r.path);
  const onNav = () => {
    const now = parse();
    if (!now.valid) { history.replaceState({ d: 0 }, '', '#/'); }
    const route = now.valid ? now : parse('#/');
    if (route.path === applied) return;
    applied = route.path;
    listener(route, { instant: false, invalid: !now.valid });
  };
  addEventListener('popstate', onNav);
  addEventListener('hashchange', onNav);
  const first = r.valid ? r : parse('#/');
  applied = first.path;
  listener(first, { instant: true, invalid: !r.valid });
}

/** Navigate to a path ('/projects/memex'). No-op if we're already there. */
export function go(path, { replace = false } = {}) {
  if (!enabled) { listener?.(parse('#' + path), { instant: false }); return; }
  if (path === current()) return;
  const st = history.state || { d: 0 };
  const state = replace ? { d: st.d || 0, from: st.from ?? null } : { d: (st.d || 0) + 1, from: current() };
  history[replace ? 'replaceState' : 'pushState'](state, '', '#' + path);
  applied = path;
  listener?.(parse('#' + path), { instant: false });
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
