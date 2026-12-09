// r2-03 Gilded: the gilded drop cap (adapted from r1-24's gold) and the light that makes it shimmer.
// Light sources, in priority order: mouse pointer > a finger on the screen > device tilt > idle drift.
// The idle light rests where the ambience puts the sun (or moon), and drifts slowly around it.
// Scrolling moves the initial under the light, so the sheen also sweeps as you scroll on a phone.

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let uid = 0;

const STYLE_KEY = "r2-03-initial-style";
export const initialStyle = () => localStorage.getItem(STYLE_KEY) || "boxed";
export function setInitialStyle(s) {
  localStorage.setItem(STYLE_KEY, s);
  document.querySelectorAll(".initial[data-letter]").forEach((n) => fillInitial(n));
  prime();
}

function goldDefs(id, size) {
  return `
    <linearGradient id="${id}-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}">
      <stop offset="0" stop-color="#6c5124"/><stop offset=".2" stop-color="#a3803d"/>
      <stop offset=".38" stop-color="#c9a865"/><stop offset=".55" stop-color="#8f6f35"/>
      <stop offset=".74" stop-color="#b8954f"/><stop offset="1" stop-color="#66491f"/>
    </linearGradient>
    <linearGradient id="${id}-sheen" class="sheen" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}">
      <stop offset="0" style="stop-color:var(--sheen-hi);stop-opacity:0"/>
      <stop offset=".3" style="stop-color:var(--sheen-hi);stop-opacity:0"/>
      <stop offset=".42" style="stop-color:var(--sheen-lo);stop-opacity:calc(var(--sheen-a) * .42)"/>
      <stop offset=".5" style="stop-color:var(--sheen-hi);stop-opacity:var(--sheen-a)"/>
      <stop offset=".58" style="stop-color:var(--sheen-lo);stop-opacity:calc(var(--sheen-a) * .42)"/>
      <stop offset=".7" style="stop-color:var(--sheen-hi);stop-opacity:0"/>
      <stop offset="1" style="stop-color:var(--sheen-hi);stop-opacity:0"/>
    </linearGradient>
    <filter id="${id}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="${(uid * 7) % 50}" result="n"/>
      <feColorMatrix in="n" values="0 0 0 0 .25  0 0 0 0 .17  0 0 0 0 .05  0 0 0 .45 0" result="g"/>
      <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge>
    </filter>`;
}

// Boxed: a newspaper-style ornamental initial. Gold letter on an engraved oxblood ground, thin gold frame.
function boxed(letter) {
  const id = "gi" + uid++, S = 100;
  return `<svg viewBox="0 0 ${S} ${S}" class="gilded" data-size="${S}" aria-hidden="true">
    <defs>${goldDefs(id, S)}
      <pattern id="${id}-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <rect width="3.2" height="3.2" fill="#7a2e28"/><path d="M0 .5H3.2" stroke="#5e211c" stroke-width=".9"/>
      </pattern>
      <path id="${id}-f" fill-rule="evenodd" d="M0 0H100V100H0Z M3.4 3.4V96.6H96.6V3.4Z M5.2 5.2H94.8V94.8H5.2Z M6.1 6.1V93.9H93.9V6.1Z"/>
      <text id="${id}-L" x="50.5" y="80" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="82">${letter}</text>
    </defs>
    <rect x="3" y="3" width="94" height="94" fill="url(#${id}-hatch)"/>
    <use href="#${id}-L" x="1.2" y="1.6" fill="#3a1410" opacity=".55"/>
    <use href="#${id}-L" fill="none" stroke="#2a120f" stroke-width="3.4" stroke-linejoin="round"/>
    <use href="#${id}-L" fill="url(#${id}-gold)" filter="url(#${id}-grain)"/>
    <use href="#${id}-L" fill="url(#${id}-sheen)"/>
    <use href="#${id}-L" fill="none" stroke="#3b2c12" stroke-width=".6"/>
    <use href="#${id}-f" fill="url(#${id}-gold)" stroke="#3b2c12" stroke-width=".35"/>
    <use href="#${id}-f" fill="url(#${id}-sheen)"/>
  </svg>`;
}

// Bare: just the gold letter on the newsprint, with a faint oxblood offset like a misregistered plate.
function bare(letter) {
  const id = "gi" + uid++, S = 100;
  return `<svg viewBox="0 0 ${S} ${S}" class="gilded" data-size="${S}" aria-hidden="true">
    <defs>${goldDefs(id, S)}
      <text id="${id}-L" x="50" y="90" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="118">${letter}</text>
    </defs>
    <use href="#${id}-L" x="2.4" y="2.4" fill="#7a2e28" opacity=".45"/>
    <use href="#${id}-L" fill="none" stroke="#2a1d0c" stroke-width="2.4" stroke-linejoin="round"/>
    <use href="#${id}-L" fill="url(#${id}-gold)" filter="url(#${id}-grain)"/>
    <use href="#${id}-L" fill="url(#${id}-sheen)"/>
  </svg>`;
}

