// The study, alive: one controller the concepts share. It keeps the room's state (the lamp, the
// drawer, the clock, the pets, the snake), rebuilds the static room only when something in it changes,
// runs the frame loop (30 fps at most; none under reduced motion), and answers taps with the eggs
// Ben kept (docs/sections/about.md, "After Ben's answers"):
//
//   ★ Pepper by the fire · Big Boy pounces · Bramble sits on the bio · the computer opens the console ·
//     the fire keeps time · the window · the mantel clock · a breadboard · a handheld on charge ·
//     the garter snake
//   ✓ Big Boy's zoomies · name tags · the desk lamp · the locked drawer · a mushroom on the sill ·
//     the server under the desk · the bookshelf · the Konami code indoors · seasonal touches
//   + Claude appears (Ben's idea)
//
//   const room = createRoom({ W, canvas, host, build, view, words, eggs, cam })
//     build(look, state) -> the static scene (furniture.js study() or a concept's own room)
//     view() -> { turn, fit, center, keepWalls, bg }  (the concept's camera, read every frame)
//     words: 'full' (a name and a copy slot on every tag) | 'name' (names only) | 'none'
//     eggs: { zoomies, drawer, bramble: 'armchair' | 'keyboard' | 'away' }
//   room.tap(x, y) / room.point(x, y): canvas CSS px.  room.state, room.painter, room.redraw()
import { KIT } from '../../../../site/world/knicks/kit.js';
import { FRONT } from '../../../../site/world/knicks/kit.js';
import { C as ISO_C, S as ISO_S } from '../../../../site/world/iso.js';
import { createPainter, ISO } from './paint.js';
import { liveOf } from './live.js';
import { petMeshes, petHit, NAMES } from './pets.js';
import { snake } from './furniture.js';
import { sfx } from './sounds.js';
import { BOOKS, POST } from './books.js';
import { esc, slot, h, clamp, smooth, reducedMotion } from './ui.js';

/** Each egg's tag: a name, a line of facts (labels, not prose), the copy slot's prompt, a link. */
export const TAGS = {
  pepper: { name: 'Pepper', slot: 'One line: Pepper' },
  bigboy: { name: 'Big Boy', slot: 'One line: Big Boy' },
  bramble: { name: 'Bramble', slot: 'One line: Bramble' },
  breadboard: { name: 'A breadboard', slot: 'One line: the breadboard', link: ['Bit by Bit', '/projects/bit-by-bit/'] },
  handheld: { name: 'A handheld', slot: 'One line: the handheld', link: ['Unciv controller support', '/projects/unciv/'] },
  server: { name: 'The server under the desk', slot: 'One line: the server', link: ['Home server', '/projects/home-server/'] },
  mushroom: { name: 'A mushroom', slot: 'One line: the mushroom', link: ['Mosswick', '/projects/mosswick/'] },
  claude: { name: 'Claude', slot: 'One line about Claude' },
  barn: { name: 'The print', slot: 'One line: the print' },
  snake: { name: 'The garter snake', slot: 'One line: the snake' },
  window: { name: 'The window' },
  fire: { name: 'The fire' },
  clock: { name: 'The mantel clock', link: ['Time Travel', '/projects/time-travel/'] },
};
const FIRE_WORD = { lit: 'Lit', low: 'Low', embers: 'Embers', cold: 'Cold grate' };
const hhmm = (h) => { h = ((h % 24) + 24) % 24; return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; };
const bits = (n) => n.toString(2).padStart(8, '0');

