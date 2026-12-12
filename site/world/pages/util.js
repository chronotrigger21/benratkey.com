// Shared helpers for the page format modules (folder.js, popup.js).
/**
 * Fly an element in from (or back to) a screen point: the landmark it opens from.
 * WAAPI transform/opacity only (compositor-friendly, no blur). Resolves when done.
 */
export function fly(el, origin, { reverse = false, dur = 620, rot = -6, box = null } = {}) {
  const r = box || el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const s = Math.max(0.06, Math.min(0.2, 70 / Math.max(1, r.width)));
  const from = `translate(${(origin[0] - cx).toFixed(1)}px, ${(origin[1] - cy).toFixed(1)}px) scale(${s.toFixed(3)}) rotate(${rot}deg)`;
  const kf = [{ transform: from, opacity: 0 }, { transform: from, opacity: 1, offset: 0.1 }, { transform: 'none', opacity: 1 }];
  const a = el.animate(kf, { duration: dur, easing: reverse ? 'cubic-bezier(0.5, 0, 0.75, 0.4)' : 'cubic-bezier(0.22, 0.61, 0.25, 1)', direction: reverse ? 'reverse' : 'normal', fill: 'both' });
  return a.finished.then(() => { if (!reverse) a.cancel(); return a; }).catch(() => {});
}
/** Fade an element (used for scrims, and in place of motion under prefers-reduced-motion). */
export function fade(el, on, dur = 220) {
  const a = el.animate([{ opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0 }], { duration: dur, easing: 'ease', fill: 'both' });
  return a.finished.then(() => { if (on) a.cancel(); return a; }).catch(() => {});
}
/** A copy slot from the build: Ben's words, the prompt as a dashed box, or nothing (production). */
export function slot(s, cls = '') {
  if (!s) return '';
  if (s.v != null) return `<p class="slot-text ${cls}">${esc(s.v)}</p>`;
  return `<div class="copy-slot ${cls}">${esc(s.p)}</div>`;
}
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Placeholder screenshot frames: never real app data. */
export const shot = (cls, label = 'screenshot', extra = '') => `<figure class="${cls}"><div class="shot-frame"><span>${label}</span></div>${extra}</figure>`;
/** The Notes tab's "In the Gazette" ("Connected to"): posts and telegrams that name the project, from
 *  the build (worldData projects[].connected). Nothing when none do. `pre` is the format's class prefix. */
export function connected(list, pre) {
  if (!list?.length) return '';
  return `<div class="${pre}-card ${pre}-connected">
    <p class="${pre}-card-h">In the Gazette</p>
    <ul>${list.map((c) => `<li><a href="${esc(c.href)}">${esc(c.title)}</a><em>${esc(c.kind)} · ${esc(c.date)}</em></li>`).join('')}</ul>
  </div>`;
}