export function fillInitial(node) {
  const style = initialStyle();
  node.dataset.style = style;
  node.innerHTML = style === "bare" ? bare(node.dataset.letter) : boxed(node.dataset.letter);
}

export const initialHTML = (letter, cls = "") =>
  `<span class="initial ${cls}" data-letter="${letter}" aria-hidden="true"></span>`;

/* ---------------- the light ---------------- */
const state = new WeakMap();
let svgs = [];
let mouse = null, mouseT = -1e9;   // last mouse position and time
let touch = null, touchT = -1e9;   // last finger position and time
let tilt = null;
let base = { x: 0.3, y: 0.2 };     // idle light, as a fraction of the viewport (set from the sun)
let raf = 0, t0 = performance.now();

export function setLightBase(x, y) { base = { x, y }; }

function lightNow(now) {
  const W = innerWidth, H = innerHeight;
  if (mouse && now - mouseT < 8000) return mouse;
  if (touch && now - touchT < 3500) return touch;
  if (tilt) return { x: W / 2 + tilt.x * W * 0.6, y: H * 0.45 + tilt.y * H * 0.45 };
  // idle: a slow lissajous drift around where the sun (or moon) is
  const s = (now - t0) / 1000;
  return {
    x: W * (base.x + 0.34 * Math.sin(s / 7.3)),
    y: H * (base.y + 0.22 * Math.sin(s / 11.1 + 1.3)),
  };
}

function target(svg, L) {
  const r = svg.getBoundingClientRect();
  const size = +svg.dataset.size;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const rel = ((cx - L.x) + (cy - L.y)) / ((innerWidth + innerHeight) * 0.42);
  // soft-clamped so the band always rests somewhere on the letter, and glides across it as the light moves
  return Math.tanh(rel * 1.4) * size * 0.3;
}
function apply(svg, d) {
  const g = svg.querySelector("linearGradient.sheen");
  if (g) g.setAttribute("gradientTransform", `translate(${d.toFixed(2)} ${d.toFixed(2)})`);
}

function frame(now) {
  raf = 0;
  if (document.hidden) return;
  const L = lightNow(now);
  for (const svg of svgs) {
    if (!svg.isConnected) continue;
    const r = svg.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) continue;
    const t = target(svg, L);
    const cur = state.get(svg) ?? t;
    const k = touch && now - touchT < 3500 ? 0.08 : 0.04; // slow, heavy follow; a finger is a bit livelier
    const next = cur + (t - cur) * k;
    state.set(svg, next);
    apply(svg, next);
  }
  raf = requestAnimationFrame(frame);
}

// Call after the DOM changes (a new view): picks up the initials on the page.
export function prime() {
  svgs = [...document.querySelectorAll("svg.gilded")];
  if (reduce) { for (const s of svgs) apply(s, -0.14 * +s.dataset.size); return; } // one frozen highlight
  const L = lightNow(performance.now());
  for (const s of svgs) { const t = target(s, L); state.set(s, t); apply(s, t); }
  if (!raf) raf = requestAnimationFrame(frame);
}

if (!reduce) {
  addEventListener("pointermove", (e) => {
    const p = { x: e.clientX, y: e.clientY };
    if (e.pointerType === "mouse") { mouse = p; mouseT = performance.now(); }
    else { touch = p; touchT = performance.now(); }
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") { touch = { x: e.clientX, y: e.clientY }; touchT = performance.now(); askTilt(); }
  }, { passive: true });
  // touchmove keeps firing while the page scrolls (pointer events are cancelled by the scroll)
  addEventListener("touchmove", (e) => {
    const t = e.touches[0]; if (!t) return;
    touch = { x: t.clientX, y: t.clientY }; touchT = performance.now();
  }, { passive: true });
  addEventListener("deviceorientation", (e) => {
    if (e.gamma == null || e.beta == null) return;
    tilt = { x: Math.max(-1, Math.min(1, e.gamma / 30)), y: Math.max(-1, Math.min(1, (e.beta - 50) / 30)) };
  }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !raf) raf = requestAnimationFrame(frame); });
}

// iOS asks permission for tilt; only possible from a tap, and only over https.
let asked = false;
function askTilt() {
  if (asked) return; asked = true;
  const D = window.DeviceOrientationEvent;
  if (D && typeof D.requestPermission === "function") D.requestPermission().catch(() => {});
}
