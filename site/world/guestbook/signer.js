// Signing, shared by the concepts: pick a piece from the tray, make it yours on a turntable (drag
// to turn it: the angle you leave it at is the way it faces on the island), write your entry, then
// see where it will stand. Nothing is saved: Sign hands the entry back to the concept, which keeps
// it as a pencil ghost in this browser (ghost.js).
//
//   const s = createSigner({ no, onStep, onDraft, onDone, onCancel, invitePrompt })
//   s.el · s.go(step) · s.draft
//   steps: 'tray' -> 'make' -> 'write' -> 'place' (the concept shows the spot) -> onDone(entry)
import { draw } from './turntable.js';
import { local, defaults } from '../knicks/kit.js';
import { MATS } from '../palette.js';
import { TRAY, model } from './pieces/index.js';
import { esc, slot } from './ui.js';

const ALL_STEPS = ['tray', 'make', 'write', 'place'];
const TITLES = { tray: 'Pick a knick-knack', make: 'Make it yours', write: 'Write your entry', place: 'Where it will stand' };
const SNAKE_KEY = 'gb-snake';
const NAME = (m) => m.name.replace(/^The /, '');
const fmtDate = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function createSigner({ no = 1, onStep = () => {}, onDraft = () => {}, onDone = () => {}, onCancel = () => {}, prompts = {}, compact = false, place = true } = {}) {
  // place: false skips the last step (the plain page: the island picks the spot)
  const STEPS = place ? ALL_STEPS : ALL_STEPS.slice(0, 3);
  const el = document.createElement('section');
  el.className = `gb-signer${compact ? ' gb-compact' : ''}`;
  el.setAttribute('aria-label', 'Sign the guestbook');
  const draft = { no, piece: null, choices: {}, facing: 0.35, name: '', site: '', place: '', message: '', hp: '' };
  let step = 'tray', spin = null;
  const snakeOpen = () => localStorage.getItem(SNAKE_KEY) === '1';

  function head() {
    const i = STEPS.indexOf(step);
    return `<header class="gb-s-head">
      <ol class="gb-steps">${STEPS.map((s, k) => `<li${k === i ? ' aria-current="step"' : k < i ? ' class="done"' : ''}>${k + 1}</li>`).join('')}</ol>
      <h2>${TITLES[step]}</h2>
      <button type="button" class="gb-x" aria-label="Close">×</button>
    </header>`;
  }
  function trayHtml() {
    return `${slot(prompts.tray || 'One line: what the knick-knack is for')}
      <ul class="gb-tray">${TRAY.map((m) => {
        const locked = m.secret && !snakeOpen();
        return `<li><button type="button" class="gb-pick${locked ? ' gb-locked' : ''}" data-id="${m.id}"${draft.piece === m.id ? ' aria-pressed="true"' : ''}>
          ${locked ? '<span class="gb-q">?</span>' : '<canvas class="gb-tthumb" aria-hidden="true"></canvas>'}<span>${locked ? 'A secret' : esc(NAME(m))}</span></button></li>`;
      }).join('')}</ul>`;
  }
  function swatch(mat) { return MATS[mat]?.top || MATS[mat]?.emit || '#ccc'; }
  function makeHtml() {
    const m = model(draft.piece);
    return `<div class="gb-make">
      <div class="gb-turn"><canvas class="gb-big" aria-label="${esc(NAME(m))}: drag to turn it" role="img"></canvas>
        <div class="gb-turnbar"><button type="button" class="gb-rot" data-d="-1" aria-label="Turn left">⟲</button><span>Drag to turn it. It will face this way on the island.</span><button type="button" class="gb-rot" data-d="1" aria-label="Turn right">⟳</button></div></div>
      <div class="gb-opts">${(m.options || []).map((o) => `<fieldset><legend>${esc(o.label)}</legend>${o.values.map((v) => {
        const [val, label] = o.type === 'choice' ? v : [v, v];
        const on = draft.choices[o.id] === val;
        return o.type === 'colour'
          ? `<button type="button" class="gb-sw" data-o="${o.id}" data-v="${val}" aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(label)}" data-c="${swatch(val)}"></button>`
          : `<button type="button" class="gb-chip" data-o="${o.id}" data-v="${val}" aria-pressed="${on}">${esc(label)}</button>`;
      }).join('')}</fieldset>`).join('') || '<p class="gb-hint">This one comes as it is.</p>'}</div>
    </div>`;
  }
  function writeHtml() {
    return `<form class="gb-form" novalidate>
      ${slot(prompts.write || 'One line: a prompt for what to write')}
      <label>Your name <input name="name" required maxlength="60" autocomplete="name" value="${esc(draft.name)}"></label>
      <label>Your website <small>optional</small><input name="site" maxlength="120" inputmode="url" autocomplete="url" value="${esc(draft.site)}"></label>
      <label>Where you're writing from <small>optional</small><input name="place" maxlength="60" value="${esc(draft.place)}"></label>
      <label>Your message <textarea name="message" rows="4" maxlength="500" required>${esc(draft.message)}</textarea><small class="gb-ctr"></small></label>
      <label class="gb-hp" aria-hidden="true">Leave this empty <input name="hp" tabindex="-1" autocomplete="off" value="${esc(draft.hp)}"></label>
    </form>`;
  }
  function placeHtml() {
    const m = model(draft.piece);
    return `<div class="gb-place">
      <p>Your ${esc(NAME(m).toLowerCase())} will stand where the pencil outline is.</p>
      ${slot(prompts.place || 'One line: what happens next (you read it, then it’s inked in)')}
    </div>`;
  }
  function footHtml() {
    const back = step === 'tray' ? '' : '<button type="button" class="gb-back">‹ Back</button>';
    const signBtn = '<button type="button" class="gb-fwd gb-do">Sign the guestbook</button>';
    const fwd = { tray: '', make: '<button type="button" class="gb-fwd">Next: write ›</button>', write: place ? '<button type="button" class="gb-fwd">Next: where it stands ›</button>' : signBtn, place: signBtn }[step];
    return `<footer class="gb-s-foot">${back}<span class="gb-status" role="status"></span>${fwd}</footer>`;
  }
  function render() {
    el.dataset.step = step;
    el.innerHTML = head() + `<div class="gb-s-body">${{ tray: trayHtml, make: makeHtml, write: writeHtml, place: placeHtml }[step]()}</div>` + footHtml();
    if (step === 'tray') requestAnimationFrame(paintTray); // once it's in the page and has a size
    if (step === 'make') { el.querySelectorAll('[data-c]').forEach((b) => b.style.setProperty('--c', b.dataset.c)); startSpin(); } // CSSOM, not style attributes (the CSP)
    if (step === 'write') counter();
    onStep(step, draft);
  }
  function fit(c) {
    // layout size, not the box on screen: a concept may be scaling the signer as it flies in
    const w = c.offsetWidth, hh = c.offsetHeight, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = Math.max(1, w * dpr); c.height = Math.max(1, hh * dpr);
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [ctx, w, hh];
  }
  function paintTray() {
    const dev = document.body.classList.contains('dev');
    el.querySelectorAll('.gb-pick:not(.gb-locked)').forEach((b) => {
      const m = model(b.dataset.id), [ctx, w, h] = fit(b.querySelector('canvas'));
      draw(ctx, local(m, defaults(m)), w, h, { facing: 0.35, where: (m.where || ['land'])[0], dev });
    });
  }
  function paintBig() {
    const c = el.querySelector('.gb-big');
    if (!c) return;
    const m = model(draft.piece), [ctx, w, h] = fit(c);
    draw(ctx, local(m, draft.choices), w, h, { facing: draft.facing, where: (m.where || ['land'])[0], dev: document.body.classList.contains('dev') });
  }
  function startSpin() {
    requestAnimationFrame(paintBig);
    const c = el.querySelector('.gb-big');
    let drag = null;
    c.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, f: draft.facing }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!drag) return; draft.facing = drag.f + (e.clientX - drag.x) * 0.018; paintBig(); });
    const end = () => { if (drag) { drag = null; onDraft(draft); } };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.tabIndex = 0;
    c.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); turn(e.key === 'ArrowLeft' ? -1 : 1); } });
  }
  function turn(d) {
    const from = draft.facing, to = from + d * (Math.PI / 6), t0 = performance.now();
    cancelAnimationFrame(spin);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { draft.facing = to; paintBig(); onDraft(draft); return; }
    const step = (now) => { const k = Math.min(1, (now - t0) / 260); draft.facing = from + (to - from) * (1 - (1 - k) ** 3); paintBig(); if (k < 1) spin = requestAnimationFrame(step); else onDraft(draft); };
    spin = requestAnimationFrame(step);
  }
  function counter() {
    const t = el.querySelector('textarea'), c = el.querySelector('.gb-ctr');
    const up = () => { c.textContent = `${t.value.length} / 500`; };
    up(); t.addEventListener('input', up);
  }
  function readForm() {
    const f = el.querySelector('.gb-form');
    if (!f) return true;
    for (const k of ['name', 'site', 'place', 'message', 'hp']) draft[k] = f.elements[k].value.trim();
    draft.site = draft.site.replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (!draft.name || !draft.message) { (draft.name ? f.elements.message : f.elements.name).focus(); f.classList.add('gb-tried'); return false; }
    return true;
  }
  function go(s) { if (step === 'write' && s !== 'write') readForm(); step = s; render(); }

  let taps = 0;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('gb-x')) return onCancel();
    if (b.classList.contains('gb-pick')) {
      if (b.classList.contains('gb-locked')) { // the prototype's way in: the Konami code, or five taps
        if (++taps >= 5) { localStorage.setItem(SNAKE_KEY, '1'); render(); }
        return;
      }
      draft.piece = b.dataset.id;
      draft.choices = defaults(model(draft.piece));
      onDraft(draft);
      return go('make');
    }
    if (b.classList.contains('gb-sw') || b.classList.contains('gb-chip')) {
      draft.choices[b.dataset.o] = b.dataset.v;
      el.querySelectorAll(`[data-o="${b.dataset.o}"]`).forEach((x) => x.setAttribute('aria-pressed', x === b));
      paintBig(); onDraft(draft); return;
    }
    if (b.classList.contains('gb-rot')) return turn(+b.dataset.d);
    if (b.classList.contains('gb-back')) return go(STEPS[STEPS.indexOf(step) - 1]);
    if (b.classList.contains('gb-do')) {
      if (step === 'write' && !readForm()) return;
      const status = el.querySelector('.gb-status');
      b.disabled = true; status.textContent = 'Sending…'; status.classList.remove('gb-err');
      Promise.resolve(onDone({ ...draft, date: fmtDate(), pending: true }))
        .then(() => { if (el.isConnected) status.textContent = ''; })
        .catch((err) => { status.textContent = err?.message || 'That didn’t send. Try again.'; status.classList.add('gb-err'); })
        .finally(() => { b.disabled = false; });
      return;
    }
    if (b.classList.contains('gb-fwd')) { if (step === 'write' && !readForm()) return; return go(STEPS[STEPS.indexOf(step) + 1]); }
  });
  // the Konami code unlocks the snake, as it will on the site
  const K = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let ki = 0;
  addEventListener('keydown', (e) => { ki = e.key === K[ki] ? ki + 1 : e.key === K[0] ? 1 : 0; if (ki === K.length) { ki = 0; localStorage.setItem(SNAKE_KEY, '1'); if (step === 'tray') render(); } });
  new ResizeObserver(() => (step === 'tray' ? paintTray() : step === 'make' ? paintBig() : null)).observe(el);
  render();
  return { el, go, draft, step: () => step, repaint: () => (step === 'tray' ? paintTray() : step === 'make' ? paintBig() : null) };
}
