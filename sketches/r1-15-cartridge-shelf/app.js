import { PROJECTS, art, lidDiagram } from "./art.js";

const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const D = (ms) => (reduced ? 0 : ms);
const GLIDE = "cubic-bezier(0.22, 0.61, 0.25, 1)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ACCENT = { memex: "#a594c7", hard17: "#e0685c", mosswick: "#d98a4e", monoco: "#a594c7", lumiere: "#e8963c",
  flight: "#9fb0c2", agent: "#a3ae8a", timetravel: "#c98478", unciv: "#a594c7" };

const track = $("#track"), scroller = $("#shelfScroll"), region = $("#shelfRegion");
const stage = $("#stage"), dim = $("#dim"), ctl = $("#ctl"), fly = $("#fly"), well = $("#well");
const screen = $("#screen"), card = $("#card"), ejectBtn = $("#eject"), ledRead = $("#ledRead"), reader = $("#reader");
const bOpen = $("#bOpen"), bBack = $("#bBack"), bInsert = $("#bInsert"), ctlHint = $("#ctlHint");

/* ------------------------------------------------------------------ audio */
let ac = null;
let soundOn = localStorage.getItem("r115-sound") !== "off";
const sndBtn = $("#snd");
sndBtn.setAttribute("aria-pressed", String(soundOn));
sndBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  localStorage.setItem("r115-sound", soundOn ? "on" : "off");
  sndBtn.setAttribute("aria-pressed", String(soundOn));
  if (soundOn) tick();
});
// Audio context only exists after the first user gesture.
const wake = () => { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); };
addEventListener("pointerdown", wake, true);
addEventListener("keydown", wake, true);
const live = () => ac && soundOn && ac.state === "running";
let noiseBuf = null;
function noise(dur) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  return s;
}
function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function burst({ type = "bandpass", f = 2500, q = 3, peak = 0.4, dur = 0.04, at = 0, a = 0.002 }) {
  if (!live()) return;
  const t = ac.currentTime + at, n = noise(), fl = ac.createBiquadFilter(), g = ac.createGain();
  fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  env(g, t, a, peak, dur);
  n.connect(fl).connect(g).connect(ac.destination); n.start(t); n.stop(t + dur + 0.02);
}
function tone({ f0 = 160, f1 = 60, dur = 0.12, peak = 0.5, at = 0, type = "sine" }) {
  if (!live()) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, 0.003, peak, dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}
const tick = () => { burst({ f: 3200, q: 5, peak: 0.25, dur: 0.025 }); tone({ f0: 1900, f1: 1200, dur: 0.03, peak: 0.08 }); };
const cardboard = (at = 0) => { burst({ type: "lowpass", f: 700, q: 0.6, peak: 0.22, dur: 0.22, a: 0.03, at }); tone({ f0: 110, f1: 70, dur: 0.09, peak: 0.18, at: at + 0.12 }); };
const slideSnd = (dur = 0.4, at = 0) => burst({ type: "bandpass", f: 1400, q: 0.7, peak: 0.07, dur, a: dur * 0.5, at });
const latch = () => {
  burst({ f: 4200, q: 6, peak: 0.45, dur: 0.02 });
  tone({ f0: 180, f1: 55, dur: 0.11, peak: 0.6 });
  burst({ f: 2600, q: 8, peak: 0.3, dur: 0.018, at: 0.055 });
  tone({ f0: 1320, f1: 1320, dur: 0.06, peak: 0.03, at: 0.5, type: "square" });
  tone({ f0: 1760, f1: 1760, dur: 0.09, peak: 0.03, at: 0.58, type: "square" });
};
const spring = () => { burst({ f: 3000, q: 4, peak: 0.35, dur: 0.02 }); tone({ f0: 300, f1: 900, dur: 0.16, peak: 0.12, type: "triangle", at: 0.01 }); };

