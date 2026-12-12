// The Gazette's script. Everything it touches is already in the prerendered page, so the paper
// reads the same without it. It only:
//   - fits the masthead to the width (fit.js);
//   - remembers which telegrams this browser has seen (localStorage), marks the new ones on the
//     front page, and on the Wire prints them onto their slips as they "arrive" (r3-02's tape);
//   - notes a trip back to the world, so the world opens settled on the Writing island.

import { fitMasthead } from './fit.js';
import { earTelegrams, loadSeen, markEar, saveSeen } from './seen.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- the masthead ----------
fitMasthead();
document.fonts?.ready.then(() => fitMasthead());
addEventListener('resize', () => fitMasthead());

// ---------- back to the world ----------
for (const a of $$('[data-back-to-world]')) {
  a.addEventListener('click', () => {
    try { sessionStorage.setItem('br:from', 'writing'); } catch {}
  });
}

// ---------- which telegrams are new ----------
// Every telegram's slug, newest first: the front page's ear carries them; the Wire lists them all.
const all = earTelegrams() ?? $$('.slip[data-telegram]').map((s) => s.dataset.telegram);
const seen = all.length ? loadSeen(all) : new Set();

// The front page: "New" on the pinned slips, and the ear's count.
for (const slip of $$('.pin-slip[data-telegram]')) slip.classList.toggle('is-new', !seen.has(slip.dataset.telegram));
markEar(document, seen);

// ---------- the Wire: new telegrams arrive ----------
// (Started at the very end of this module, once everything below is defined.)

/** Wraps every letter of a slip's message in a hidden span; returns them in order and an undo. */
function prepare(slip) {
  const texts = $$('.tape-text', slip);
  const before = texts.map((t) => t.innerHTML);
  const chars = [];
  for (const t of texts) {
    const walk = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    for (const n of nodes) {
      const frag = document.createDocumentFragment();
      for (const ch of n.data) {
        if (/\s/.test(ch)) { frag.append(ch); continue; }
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = ch;
        frag.append(s);
        chars.push(s);
      }
      n.replaceWith(frag);
    }
  }
  const stop = $('.stop', slip);
  if (stop) { stop.classList.add('ch'); chars.push(stop); }
  return {
    chars,
    undo() {
      texts.forEach((t, i) => (t.innerHTML = before[i]));
      stop?.classList.remove('ch', 'on');
    },
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function receive(fresh) {
  const status = $('.wire-status');
  const text = $('.wire-status-text');
  const lamp = $('.lamp');
  const btn = $('.receive-all');
  status.hidden = false;
  if (!fresh.length) {
    text.textContent = 'Line idle · nothing new';
    return;
  }
  let fast = reduced;
  btn.disabled = false;
  btn.addEventListener('click', () => { fast = true; });
  // Hide every new message first, so none shows before its turn.
  const jobs = fresh.map((slip) => {
    slip.classList.add('fresh');
    return { slip, ...prepare(slip) };
  });
  lamp.classList.add('on');
  for (let i = 0; i < jobs.length; i++) {
    const { slip, chars, undo } = jobs[i];
    text.textContent = `Receiving ${i + 1} of ${jobs.length}`;
    if (!fast) await sleep(i ? 420 : 650);
    // About 3.5 seconds a telegram, however long: 40 ms a letter for short ones, faster for long.
    const per = Math.max(6, Math.min(40, 3500 / Math.max(1, chars.length)));
    for (const c of chars) {
      if (fast) break;
      c.classList.add('on');
      lamp.classList.toggle('blink');
      await sleep(per);
    }
    undo();
    slip.classList.add('done');
    seen.add(slip.dataset.telegram);
    saveSeen(seen);
  }
  lamp.classList.remove('on', 'blink');
  text.textContent = `Line idle · ${jobs.length} received`;
  btn.disabled = true;
}

const slips = $$('.gz-wire .slip[data-telegram]');
if (slips.length) receive(slips.filter((s) => !seen.has(s.dataset.telegram)));
