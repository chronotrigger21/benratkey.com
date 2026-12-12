// Which telegrams this browser has seen (localStorage), and the front page's Wire ear that counts
// the new ones. Shared by the Gazette (app.js) and the world's hand-off sheet, which draws the
// same ear, so the count doesn't change as the page loads under it.

const KEY = 'br:wire-seen';

export function loadSeen(all) {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch {}
  if (raw == null) {
    // A first visit: the newest three count as new; the rest are already on file.
    const s = new Set(all.slice(3));
    saveSeen(s);
    return s;
  }
  try { return new Set(JSON.parse(raw)); } catch { return new Set(); }
}

export function saveSeen(s) {
  try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch {}
}

/** Every telegram's slug, newest first, as the ear carries them (data-wire-all). */
export function earTelegrams(root = document) {
  const ear = root.querySelector('[data-wire-all]');
  return ear ? ear.dataset.wireAll.split(' ').filter(Boolean) : null;
}

/** "N new" on the ear, when there are new telegrams. */
export function markEar(root, seen) {
  const ear = root.querySelector('[data-wire-ear]');
  const all = earTelegrams(root);
  if (!ear || !all?.length) return;
  const n = all.filter((s) => !seen.has(s)).length;
  if (n) ear.innerHTML = `<b>${n} new</b>`;
}
