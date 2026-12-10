// r2-08: a minimal ambience for the console's `ambience` command.
//
// r2-06 has no ambience system (r1-13's season/hour/weather model is a separate prototype), so this
// is the cheapest thing that reads as a time of day: each preset is a handful of shader uniforms
// (gl.js `U`): a multiply + lift for the paper world, a fog that thickens toward the top of the screen,
// a lamp-glow strength, and the void's colour, line tint and fog for dev mode. Rain adds one CSS layer
// of streaks (`.weather`, a compositor-only transform loop, frozen when the world is still).
// Changing preset tweens the uniforms for ~1.4 s (O(1) per frame); reduced motion cuts straight to it.
import { U } from './gl.js';

const v3 = (x, y, z) => [x, y, z];
export const PRESETS = {
  noon:  { mul: v3(1, 1, 1),          add: v3(0, 0, 0),          fog: [0, 0, 0, 0],             lamp: 1,   base: v3(0.027, 0.039, 0.031), dmul: v3(1, 1, 1),        dfog: [0, 0, 0, 0],          swatch: '#9cb1ad' },
  dawn:  { mul: v3(1.02, 0.9, 0.86),  add: v3(0.05, 0.03, 0.05), fog: [0.96, 0.8, 0.76, 0.24],  lamp: 1.3, base: v3(0.045, 0.032, 0.042), dmul: v3(1.04, 0.93, 0.97), dfog: [0.18, 0.09, 0.11, 0.2], swatch: '#e2b3a4' },
  dusk:  { mul: v3(0.98, 0.84, 0.72), add: v3(0.05, 0.01, 0.03), fog: [0.84, 0.56, 0.5, 0.18],   lamp: 1.7, base: v3(0.05, 0.034, 0.028),  dmul: v3(1.06, 0.92, 0.82), dfog: [0.2, 0.1, 0.06, 0.18], swatch: '#d08a5c' },
  night: { mul: v3(0.34, 0.4, 0.58),  add: v3(0.015, 0.025, 0.06), fog: [0.07, 0.09, 0.17, 0.25], lamp: 2.6, base: v3(0.008, 0.012, 0.03), dmul: v3(0.8, 0.9, 1.15), dfog: [0, 0, 0, 0],          swatch: '#2b3550' },
  rain:  { mul: v3(0.72, 0.8, 0.84),  add: v3(0.02, 0.03, 0.04), fog: [0.55, 0.62, 0.66, 0.3],  lamp: 1.4, base: v3(0.02, 0.035, 0.04),   dmul: v3(0.85, 0.95, 1.05), dfog: [0.07, 0.11, 0.12, 0.2], swatch: '#7f8f97', rain: true },
  fog:   { mul: v3(0.96, 0.98, 0.98), add: v3(0.03, 0.03, 0.03), fog: [0.85, 0.87, 0.85, 0.62], lamp: 1.2, base: v3(0.06, 0.07, 0.065),   dmul: v3(0.9, 0.95, 0.9),  dfog: [0.12, 0.14, 0.13, 0.55], swatch: '#d9ddd6' },
};
export const NAMES = Object.keys(PRESETS);
const KEY = 'r2-08:ambience';

/** auto = by local time: dawn 5-8, noon 8-16:30, dusk 16:30-19:30, night otherwise. */
export function byClock(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 16.5 ? 'noon' : h >= 16.5 && h < 19.5 ? 'dusk' : 'night';
}

const snap = () => ({
  mul: U.uAmbMul.value.toArray(), add: U.uAmbAdd.value.toArray(), fog: U.uAmbFog.value.toArray(), lamp: U.uAmbLamp.value,
  base: U.uDevBase.value.toArray(), dmul: U.uDevMul.value.toArray(), dfog: U.uDevFog.value.toArray(),
});
function write(a, b, k) {
  const L = (x, y) => x + (y - x) * k;
  const LA = (x, y) => x.map((v, i) => L(v, y[i]));
  U.uAmbMul.value.fromArray(LA(a.mul, b.mul)); U.uAmbAdd.value.fromArray(LA(a.add, b.add)); U.uAmbFog.value.fromArray(LA(a.fog, b.fog));
  U.uAmbLamp.value = L(a.lamp, b.lamp);
  U.uDevBase.value.fromArray(LA(a.base, b.base)); U.uDevMul.value.fromArray(LA(a.dmul, b.dmul)); U.uDevFog.value.fromArray(LA(a.dfog, b.dfog));
}

/**
 * The ambience controller. setting is 'auto' or a preset name; it lasts for the tab
 * (sessionStorage, like the paper/dev mode). onChange() asks main.js for a frame.
 */
export function createAmbience({ onChange, reduced }) {
  const weather = document.createElement('div');
  weather.className = 'weather';
  weather.setAttribute('aria-hidden', 'true');
  weather.innerHTML = '<i></i>';
  document.getElementById('stage').after(weather);

  let setting = 'noon';
  try { const s = sessionStorage.getItem(KEY); if (s === 'auto' || PRESETS[s]) setting = s; } catch (e) { /* ignore */ }
  let tween = null;
  const current = () => (setting === 'auto' ? byClock() : setting);
  let shown = current();

  function apply(instant) {
    const name = current();
    const to = PRESETS[name];
    document.body.dataset.amb = name;
    weather.classList.toggle('on', !!to.rain);
    if (instant || reduced()) { write(to, to, 1); tween = null; }
    else tween = { from: snap(), to, t0: performance.now(), dur: 1400 };
    shown = name;
    onChange();
  }
  apply(true);
  // auto follows the clock (checked once a minute; a change tweens like a command would)
  setInterval(() => { if (setting === 'auto' && byClock() !== shown) apply(false); }, 60000);

  return {
    get setting() { return setting; },
    get name() { return current(); },
    set(name) {
      setting = name;
      try { sessionStorage.setItem(KEY, name); } catch (e) { /* ignore */ }
      apply(false);
    },
    /** Called every frame while the world renders. Returns true while it's still tweening. */
    step(now) {
      if (!tween) return false;
      const p = Math.min(1, (now - tween.t0) / tween.dur);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      write(tween.from, tween.to, e);
      if (p >= 1) tween = null;
      return true;
    },
  };
}
