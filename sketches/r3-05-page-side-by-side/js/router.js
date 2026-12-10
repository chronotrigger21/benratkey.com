// Hash routes. They survive a reload (the static gallery server can't do real paths) and work
// with the back button.
//
//   #/                      the overview
//   #/<island>              landed on an island, its panel open (projects, writing, about, ...)
//   #/projects/<slug>       a project page open
//   #/projects/<slug>/<tab> r3-05: the same page on one of its folder tabs. The tab is kept in the
//                           URL with replaceState (no history entry per tab), so a reload or a
//                           shared link lands on it, but Back still leaves the page in one step.
//
// Every navigation the app makes goes through go(), which pushes a history entry tagged with
// where it came from. close() then knows whether "×" can simply be history.back() (the parent is
// the previous entry: the back button and × behave the same) or has to replace the entry (a
// deep link opened straight into a page, so there is nothing of ours to go back to).
export const ISLAND_IDS = ['projects', 'writing', 'guestbook', 'about', 'contact', 'friends', 'colophon'];

/** '#/projects/hard-17' -> { path: '/projects/hard-17', island: 'projects', project: 'hard-17' } */
export function parse(hash = location.hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const island = ISLAND_IDS.includes(parts[0]) ? parts[0] : null;
  const project = island === 'projects' && parts[1] ? parts[1] : null;
  const tab = project && parts[2] ? parts[2] : null;
  const valid = parts.length === 0 || (island && (parts.length === 1 || (project && parts.length <= 3)));
  return { path: format(island, project), island, project, tab, valid };
}
export const format = (island, project) => '/' + [island, project].filter(Boolean).map(encodeURIComponent).join('/');
export const parentOf = (path) => path.split('/').filter(Boolean).slice(0, -1).reduce((a, s) => a + '/' + s, '') || '/';

let listener = null, applied = null, enabled = true;

/** Start listening. cb(route, { instant }) is called for the initial route and every change. */
export function start(cb) {
  listener = cb;
  const r = parse();
  if (!r.valid) history.replaceState({ d: 0 }, '', '#/');
  else if (!history.state) history.replaceState({ d: 0, from: null }, '', '#' + r.path + (r.tab ? '/' + encodeURIComponent(r.tab) : ''));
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
/** r3-05: show a folder tab in the URL without a history entry ('' or null = the first tab). */
export function setTab(tab) {
  const r = parse();
  if (!r.project || !enabled) return;
  history.replaceState(history.state, '', '#' + r.path + (tab ? '/' + encodeURIComponent(tab) : ''));
}
/** Bench mode drives the scene directly; the URL is left alone so the harness's reloads are clean. */
export function disable() { enabled = false; }
