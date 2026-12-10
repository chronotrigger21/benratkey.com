// Project pages: one module per format, all mounted into #pages.
//
//   world        Monoco, Memex, Mosswick   r3-07: the kraft folder beside the diorama, in the world
//                                          (desktop: over the sea on the right; phone: a bottom sheet)
//   placeholder  the other six             r2-06's small "Page coming" card
//
// r3-07 replaced r3-01's full-screen folder (folder.js) with world.js.
// To add a format: write pages/<name>.js exporting create(ctx), import it below, add it to FORMATS,
// and set `page: '<name>'` on the projects that use it (projects.js). See FORKING.md.
//
// A format module exports create(ctx) -> { covers, open(project, opts), close(opts), setDev?(on) }.
//   covers  true when the page fills the screen: once it's open the world stops rendering
//           (world.setCovered), and it starts again as soon as the page begins to close.
//   open    opts: { origin: [x, y] screen point of the landmark, instant, keyboard, route }; resolves
//           when the opening animation is done. r3-07: `route` carries the tab and screenshot.
//   close   opts: { instant, swap }; resolves when it's gone. swap: another page follows.
//   route?  (r3-07) apply a route's tab / screenshot to the open page; false if it doesn't exist.
// Every page has a × (and Escape, and the back button): they all call world.up(), which the
// router turns into history.back() or a replace, so the three always agree.
import * as worldPage from './world.js';
import * as placeholder from './placeholder.js';

const FORMATS = { world: worldPage, placeholder };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createPages(world) {
  const host = document.getElementById('pages');
  const made = {};
  const get = (fmt) => (made[fmt] ||= FORMATS[fmt].create({ host, world }));
  let current = null, opening = null;

  return {
    get current() { return current; },
    setDev(on) { host.classList.toggle('dv', on); for (const m of Object.values(made)) m.setDev?.(on); },

    /** r3-07: a tab or screenshot route for the page that's already open. */
    route(r) { return current?.page.route ? current.page.route(r) : !(r.tab || r.shot); },

    async open(p, { origin, instant = false, delay = 0, keyboard = false, route = null } = {}) {
      const fmt = FORMATS[p.page] ? p.page : 'placeholder';
      const page = get(fmt);
      const me = { slug: p.slug, format: fmt, page };
      current = me;
      document.body.classList.add('page-open');
      document.body.dataset.page = fmt;
      if (delay) { await wait(delay); if (current !== me) return; }
      opening = page.open(p, { origin, instant, keyboard, route });
      await opening;
      opening = null;
      if (current === me && page.covers) world.setCovered(true);
    },

    async close({ instant = false, swap = false } = {}) {
      const me = current;
      if (!me) return;
      current = null;
      if (me.page.covers) world.setCovered(false);
      document.body.classList.remove('page-open');
      delete document.body.dataset.page;
      await me.page.close({ instant, swap });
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
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Placeholder screenshot frames: never real app data. */
export const shot = (cls, label = 'screenshot', extra = '') => `<figure class="${cls}"><div class="shot-frame"><span>${label}</span></div>${extra}</figure>`;
