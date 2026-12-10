// Paper or dev mode (docs/sketch-round-2.md, decision 6):
//   - every visit opens in paper mode;
//   - the mode a visitor picks lasts until the tab closes (sessionStorage, not localStorage),
//     so reloads and deep links keep it;
//   - ?mode=dev opens straight into dev mode (and ?mode=paper forces paper).
// index.html repeats the first check inline, before first paint, so a dev visit never flashes paper.
export const MODE_KEY = 'r2-10:mode';

/** 'dev' | 'paper' for this page load. The bench always starts in paper and never saves. */
export function initialMode({ bench = false } = {}) {
  if (bench) return 'paper';
  const q = new URLSearchParams(location.search).get('mode');
  if (q === 'dev' || q === 'paper') { saveMode(q); return q; }
  try { return sessionStorage.getItem(MODE_KEY) === 'dev' ? 'dev' : 'paper'; } catch (e) { return 'paper'; }
}
export function saveMode(m) {
  try { sessionStorage.setItem(MODE_KEY, m); } catch (e) { /* private mode: the mode just won't persist */ }
}