export function createRoom({ W, canvas, host = document.body, build, view, words = 'full', eggs = {}, cam = ISO, onTapExtra = null, onTag = null, claudeMoment = null, adjust = null }) {
  // adjust(look) -> look: a concept's own touch on the live look (02's volvelle sets the season)
  const lookNow = () => (adjust ? adjust(liveOf(W)) : liveOf(W));
  const painter = createPainter(canvas, cam);
  const reduced = () => reducedMotion() || W?.reduced?.();
  const T0 = performance.now();
  let t = 0, last = 0, raf = 0, running = false;

  // ---------- state ----------
  const visits = (() => { try { const v = (+localStorage.getItem('about-visits') || 0) + 1; localStorage.setItem('about-visits', String(v)); return v; } catch { return 1; } })();
  const state = {
    lampOn: false, drawerOpen: false, drawerUnlocked: false, drawerTries: 0,
    spins: [], spinFrom: 0, spinT: -9,
    handheldUntil: -9, pepperUntil: -9, konamiT: -99,
    sparkT: -9, critterT: -9,
    snake: { peek: 0, next: 9 + Math.random() * 6, until: 0, ducking: false },
    bigboy: { at: null, heading: -2.4, mode: 'crouch', t0: 0, from: null, to: null, path: null, look: null },
    bramble: { mode: eggs.bramble || 'armchair' },
    mushroom: Math.min(4, visits - 1),
    look: lookNow(),
    extraKey: '', // a concept's own part of the rebuild key (02: the pop-up's state)
  };
  let scene = null, sceneKey = '';
  function rebuild(force = false) {
    const L = state.look;
    const key = [state.lampOn, state.drawerOpen, L.fire, L.seasonal, state.mushroom, W?.isDev?.(), state.extraKey].join('|');
    if (!force && key === sceneKey) return;
    sceneKey = key;
    scene = build(L, state);
    painter.set(scene);
    if (!state.bigboy.at) state.bigboy.at = (scene.anchors.bigboy || [10, 0, 0]).slice();
  }
  rebuild(true);
  const relook = () => { state.look = { ...lookNow(), cranes: state.look.cranes }; rebuild(); };
  W?.onAmb?.(() => { relook(); redraw(); });
  setInterval(relook, 30000);

  // ---------- the pets this frame ----------
  function pets(tt) {
    const out = [], hits = [];
    const A = scene.anchors;
    const kon = tt - state.konamiT < 5;
    // Pepper, asleep on the hearth rug; tapped, one eye opens and the tail thumps twice
    if (A.pepper) {
      const awake = tt < state.pepperUntil;
      const m = petMeshes('pepper', { pose: kon ? 'sphinx' : 'sleep', eyes: awake ? 'open' : 'closed' }, reduced() ? 0 : tt, A.pepper, A.pepperHeading ?? 1.9);
      out.push(...m); hits.push(petHit('pepper', m));
    }
    // Big Boy: watching (he turns to your pointer), pouncing on where you tap, or the zoomies
    const B = state.bigboy;
    if (B.at && A.bigboy) {
      let m;
      if (B.mode === 'pounce') {
        const e = tt - B.t0, c = 0.35 + e / 4;
        if (c >= 1) { B.mode = 'crouch'; B.at = B.to.slice(); }
        else {
          const D = Math.hypot(B.to[0] - B.from[0], B.to[1] - B.from[1]);
          const f = c < 0.62 ? 0 : c < 0.8 ? (c - 0.62) / 0.18 : 1;
          const s2 = c < 0.8 ? 0 : smooth((c - 0.8) / 0.2);
          const dxModel = c < 0.62 ? 0 : c < 0.8 ? 4.5 * f : 4.5 * (1 - s2);
          const dist = D * f - dxModel;
          const ux = (B.to[0] - B.from[0]) / (D || 1), uy = (B.to[1] - B.from[1]) / (D || 1);
          m = petMeshes('bigboy', { pose: 'pounce' }, 1.4 + e, [B.from[0] + ux * dist, B.from[1] + uy * dist, B.from[2] || 0], B.heading);
        }
      }
      if (B.mode === 'zoom') {
        const p = along(B.path, (tt - B.t0) * 34);
        if (!p) { B.mode = 'crouch'; B.at = B.path.at(-1).slice(); B.heading = B.endHeading ?? B.heading; }
        else { B.heading = p.heading; m = petMeshes('bigboy', { pose: 'run' }, tt, p.at, p.heading, { pitch: p.pitch }); }
      }
      if (B.mode === 'crouch' && !m) {
        if (B.look && !reduced()) {
          const want = Math.atan2(B.look[1] - B.at[1], B.look[0] - B.at[0]);
          let d = ((want - B.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          B.heading += clamp(d, -0.08, 0.08);
        }
        m = petMeshes('bigboy', { pose: kon ? 'sit' : 'crouch' }, reduced() ? 0 : tt, B.at, B.heading);
      }
      if (m) { out.push(...m); hits.push(petHit('bigboy', m)); }
    }
    // Bramble: loafing on the armchair (until she goes to sit on what you're reading), or on the keyboard
    const R = state.bramble;
    if (R.mode === 'armchair' && A.armchair) {
      const m = petMeshes('bramble', { pose: kon ? 'sit' : 'loaf' }, reduced() ? 0 : tt, A.armchair, A.brambleHeading ?? -0.6);
      out.push(...m); hits.push(petHit('bramble', m));
    } else if (R.mode === 'keyboard' && A.keyboard && !painter.culled().has(A.keyboardWall)) {
      const m = petMeshes('bramble', { pose: kon ? 'sit' : 'stare' }, reduced() ? 0 : tt, A.keyboard, A.keyboardHeading ?? 0);
      out.push(...m); hits.push(petHit('bramble', m));
    }
    // the garter snake, peeking out of its gap now and then
    const S = state.snake;
    if (A.snake && !reduced() && !painter.culled().has(A.snakeWall || 'back')) {
      if (!S.until && tt > S.next) { S.until = tt + 3.2; }
      if (S.until) {
        const left = S.until - tt;
        S.peek = S.ducking ? Math.max(0, S.peek - 0.12) : clamp(Math.min((tt - (S.until - 3.2)) * 1.6, left * 1.2));
        if (left <= 0 || (S.ducking && S.peek <= 0)) { S.until = 0; S.ducking = false; S.peek = 0; S.next = tt + 12 + Math.random() * 10; }
      }
      const sn = snake(KIT, A.snake, S.peek, tt);
      out.push(...sn.meshes); if (sn.hits && S.peek > 0.3) hits.push(...sn.hits);
    }
    return { meshes: out, hits };
  }

  // ---------- drawing ----------
  let frameHits = [];
  function draw() {
    rebuild();
    const v = view();
    const p = pets(t);
    frameHits = p.hits;
    const L = state.look;
    const cr = t - state.konamiT;
    L.cranes = cr >= 0 && cr < 5 ? cr / 5 : null;
    const spinE = t - state.spinT;
    const clockSpin = spinE < 1.6 ? smooth(spinE / 1.6) * Math.PI * 4 : 0;
    const halos = [];
    const A = scene.anchors;
    if (A.fire && L.fire !== 'cold') halos.push({ wall: A.fireWall || 'left', at: A.fire, r: L.fire === 'lit' ? 30 : L.fire === 'low' ? 20 : 11, a: L.fire === 'embers' ? 0.3 : 0.5 * (0.85 + 0.15 * Math.sin(t * 6)) });
    if (state.lampOn && A.lampPool) halos.push({ at: A.lampPool, r: 22, a: 0.55 });
    if (A.monitor) halos.push({ at: A.monitor, r: 7, a: 0.25 });
    painter.draw({
      turn: v.turn || 0, fit: v.fit, center: v.center || [0, 0], keepWalls: !!v.keepWalls, bg: v.bg ?? null,
      dyn: [...p.meshes, ...(v.dyn ? v.dyn(t) : [])], look: L, t: reduced() ? 0.5 : t, lampOn: state.lampOn, dev: !!W?.isDev?.(), halos,
      state: { clockSpin, handheldOn: t < state.handheldUntil },
    });
    v.after?.(painter, t);
    if (tagFor) placeTag();
  }
  function frame(now) {
    raf = 0;
    if (!running) return;
    if (now - last >= 32) { last = now; t = (now - T0) / 1000; tick(); draw(); }
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    // the zoomies, now and then (and only when no tag is open and nothing else is happening)
    const B = state.bigboy;
    if (eggs.zoomies && !reduced() && B.mode === 'crouch' && !tagFor && t > (state.nextZoom ??= 40 + Math.random() * 25)) { zoomies(); }
  }
  const redraw = () => { t = (performance.now() - T0) / 1000; draw(); };

  // ---------- the zoomies: a dash round the rug, up the bookcase, a leap down, home ----------
  function zoomies() {
    const B = state.bigboy, A = scene.anchors;
    const home = B.at.slice(), shelf = A.shelfClimb || [-30, 22, 0];
    const path = A.zoomPath ? A.zoomPath(home) : [home, [8, 4, 0], [14, 30, 0], [-6, 30, 0], [shelf[0] + 6, shelf[1] - 4, 0], [shelf[0] + 2.5, shelf[1], 0], [shelf[0] + 1.5, shelf[1], 22], [shelf[0] + 2.5, shelf[1], 34], [shelf[0] + 14, shelf[1] - 8, 10], [shelf[0] + 20, shelf[1] - 12, 0], [4, -6, 0], home];
    B.path = path; B.t0 = t; B.mode = 'zoom'; B.endHeading = B.heading;
    state.nextZoom = t + 45 + Math.random() * 30;
    if (reduced()) { B.mode = 'crouch'; }
  }
  /** The point `d` units along a polyline: { at, heading, pitch }, or null past its end. */
  function along(path, d) {
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (d <= L) {
        const f = d / L, xy = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const heading = xy > 0.5 ? Math.atan2(b[1] - a[1], b[0] - a[0]) : Math.PI; // straight up: facing the shelf
        return { at: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], heading, pitch: Math.atan2(b[2] - a[2], Math.max(0.6, xy)) * 0.9 };
      }
      d -= L;
    }
    return null;
  }

  // ---------- picking a floor point under the pointer (Big Boy watches it; a tap is where he pounces) ----------
  function floorAt(x, y, z = 0) {
    if (cam !== ISO) return null;
    const v = view(), f = v.fit; if (!f?.s) return null;
    const X = (x - f.ox) / f.s, Y = (y - f.oy) / f.s;
    const a = X / ISO_C, b = (Y + z) / ISO_S;
    const xr = (a + b) / 2, yr = (b - a) / 2;
    const c = v.center || [0, 0], ang = -((v.turn || 0) + FRONT), cs = Math.cos(ang), sn = Math.sin(ang);
    return [c[0] + (xr - c[0]) * cs - (yr - c[1]) * sn, c[1] + (xr - c[0]) * sn + (yr - c[1]) * cs, z];
  }

  // ---------- tags: a paper label by the thing tapped, with a copy slot for Ben's line ----------
  const tagEl = h(`<div class="ab-tag" role="dialog" aria-live="polite" hidden></div>`);
  host.append(tagEl);
  let tagFor = null;
  function tag(hit, content) {
    if (!content) { closeTag(); return; }
    tagFor = hit;
    const c = typeof content === 'string' ? content : tagHtml(content);
    tagEl.innerHTML = `<button type="button" class="ab-tag-x" aria-label="Close">×</button>${c}`;
    tagEl.hidden = false;
    tagEl.querySelector('.ab-tag-x').addEventListener('click', closeTag);
    for (const a of tagEl.querySelectorAll('a[data-go]')) a.addEventListener('click', (e) => { e.preventDefault(); W?.go?.(a.dataset.go); });
    placeTag();
    onTag?.(hit, tagEl);
  }
  function tagHtml({ name, meta, slotText, link, html }) {
    return `<p class="ab-tag-n">${esc(name)}</p>${meta ? `<p class="ab-tag-m">${esc(meta)}</p>` : ''}${html || ''}${slotText && words === 'full' ? slot(slotText, 'ab-tag-s') : ''}${link ? `<p class="ab-tag-l"><a href="${esc(link[1])}" data-go="${esc(link[1])}">${esc(link[0])} ›</a></p>` : ''}`;
  }
  function placeTag() {
    if (!tagFor) return;
    const b = tagFor.pts ? painter.boxOf(tagFor) : tagFor;
    const r = canvas.getBoundingClientRect(), hr = host.getBoundingClientRect();
    const tw = tagEl.offsetWidth, th = tagEl.offsetHeight;
    let x = r.left - hr.left + b.cx - tw / 2, y = r.top - hr.top + b.y - th - 10;
    if (y < 8) y = r.top - hr.top + b.y + b.h + 10;
    x = clamp(x, 8, hr.width - tw - 8); y = clamp(y, 8, hr.height - th - 8);
    tagEl.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
  }
  function closeTag() { tagFor = null; tagEl.hidden = true; }

  // ---------- the eggs ----------
  const T = (id, extra = {}) => (words === 'none' ? null : { name: TAGS[id]?.name || id, slotText: TAGS[id]?.slot, link: TAGS[id]?.link, ...extra });
  function tap(x, y) {
    const hit = painter.hit(x, y, frameHits);
    if (onTapExtra && onTapExtra(hit, x, y)) return true;
    const id = hit?.id || '';
    const L = state.look;
    if (id === 'pepper') { state.pepperUntil = t + 2.2; sfx.thump(); tag(hit, T('pepper')); return true; }
    if (id === 'bigboy') { sfx.purr(1); tag(hit, T('bigboy')); return true; }
    if (id === 'bramble') { sfx.purr(1.6); tag(hit, T('bramble')); return true; }
    if (id === 'snake') { state.snake.ducking = true; sfx.hiss(); tag(hit, T('snake')); return true; }
    if (id === 'computer') {
      closeTag();
      const go = () => W?.console?.()?.open();
      if (W && !W.isDev()) { W.setMode(true); setTimeout(go, reduced() ? 50 : 1300); } else go();
      return true;
    }
    if (id === 'lamp') { state.lampOn = !state.lampOn; sfx.click(); redraw(); return true; }
    if (id === 'clock') {
      state.spinT = t; sfx.ratchet();
      state.spins = [...state.spins.filter((s) => t - s < 12), t];
      if (eggs.drawer && state.spins.length >= 3 && !state.drawerUnlocked) { state.drawerUnlocked = true; setTimeout(() => sfx.click(), 1700); }
      tag(hit, T('clock', { meta: `Your time: ${hhmm(L.hour)}` }));
      return true;
    }
    if (id === 'drawer' && eggs.drawer) {
      if (state.drawerOpen) { state.drawerOpen = false; sfx.drawer(); closeTag(); return true; }
      if (!state.drawerUnlocked) {
        state.drawerTries++;
        canvas.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(2px)' }, { transform: 'translateX(0)' }], { duration: 180 });
        tag(hit, { name: 'Locked', meta: state.drawerTries >= 2 ? 'Some things only open if you turn back time.' : null });
        return true;
      }
      state.drawerOpen = true; sfx.drawer(); rebuild();
      setTimeout(() => tag({ id: 'note', pts: [scene.anchors.note || hit.pts[0]] }, { name: 'The note in the drawer', slotText: 'The note in the drawer', html: words !== 'full' ? '<p class="ab-tag-m">(Ben’s note goes here)</p>' : '' }), 200);
      return true;
    }
    if (id === 'breadboard') { tag(hit, T('breadboard', { meta: `Counting: ${bits(Math.floor(t) % 256)}` })); return true; }
    if (id === 'handheld') { state.handheldUntil = t + 9; sfx.blip(); tag(hit, T('handheld')); return true; }
    if (id === 'server') { sfx.whir(); tag(hit, T('server')); return true; }
    if (id === 'mushroom') { tag(hit, T('mushroom', { meta: visits > 1 ? `Your visit no. ${visits}: it grows each time` : 'Your first visit' })); return true; }
    if (id === 'window') { tag(hit, T('window', { meta: `${L.night ? 'Night' : 'Daylight'} · ${L.kind} · ${L.season}` })); return true; }
    if (id === 'fire' || id === 'stove') { sfx.crackle(); tag(hit, T('fire', { meta: `${FIRE_WORD[L.fire]} · ${hhmm(L.hour)} · ${L.season}` })); return true; }
    if (id === 'claude') { state.sparkT = t; claudeMoment?.(t); sfx.blip(); tag(hit, T('claude')); return true; }
    if (id === 'barn') { tag(hit, T('barn')); return true; }
    if (id.startsWith('book:')) {
      const b = BOOKS[+id.slice(5)];
      if (b) tag(hit, `<p class="ab-tag-n"><i>${esc(b.title)}</i></p><p class="ab-tag-m">${esc(b.author)}</p><p class="ab-stars" aria-label="${b.stars} of 5">${'★'.repeat(b.stars)}<span>${'★'.repeat(5 - b.stars)}</span></p><p class="ab-tag-l"><a href="${POST.path}" data-go="${POST.path}">${esc(POST.title)} ›</a></p>`);
      return true;
    }
    if (id.startsWith('memex:')) { tag(hit, `<p class="ab-tag-n">Lately, from Memex</p><p class="ab-tag-m">A stand-in: the real shelf would fill from Memex (what Ben’s reading and watching), live or curated.</p>`); return true; }
    // the floor near Big Boy: he pounces on the spot
    const fp = floorAt(x, y);
    const B = state.bigboy;
    if (fp && B.mode === 'crouch' && B.at && !hit) {
      const d = Math.hypot(fp[0] - B.at[0], fp[1] - B.at[1]);
      if (d < 30 && d > 3) { pounce(fp); closeTag(); return true; }
    }
    closeTag();
    return false;
  }
  function pounce(to) {
    const B = state.bigboy, rm = scene.anchors.floorRect || [-30, -36, 36, 30];
    to = [clamp(to[0], rm[0], rm[2]), clamp(to[1], rm[1], rm[3]), 0];
    const D = Math.hypot(to[0] - B.at[0], to[1] - B.at[1]);
    if (D > 20) { const f = 20 / D; to = [B.at[0] + (to[0] - B.at[0]) * f, B.at[1] + (to[1] - B.at[1]) * f, 0]; }
    B.heading = Math.atan2(to[1] - B.at[1], to[0] - B.at[0]);
    if (reduced()) { B.at = to; redraw(); return; }
    B.from = B.at.slice(); B.to = to; B.t0 = t; B.mode = 'pounce';
  }
  function point(x, y) { const fp = floorAt(x, y); if (fp) state.bigboy.look = fp; }
  W?.onKonami?.(() => { state.konamiT = t; state.pepperUntil = t + 5; if (reduced()) redraw(); });

  const api = {
    painter, state, tap, point, tag, closeTag, redraw, floorAt, zoomies, pounce, canvas,
    get scene() { return scene; },
    get t() { return t; },
    get tagOpen() { return !!tagFor; },
    start() { if (running) return; running = true; if (reduced()) { redraw(); return; } raf = requestAnimationFrame(frame); },
    stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; closeTag(); },
    rebuild: () => rebuild(true),
    relook: () => { relook(); redraw(); },
    /** For tests: a hit's screen box by id (pets and the snake included). */
    /** What a tap at (x, y) would find (canvas CSS px), without tapping: for stacked rooms (the tunnel book). */
    hitAt: (x, y) => painter.hit(x, y, frameHits),
    where: (id) => { const hh = [...painter.scene.hits, ...frameHits].find((x) => x.id === id && !painter.culled().has(x.wall) && !painter.culled().has(x.withWall)); return hh ? painter.boxOf(hh) : null; },
  };
  window.__aboutRoom = api; // the prototypes' test hook
  return api;
}
