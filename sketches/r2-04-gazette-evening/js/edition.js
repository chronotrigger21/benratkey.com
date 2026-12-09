// r2-04: the ambience layer drives the paper. r1-13's model (ambience.js, unchanged) supplies the
// hour, weather of the day and helpers; this file maps the hour to an "edition" and a palette.
// Same newsprint all day: morning window light, flat midday, a lamplit evening, a late edition
// read under a lamp in a dark room.

import { hex, mix, css, smooth, clamp, WEATHER, weatherOfDay, liveHour, hh } from "./ambience.js";

export const EDITIONS = [
  { id: "late", name: "Late Edition", from: 21, to: 5 },
  { id: "morning", name: "Morning Edition", from: 5, to: 11 },
  { id: "midday", name: "Midday Edition", from: 11, to: 16 },
  { id: "evening", name: "Evening Edition", from: 16, to: 21 },
];
export const PRESET_HOURS = { morning: 7.6, midday: 13.2, evening: 18.7, late: 23.4 };

export function editionOf(h) {
  h = ((h % 24) + 24) % 24;
  if (h < 5 || h >= 21) return EDITIONS[0];
  if (h < 11) return EDITIONS[1];
  if (h < 16) return EDITIONS[2];
  return EDITIONS[3];
}

// Keyframes by hour. paper = the sheet under the light; shade = vignette at the edges;
// lamp = warm pool of light; win = cool window shaft (morning).
const K = [
  [0, { paper: "#d9bc8b", ink: "#1f1a13", ox: "#8e3b22", desk: "#111711", form: "#e3c994", shade: 0.52, lamp: 0.72, win: 0 }],
  [4.6, { paper: "#d9bc8b", ink: "#1f1a13", ox: "#8e3b22", desk: "#111711", form: "#e3c994", shade: 0.52, lamp: 0.72, win: 0 }],
  [6.6, { paper: "#f3eee0", ink: "#2a2a25", ox: "#7a2e28", desk: "#2a3524", form: "#f0e4c2", shade: 0.07, lamp: 0, win: 0.7 }],
  [10.2, { paper: "#f0e8d5", ink: "#2a2a23", ox: "#7a2e28", desk: "#27321f", form: "#efe2bd", shade: 0.05, lamp: 0, win: 0.3 }],
  [13, { paper: "#efe6d2", ink: "#2a2a22", ox: "#7a2e28", desk: "#26301f", form: "#efe1b9", shade: 0.04, lamp: 0, win: 0 }],
  [15.8, { paper: "#eee0c2", ink: "#2a2820", ox: "#7c2f26", desk: "#242e1e", form: "#eedcb0", shade: 0.08, lamp: 0.08, win: 0 }],
  [18.7, { paper: "#ebd2a2", ink: "#2a231a", ox: "#86331f", desk: "#1d261b", form: "#ecd5a2", shade: 0.2, lamp: 0.45, win: 0 }],
  [20.4, { paper: "#e6cc9d", ink: "#251f17", ox: "#8a3721", desk: "#171e16", form: "#e9d1a0", shade: 0.3, lamp: 0.55, win: 0 }],
  [21.6, { paper: "#d9bc8b", ink: "#1f1a13", ox: "#8e3b22", desk: "#111711", form: "#e3c994", shade: 0.52, lamp: 0.72, win: 0 }],
  [24, { paper: "#d9bc8b", ink: "#1f1a13", ox: "#8e3b22", desk: "#111711", form: "#e3c994", shade: 0.52, lamp: 0.72, win: 0 }],
];
const COLORS = ["paper", "ink", "ox", "desk", "form"];
const NUMS = ["shade", "lamp", "win"];

function frame(h) {
  for (let i = 0; i < K.length - 1; i++) {
    const [h0, a] = K[i], [h1, b] = K[i + 1];
    if (h >= h0 && h <= h1) {
      const t = smooth(0, 1, (h - h0) / (h1 - h0));
      const o = {};
      for (const k of COLORS) o[k] = mix(hex(a[k]), hex(b[k]), t);
      for (const k of NUMS) o[k] = a[k] + (b[k] - a[k]) * t;
      return o;
    }
  }
}