/* --------------------------------------------------------------- builders */
const defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.style.position = "absolute";
defs.innerHTML = `<defs>
  <linearGradient id="cg-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6e1d9"/><stop offset=".55" stop-color="#d3cdc4"/><stop offset="1" stop-color="#bfb8ae"/></linearGradient>
  <linearGradient id="cg-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".12" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>
  <linearGradient id="cg-rec" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9f998f"/><stop offset=".2" stop-color="#b3ada4"/><stop offset="1" stop-color="#bcb6ad"/></linearGradient>
</defs>`;
document.body.prepend(defs);

const CART_PATH = "M14 10 H57 A18 18 0 0 0 93 10 H136 Q146 10 146 20 V156 Q146 166 136 166 H14 Q4 166 4 156 V20 Q4 10 14 10 Z";
function makeCart(p) {
  const el = document.createElement("div");
  el.className = "cart";
  el.style.setProperty("--base", p.base);
  let ridges = "";
  for (let i = 0; i < 3; i++) ridges += `<rect x="13" y="${15 + i * 4}" width="38" height="1.6" rx=".8" fill="#000" opacity=".13"/><rect x="99" y="${15 + i * 4}" width="38" height="1.6" rx=".8" fill="#000" opacity=".13"/>`;
  el.innerHTML = `<svg class="body" viewBox="0 0 150 170" aria-hidden="true">
      <path d="${CART_PATH}" fill="#000" opacity=".22" transform="translate(0 4)" style="filter:blur(3px)"/>
      <path d="${CART_PATH}" fill="url(#cg-body)" stroke="#9d978d" stroke-width="1"/>
      <path d="${CART_PATH}" fill="url(#cg-side)"/>
      ${ridges}
      <rect x="10" y="32" width="130" height="6" rx="3" fill="#6c5a8e"/>
      <rect x="10" y="32" width="130" height="2" rx="1" fill="#fff" opacity=".25"/>
      <rect x="18" y="43" width="114" height="96" rx="8" fill="url(#cg-rec)"/>
      <path d="M69 146 h12 l-6 7 z" fill="#c2443a"/>
      <text x="13" y="160" font-family="Space Grotesk, sans-serif" font-size="6.5" font-weight="700" letter-spacing=".8" fill="#000" opacity=".22">BR · CR-9</text>
      <text x="137" y="160" text-anchor="end" font-family="Space Grotesk, sans-serif" font-size="6.5" font-weight="700" fill="#000" opacity=".22">${p.cat}</text>
    </svg>
    <div class="label${p.dark ? " dark" : ""}"><div class="la">${art(p)}</div><div class="lt"><b>${p.title}</b><span>${p.cat}</span></div></div>`;
  return el;
}

function spineHTML(p) {
  const fs = p.title.length > 15 ? 1.3 : 1.62;
  return `<div class="spine${p.dark ? " dark" : ""}"><div class="sp-logo"><span>BR</span></div><div class="sp-band"></div>
    <div class="sp-title" style="font-size:${fs}em">${p.title}</div><div class="sp-band b2"></div>
    <div class="sp-cat">${p.cat}</div><div class="sp-dot"></div><span class="sp-tab">IN READER</span></div>`;
}

function setColors(el, p) { el.style.setProperty("--base", p.base); el.style.setProperty("--spine", p.spine); }

// Shelf
const bookend = (r) => `<div class="bookend${r ? " r" : ""}" aria-hidden="true"><div class="face be-s"></div><div class="face be-t"></div><div class="face be-f"></div></div>`;
track.insertAdjacentHTML("beforeend", bookend(false));
const spines = new Map();
for (const p of PROJECTS) {
  const b = document.createElement("button");
  b.className = "sb";
  b.setAttribute("aria-label", `${p.title}, ${p.cat}`);
  setColors(b, p);
  b.innerHTML = `<div class="face sb-side"></div><div class="face sb-side r"></div><div class="face sb-top"></div><div class="face sb-front">${spineHTML(p)}</div>`;
  b.addEventListener("click", () => pull(p));
  track.appendChild(b);
  spines.set(p.id, b);
}
track.insertAdjacentHTML("beforeend", bookend(true));

