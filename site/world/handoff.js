// The hand-off between the world and a page that lives outside it: today, the Writing island and
// the Gazette (docs/build-step-5.md, choice 14). /writing/ is the Gazette's own page, so the world
// never routes there; router.go('/writing/') comes here instead.
//
// Leaving: the camera glides to the island; a sheet of newsprint, drawn exactly like the top of the
// Gazette's front page (the build hands over its top bar and nameplate as HTML, worldData.gazette),
// rises over the sea; then the browser loads /writing/, which paints that same sheet. Chrome keeps
// showing the old page until the new one paints, so the join doesn't show. The page is prefetched
// when a pointer rests on the island and as the glide starts. Reduced motion: no glide, the sheet
// fades in.
//
// Coming back: the Gazette's "← benratkey.com" leaves a note in sessionStorage (br:from); boot.js
// turns it into html.from-gazette before first paint, which covers the world with plain paper
// (gazette-head.css). Once the scene has drawn, the paper slides away, the camera starting on the
// island the reader came from. The paper also slides away by itself after a few seconds, in case
// the script never gets that far.
//
// The back button: a page restored from the back/forward cache still has the sheet up; pageshow
// takes it down and calls onReturn.

import { fitMasthead } from '../gazette/fit.js';
import { earTelegrams, loadSeen, markEar } from '../gazette/seen.js';

const root = document.documentElement;

export function createHandoff({ head, reduced, onCovered, onReturn }) {
  let sheet = null;
  let busy = false;
  const prefetched = new Set();

  function prefetch(path) {
    if (prefetched.has(path)) return;
    prefetched.add(path);
    const l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = path;
    document.head.append(l);
  }

  function makeSheet() {
    const el = document.createElement('div');
    el.className = 'gz gz-handoff';
    el.inert = true;
    el.setAttribute('aria-hidden', 'true');
    // The same nesting as the Gazette's front page (site/pages/gazette.mjs frontLike), so every
    // rule that draws the top there draws it here.
    el.innerHTML = `${head.topbar}<div class="sheet front">${head.nameplate}</div>`;
    document.body.append(el);
    const all = earTelegrams(el);
    if (all?.length) markEar(el, loadSeen(all));
    fitMasthead(el);
    return el;
  }

  const settled = (el, ms) => new Promise((resolve) => {
    let done = false;
    const end = () => { if (!done) { done = true; resolve(); } };
    el.addEventListener('transitionend', (e) => { if (e.target === el) end(); });
    setTimeout(end, ms);
  });

  /** Leave for `path`. glide() starts the camera's move and returns how long until the sheet
   *  should rise (ms); it isn't called under reduced motion. */
  async function leave(path, glide) {
    if (busy) return;
    busy = true;
    prefetch(path);
    sheet = makeSheet();
    const still = reduced();
    sheet.classList.toggle('fade', still);
    const lead = still ? 0 : glide();
    await document.fonts?.ready;
    fitMasthead(sheet);
    await new Promise((r) => setTimeout(r, lead));
    void sheet.offsetWidth; // start the transition from where the sheet is now
    sheet.classList.add('up');
    await settled(sheet, still ? 400 : 1000);
    onCovered?.(); // the world is out of sight: stop drawing it while the Gazette loads
    location.assign(path);
  }

  addEventListener('pageshow', (e) => {
    if (!e.persisted || !sheet) return;
    sheet.remove();
    sheet = null;
    busy = false;
    onReturn?.();
  });
  addEventListener('resize', () => { if (sheet) fitMasthead(sheet); });

  /** The island a reader is coming back from (html.from-gazette, set by boot.js), or null. */
  function arriving() {
    return root.classList.contains('from-gazette') ? root.dataset.from || null : null;
  }

  /** Slide the paper away (after the scene's first frame). */
  function arrive() {
    if (!root.classList.contains('from-gazette')) return Promise.resolve();
    root.classList.add('from-gazette-out');
    return new Promise((r) => setTimeout(() => {
      root.classList.remove('from-gazette', 'from-gazette-out');
      delete root.dataset.from;
      r();
    }, reduced() ? 250 : 800));
  }

  return { leave, prefetch, arriving, arrive };
}