const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const grey = (c) => { const l = lum(c); return [l * 1.01, l, l * 0.97]; };
const shadeBy = (c, f) => c.map((v) => v * f);

export function editionLook(st) {
  const h = ((st.hour % 24) + 24) % 24;
  const w = WEATHER[st.weather] || WEATHER.clear;
  const f = frame(h);
  const dayish = 1 - f.lamp; // weather matters less under a lamp
  // overcast: a little greyer and flatter; rain: cooler and a touch darker; fog: softer contrast
  f.paper = mix(f.paper, grey(f.paper), 0.28 * w.overcast * dayish);
  f.paper = mix(f.paper, shadeBy(mix(f.paper, hex("#dfe3d8"), 0.3), 0.97), 0.35 * w.rain * dayish);
  f.paper = mix(f.paper, hex("#f2efe6"), 0.22 * w.fog * dayish);
  f.ink = mix(f.ink, hex("#4a4a40"), 0.35 * w.fog);
  f.win *= 1 - 0.85 * w.overcast;
  f.shade += 0.05 * w.overcast + 0.04 * w.rain;
  const paper2 = shadeBy(f.paper, 0.955);
  return {
    hour: h,
    edition: editionOf(h),
    weather: st.weather,
    vars: {
      "--paper": css(f.paper),
      "--paper-2": css(paper2),
      "--paper-a": css(f.paper, 0.9),
      "--ink": css(f.ink),
      "--rule": css(f.ink),
      "--oxblood": css(f.ox),
      "--ox-a": css(f.ox, 0.08),
      "--desk": css(f.desk),
      "--desk-a": css(f.desk, 0.9),
      "--form": css(f.form),
      "--shade": clamp(f.shade).toFixed(3),
      "--lamp-a": clamp(f.lamp).toFixed(3),
      "--win-a": clamp(f.win).toFixed(3),
      "--lit": clamp(f.lamp * 1.4).toFixed(3),
    },
  };
}

export function weatherWord(weather, h) {
  const night = h < 5.5 || h >= 20.5;
  return { clear: night ? "Clear" : "Fair", overcast: "Overcast", rain: "Rain", fog: "Fog" }[weather] || "Fair";
}

// ---------- controller: live by default, or a debug override kept for the tab ----------
const KEY = "r2-04:ambience";
let state = { live: true, hour: liveHour(), weather: null };
try { Object.assign(state, JSON.parse(sessionStorage.getItem(KEY)) || {}); } catch {}
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let tween = 0;

export const current = () => ({
  live: state.live,
  hour: state.live ? liveHour() : state.hour,
  weather: state.weather || weatherOfDay(),
  weatherOverride: !!state.weather,
});

function save() { sessionStorage.setItem(KEY, JSON.stringify(state)); }

export function apply() {
  const look = editionLook(current());
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(look.vars)) root.setProperty(k, v);
  document.documentElement.dataset.edition = look.edition.id;
  dispatchEvent(new CustomEvent("ambience", { detail: { ...current(), edition: look.edition, hourText: hh(look.hour) } }));
  return look;
}

export function setHour(h, animate = false) {
  cancelAnimationFrame(tween);
  const from = current().hour;
  state.live = false;
  if (!animate || reduced) { state.hour = h; save(); apply(); return; }
  // glide the shortest way round the clock
  let d = ((h - from + 36) % 24) - 12;
  const t0 = performance.now(), dur = 1400;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    state.hour = (from + d * e + 24) % 24;
    apply();
    if (k < 1) tween = requestAnimationFrame(step); else save();
  };
  tween = requestAnimationFrame(step);
}
export function setWeather(w) { state.weather = w || null; save(); apply(); }
export function goLive() { cancelAnimationFrame(tween); state = { live: true, hour: liveHour(), weather: null }; save(); apply(); }

setInterval(() => { if (state.live) apply(); }, 30000);