/* ------------------------------------------------------- shelf perspective */
const par = { x: 0, y: 0, tx: 0, ty: 0 };
function updateShelfPO() {
  const first = spines.get(PROJECTS[0].id);
  const pb = parseFloat(getComputedStyle(track).paddingBottom);
  const eyeY = track.clientHeight - pb - first.offsetHeight - 110;
  const x = scroller.scrollLeft + scroller.clientWidth / 2 + par.x * 120;
  track.style.perspectiveOrigin = `${x}px ${eyeY + par.y * 60}px`;
}
scroller.addEventListener("scroll", updateShelfPO, { passive: true });
addEventListener("resize", () => { updateShelfPO(); relayout(); });
updateShelfPO();
// On a phone, start scrolled so the first boxes are framed nicely.
if (scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = 0;

// Gentle pointer parallax (desktop only; none with reduced motion).
let parRAF = 0;
if (finePointer && !reduced) {
  addEventListener("pointermove", (e) => {
    par.tx = e.clientX / innerWidth - 0.5; par.ty = e.clientY / innerHeight - 0.5;
    if (!parRAF) parRAF = requestAnimationFrame(parStep);
  });
}
function parStep() {
  par.x += (par.tx - par.x) * 0.08; par.y += (par.ty - par.y) * 0.08;
  updateShelfPO();
  if (cur) { const L = layout(); stage.style.perspectiveOrigin = `${L.cx - par.x * 260}px ${L.cy - par.y * 160}px`; }
  parRAF = Math.abs(par.tx - par.x) + Math.abs(par.ty - par.y) > 0.001 ? requestAnimationFrame(parStep) : 0;
}

/* ------------------------------------------------------------- animation */
function anim(el, frames, { duration, easing = GLIDE, delay = 0 } = {}) {
  const a = el.animate(frames, { duration: D(duration), easing, delay: D(delay), fill: "forwards" });
  return a.finished.then(() => {
    const last = frames[frames.length - 1];
    for (const k in last) if (k !== "offset" && k !== "easing") el.style[k] = last[k];
    a.cancel();
  });
}
const T = (x, y, z, s, ry = 0, rx = 0) =>
  `translate3d(${x - 120}px, ${y - 150}px, ${z}px) scale3d(${s}, ${s}, ${s}) rotateY(${ry}deg) rotateX(${rx}deg)`;
const RY = 14, RX = 7;
function layout() {
  const r = region.getBoundingClientRect();
  const availH = r.height - 74;
  const s1 = Math.min((availH * 0.8) / 300, (r.width * 0.56) / 240, 1.4);
  const cx = r.left + r.width / 2, cy = r.top + 6 + availH / 2;
  return { r, s1, cx, cy, ctlTop: cy + 150 * s1 + 18 };
}
function spineStart(p) {
  const sr = spines.get(p.id).querySelector(".sb-front").getBoundingClientRect();
  const s0 = sr.height / 300;
  return { s0, x: sr.left + sr.width / 2, y: sr.top + sr.height / 2, sr };
}
function relayout() {
  if (!cur) return;
  const L = layout();
  placeChrome(L);
  if (!busy) cur.box.style.transform = T(L.cx, L.cy, 0, L.s1, RY, RX);
}
function placeChrome(L) {
  Object.assign(dim.style, { left: L.r.left + "px", top: L.r.top + "px", width: L.r.width + "px", height: L.r.height + "px" });
  stage.style.perspectiveOrigin = `${L.cx}px ${L.cy}px`;
  ctl.style.top = Math.min(L.ctlTop, L.r.bottom - 66) + "px";
}

/* ------------------------------------------------------------------ state */
let cur = null;      // { p, box, lid, cart, open }
let inserted = null; // { p, el, ly }
let busy = false;

const CART_CLOSED = "translate3d(0px, 0px, -21px) rotateX(0deg) rotateY(0deg)";
const CART_UP = `translate3d(0px, -18px, 165px) rotateX(${-RX}deg) rotateY(${-RY}deg)`;

function buildBox(p) {
  const box = document.createElement("div");
  box.className = "sbox";
  setColors(box, p);
  box.innerHTML = `
    <div class="f f-back"></div>
    <div class="f f-right"></div><div class="f f-top"></div><div class="f f-bot"></div>
    <div class="f f-floor"><div class="tray"><div class="recess"></div><div class="manual">MANUAL<small>${p.title}</small></div><div class="note">${p.cat}</div></div></div>
    <div class="f f-il"></div><div class="f f-ir"></div><div class="f f-it"></div><div class="f f-ib"></div>
    <div class="f f-left">${spineHTML(p)}</div>
    <div class="lid">
      <div class="cover${p.dark ? " dark" : ""}"><div class="cv-top"><span class="l"><span class="mk">BR</span>CARTRIDGE · CR-9</span><span>${p.cat}</span></div>
        <div class="cv-art">${art(p)}</div><div class="cv-title">${p.title}</div><div class="cv-genre">${p.genre}</div>
        <div class="cv-strip"><span>NO. ${String(p.no).padStart(3, "0")} / 009</span><i></i><span>CART + MANUAL</span></div><div class="gloss"></div></div>
      <div class="lid-in"><div class="li-cat">${p.cat}</div><div class="li-t">${p.title}</div>${lidDiagram("#5a4220")}<div class="li-x">LABEL FACING YOU · PRESS UNTIL IT CLICKS</div><div class="li-lines"></div></div>
    </div>`;
  const cart = makeCart(p);
  Object.assign(cart.style, { left: "45px", top: "58px", transformOrigin: "50% 50%", transform: CART_CLOSED });
  box.appendChild(cart);
  box.addEventListener("click", (e) => {
    e.stopPropagation();
    if (busy) return;
    if (!cur.open) openBox();
    else if (e.target.closest(".cart")) insert();
  });
  return { p, box, lid: box.querySelector(".lid"), cart, open: false };
}

function showCtl(mode) {
  ctl.classList.add("on");
  bOpen.hidden = mode !== "out";
  bInsert.hidden = mode !== "open";
  ctlHint.textContent = mode === "out" ? "Tap the box to open it" : `${cur.p.cat} · tap Insert to play`;
}

async function pull(p) {
  if (busy || cur) return;
  if (inserted && inserted.p.id === p.id) {
    toast(`${p.cat} ${p.title} is in the reader. Press eject.`);
    ejectBtn.classList.add("press"); setTimeout(() => ejectBtn.classList.remove("press"), 160);
    return;
  }
  busy = true;
  $("#hint").style.opacity = 0;
  cur = buildBox(p);
  const L = layout();
  placeChrome(L);
  const S = spineStart(p);
  stage.appendChild(cur.box);
  spines.get(p.id).classList.add("gone");
  dim.classList.add("on");
  cardboard();
  if (reduced) {
    cur.box.style.transform = T(L.cx, L.cy, 0, L.s1, RY, RX);
    await anim(cur.box, [{ opacity: 0 }, { opacity: 1 }], { duration: 0 });
    cur.box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  } else {
    await anim(cur.box, [
      { transform: T(S.x, S.y, -120 * S.s0, S.s0, 90, 0) },
      { transform: T(S.x, S.y - 8, 130 * S.s0, S.s0, 90, 0), offset: 0.3 },
      { transform: T(L.cx, L.cy, 0, L.s1, RY, RX) },
    ], { duration: 1300 });
  }
  showCtl("out");
  busy = false;
}

async function openBox() {
  if (!cur || cur.open || busy) return;
  busy = true;
  tick(); cardboard(0.05);
  await anim(cur.lid, [{ transform: "translateZ(28px) rotateY(0deg)" }, { transform: "translateZ(28px) rotateY(-128deg)" }], { duration: 900 });
  slideSnd(0.5);
  await anim(cur.cart, [
    { transform: CART_CLOSED },
    { transform: `translate3d(0px, -4px, 70px) rotateX(-2deg) rotateY(-4deg)`, offset: 0.4 },
    { transform: CART_UP },
  ], { duration: 900 });
  if (!reduced) cur.cart.classList.add("bob");
  cur.open = true;
  showCtl("open");
  busy = false;
}

async function putBack() {
  if (!cur || busy) return;
  busy = true;
  ctl.classList.remove("on");
  const c = cur;
  if (c.open) {
    c.cart.classList.remove("bob");
    await anim(c.cart, [{ transform: CART_UP }, { transform: CART_CLOSED }], { duration: 600 });
    cardboard();
    await anim(c.lid, [{ transform: "translateZ(28px) rotateY(-128deg)" }, { transform: "translateZ(28px) rotateY(0deg)" }], { duration: 600 });
  }
  await returnBox(c);
  busy = false;
}

async function returnBox(c) {
  const L = layout();
  const S = spineStart(c.p);
  dim.classList.remove("on");
  if (reduced) {
    await c.box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).finished;
  } else {
    await anim(c.box, [
      { transform: T(L.cx, L.cy, 0, L.s1, RY, RX) },
      { transform: T(S.x, S.y - 8, 130 * S.s0, S.s0, 90, 0), offset: 0.7 },
      { transform: T(S.x, S.y, -120 * S.s0, S.s0, 90, 0) },
    ], { duration: 1100 });
  }
  slideSnd(0.18);
  spines.get(c.p.id).classList.remove("gone");
  c.box.remove();
  if (cur === c) cur = null;
}

