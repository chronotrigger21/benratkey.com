// Project pages: one module per format, all mounted into #pages.
//
//   folder       every project   r2-06's kraft folder (Memex's), tabbed dividers of Ben's copy
//
// Projects without a pop-up open the plain kraft folder, never "page coming" (decision 6), so
// r3-01's placeholder format is gone. Step 3 generalizes the folder into r3-06's pop-up folder.
//
// A format module exports create(ctx) -> { covers, open(project, opts), close(opts), setTab?(path), setDev?(on) }.
//   covers  true when the page fills the screen: once it's open the world stops rendering
//           (world.setCovered), and it starts again as soon as the page begins to close.
//   open    opts: { origin: [x, y] screen point of the landmark, instant, keyboard, tab }; resolves
//           when the opening animation is done.
//   close   opts: { instant }; resolves when it's gone.
// Every page has a × (and Escape, and the back button): they all call world.up(), which the
// router turns into history.back() or a replace, so the three always agree.
import * as folder from './folder.js';

const FORMATS = { folder };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createPages(world) {
  const host = document.getElementById('pages');
  const made = {};
  const get = (fmt) => (made[fmt] ||= FORMATS[fmt].create({ host, world }));
  let current = null, opening = null;

  return {
    get current() { return current; },
    setDev(on) { host.classList.toggle('dv', on); for (const m of Object.values(made)) m.setDev?.(on); },

    async open(p, { origin, instant = false, delay = 0, keyboard = false, tab = null } = {}) {
      const fmt = FORMATS[p.page] ? p.page : 'folder';
      const page = get(fmt);
      const me = { slug: p.slug, format: fmt, page };
      current = me;
      document.body.classList.add('page-open');
      document.body.dataset.page = fmt;
      if (delay) { await wait(delay); if (current !== me) return; }
      opening = page.open(p, { origin, instant, keyboard, tab });
      await opening;
      opening = null;
      if (current === me && page.covers) world.setCovered(true);
    },

    async close({ instant = false } = {}) {
      const me = current;
      if (!me) return;
      current = null;
      if (me.page.covers) world.setCovered(false);
      document.body.classList.remove('page-open');
      delete document.body.dataset.page;
      await me.page.close({ instant });
      // hand the keyboard back to the world
      if (document.activeElement && host.contains(document.activeElement)) document.activeElement.blur();
    },
  };
}

// ---------- shared helpers for the format modules ----------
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
