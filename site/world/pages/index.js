// Project pages: one module per format, all mounted into #pages.
//
//   folder   the plain kraft folder (r2-06's, Memex's in round 2): every project without a pop-up
//   popup    the pop-up folder (r3-06): a project whose content file names a model (`popup: <id>`);
//            the module, the pop-up kit and each model are their own chunks, fetched on first use
//
// Projects without a pop-up open the plain kraft folder, never "page coming" (decision 6).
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

const FORMATS = { folder: async () => folder, popup: () => import('./popup.js') };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const formatOf = (p) => (p.popup ? 'popup' : 'folder');

export function createPages(world) {
  const host = document.getElementById('pages');
  const made = {};
  const get = async (fmt) => (made[fmt] ||= FORMATS[fmt]().then((m) => m.create({ host, world })));
  let current = null, opening = null;

  return {
    get current() { return current; },
    setDev(on) { host.classList.toggle('dv', on); for (const m of Object.values(made)) m.then((pg) => pg.setDev?.(on)); },
    /** The route moved to another tab of the open page (it may still be loading). */
    setTab(path) {
      if (!current) return;
      current.tab = path;
      current.page?.setTab?.(path);
    },

    async open(p, { origin, instant = false, delay = 0, keyboard = false, tab = null } = {}) {
      const fmt = formatOf(p);
      const me = { slug: p.slug, format: fmt, page: null, tab };
      current = me;
      document.body.classList.add('page-open');
      document.body.dataset.page = fmt;
      const loading = get(fmt);
      if (delay) await wait(delay);
      me.page = await loading;
      if (current !== me) return;
      opening = me.page.open(p, { origin, instant, keyboard, tab: me.tab });
      await opening;
      opening = null;
      if (current === me && me.page.covers) world.setCovered(true);
    },

    async close({ instant = false } = {}) {
      const me = current;
      if (!me) return;
      current = null;
      if (me.page?.covers) world.setCovered(false);
      document.body.classList.remove('page-open');
      delete document.body.dataset.page;
      await me.page?.close({ instant });
      // hand the keyboard back to the world
      if (document.activeElement && host.contains(document.activeElement)) document.activeElement.blur();
    },
  };
}