const cssPx = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
function slotGeom() {
  const ks = cssPx("--ks"), stub = cssPx("--stub");
  const wr = well.getBoundingClientRect();
  const w = 150 * ks, h = 170 * ks;
  const lx = (wr.width - w) / 2;
  return { ks, stub, wr, w, h, lx, lyTop: wr.height - h - 4, lyIn: wr.height - stub };
}
const F = (x, y, s, r = 0) => `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`;

async function insert() {
  if (!cur || !cur.open || busy) return;
  busy = true;
  ctl.classList.remove("on");
  bInsert.classList.add("press"); setTimeout(() => bInsert.classList.remove("press"), 140);
  tick();
  if (inserted) await eject(true);
  const c = cur;
  const p = c.p;
  // Hand the cart over to a flat copy in the fly layer.
  c.cart.classList.remove("bob");
  const r = c.cart.getBoundingClientRect();
  const fc = makeCart(p);
  fc.style.transform = F(r.left, r.top, r.width / 150);
  fly.appendChild(fc);
  c.cart.style.visibility = "hidden";
  // Box closes and glides home while the cart travels.
  const home = (async () => {
    await anim(c.lid, [{ transform: "translateZ(28px) rotateY(-128deg)" }, { transform: "translateZ(28px) rotateY(0deg)" }], { duration: 600, delay: 200 });
    cardboard();
    await returnBox(c);
    spines.get(p.id).classList.add("lent");
  })();
  const G = slotGeom();
  const tx = G.wr.left + G.lx, ty = G.wr.top + G.lyTop;
  await anim(fc, [
    { transform: F(r.left, r.top, r.width / 150, 0) },
    { transform: F(tx + (r.left - tx) * 0.25, ty - 90, G.ks * 1.05, -5), offset: 0.6 },
    { transform: F(tx, ty, G.ks, 0) },
  ], { duration: 1000 });
  // Into the slot: reparent so the slot edge clips it.
  well.appendChild(fc);
  fc.style.transform = F(G.lx, G.lyTop, G.ks);
  slideSnd(0.32);
  await anim(fc, [{ transform: F(G.lx, G.lyTop, G.ks) }, { transform: F(G.lx, G.lyIn + 7, G.ks) }], { duration: 380, easing: "cubic-bezier(.5,0,.9,.6)" });
  latch();
  reader.classList.remove("nudge"); void reader.offsetWidth; reader.classList.add("nudge");
  await anim(fc, [{ transform: F(G.lx, G.lyIn + 7, G.ks) }, { transform: F(G.lx, G.lyIn, G.ks) }], { duration: 160, easing: "cubic-bezier(.2,.9,.3,1.3)" });
  inserted = { p, el: fc };
  fc.addEventListener("click", () => { if (!busy) eject(); });
  fc.setAttribute("title", "Eject");
  ejectBtn.disabled = false;
  boot(p);
  await home;
  busy = false;
}

