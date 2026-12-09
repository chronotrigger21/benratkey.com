// The run-everything queue: a list of bench pages kept in sessionStorage. Each page runs its six
// runs, appends them to the combined list, then hands over to the next page; the last one returns
// to the launcher (r2-bench-run/?done), which shows the combined summary.
export const QUEUE = 'bench:queue';
export const ALL = 'bench:all';
export const LAUNCHER = 'r2-bench-run';

export const newSid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function getQueue() {
  try { return JSON.parse(sessionStorage.getItem(QUEUE) || 'null'); } catch (e) { return null; }
}
export function setQueue(q) {
  try { if (q) sessionStorage.setItem(QUEUE, JSON.stringify(q)); else sessionStorage.removeItem(QUEUE); } catch (e) { /* ignore */ }
}
export function getAll() {
  try { return JSON.parse(sessionStorage.getItem(ALL) || '[]'); } catch (e) { return []; }
}
export function addAll(results) {
  try { sessionStorage.setItem(ALL, JSON.stringify(getAll().concat(results))); } catch (e) { /* ignore */ }
}

/** URL of a sibling page folder (every page sits one level under sketches/). */
export const pageUrl = (folder, search = '') => new URL(`../${folder}/${search}`, location.href).href;

/** Start a queue over the given folders and go to the first one. */
export function startQueue(folders) {
  const sid = newSid();
  setQueue({ sid, pages: folders, i: 0, startedAt: new Date().toISOString() });
  try { sessionStorage.setItem(ALL, '[]'); } catch (e) { /* ignore */ }
  location.assign(pageUrl(folders[0], `?bench&q=1&sid=${sid}`));
}

/** Called by a bench page when its runs are done. Returns false if no queue is active. */
export function advanceQueue(currentFolder) {
  const q = getQueue();
  if (!q) return false;
  const i = q.pages.indexOf(currentFolder);
  const next = i >= 0 ? i + 1 : q.i + 1;
  if (next < q.pages.length) {
    setQueue({ ...q, i: next });
    location.replace(pageUrl(q.pages[next], `?bench&q=1&sid=${q.sid}`));
  } else {
    setQueue({ ...q, i: next, done: true });
    location.replace(pageUrl(LAUNCHER, '?done'));
  }
  return true;
}