async function boot(p) {
  ledRead.classList.add("on", "blink");
  $("#bootTxt").textContent = `reading ${p.cat}…`;
  screen.dataset.mode = "boot";
  await sleep(D(1050));
  ledRead.classList.remove("blink");
  card.style.setProperty("--acc", ACCENT[p.id]);
  card.innerHTML = `<div class="card-head"><span>${p.cat} · ${p.genre.toUpperCase()}</span><span>CR-9</span></div>
    <div class="card-main"><div class="card-art">${art(p)}</div><div><h2>${p.title}</h2><div class="copy-slot">Two lines: what ${p.title} is</div></div></div>
    <div class="card-actions"><button class="go" data-toast="Placeholder: Play / Visit ${p.title}">▶ Play / Visit</button><button data-toast="Placeholder: the ${p.title} project page">Project page</button></div>`;
  if (inserted && inserted.p === p) screen.dataset.mode = "card";
}

async function eject(chained = false) {
  if (!inserted) return;
  if (!chained) { if (busy) return; busy = true; }
  const { p, el } = inserted;
  inserted = null;
  ejectBtn.disabled = true;
  ejectBtn.classList.add("press"); setTimeout(() => ejectBtn.classList.remove("press"), 150);
  tick();
  screen.dataset.mode = "idle";
  ledRead.classList.remove("on", "blink");
  const G = slotGeom();
  await sleep(D(120));
  spring();
  await anim(el, [
    { transform: F(G.lx, G.lyIn, G.ks) },
    { transform: F(G.lx, G.lyTop - 16, G.ks), offset: 0.65 },
    { transform: F(G.lx, G.lyTop - 6, G.ks) },
  ], { duration: 420, easing: "cubic-bezier(.2,.8,.3,1)" });
  // Back to its box on the shelf.
  const r = el.getBoundingClientRect();
  const sb = spines.get(p.id);
  const S = spineStart(p);
  fly.appendChild(el);
  el.style.transform = F(r.left, r.top, G.ks);
  const s2 = Math.max(S.sr.width / 150, 0.2);
  await anim(el, [
    { transform: F(r.left, r.top, G.ks, 0), opacity: 1 },
    { transform: F(S.x - 75 * s2, S.y - 85 * s2, s2, 0), opacity: 0 },
  ], { duration: chained ? 700 : 950 });
  el.remove();
  sb.classList.remove("lent");
  slideSnd(0.12);
  if (!reduced) sb.animate([{ transform: "translateZ(0)" }, { transform: "translateZ(1.6em)" }, { transform: "translateZ(0)" }], { duration: 500, easing: GLIDE });
  if (!chained) busy = false;
}

/* --------------------------------------------------------------- controls */
bOpen.addEventListener("click", openBox);
bInsert.addEventListener("click", insert);
bBack.addEventListener("click", putBack);
dim.addEventListener("click", putBack);
ejectBtn.addEventListener("click", () => { if (!busy) eject(); });
addEventListener("keydown", (e) => {
  if (e.key === "Escape") putBack();
  if (e.key === "Enter" && cur && !busy && document.activeElement === document.body) cur.open ? insert() : openBox();
});

// Toasts for placeholder links
const toastEl = $("#toast");
let toastT = 0;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove("on"), 2600);
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-toast]");
  if (t) { e.preventDefault(); tick(); toast(t.dataset.toast); }
});
document.querySelectorAll(".nav a:not([data-toast])").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));
if (scroller.scrollWidth > scroller.clientWidth + 4) $("#hint").textContent = "Swipe the shelf · tap a box";
