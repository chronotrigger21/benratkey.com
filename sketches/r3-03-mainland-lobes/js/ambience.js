// r2-07 ambience model (ported from r1-13's js/ambience.js, plus season, sun times and weather
// that shifts during the day). Pure data and maths, no DOM and no GL:
//
//   state {hour, overcast, rain, fog, snow, season}  ->  computeLook(state)  ->  a "look"
//
// The look holds everything the renderer and the chrome need: a colour grade, the light direction,
// shadow strength and softness, a bucketed shadow vector (rebaked rarely), lights on/off, fog,
// precipitation, a seasonal palette nudge, dev mode's own translation, and the UI paper.
// main.js turns it into uniforms and CSS variables; nothing here runs per frame.
import { MOSS, rgb } from './devpal.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
export const hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const mul = (a, b) => a.map((v, i) => v * (typeof b === 'number' ? b : b[i]));
export const add = (a, b) => a.map((v, i) => v + b[i]);
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const RAD = Math.PI / 180;
// r3-01: dev mode's ambience is a tint of Night moss, the one dev palette
const MOSS_BG = rgb(MOSS.bg), MOSS_GRID = rgb(MOSS.grid), MOSS_LAMP = rgb(MOSS.acc);

// ---------- the calendar ----------
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/** Northern hemisphere, by month (Mar-May spring, Jun-Aug summer, Sep-Nov autumn). */
export const seasonOf = (d = new Date()) => SEASONS[[3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][d.getMonth()]];
// sunrise / sunset (local hours, about 40° N) and the sun's noon elevation
const SUN = { spring: [6.5, 19.3, 52], summer: [5.7, 20.4, 70], autumn: [6.9, 18.6, 42], winter: [7.2, 16.8, 28] };
export const sunTimes = (season) => SUN[season] || SUN.spring;

/** Real hour -> "solar hour": sunrise maps to 6, sunset to 18, the night stretches over 18..30.
 *  r1-13's keyframes (dawn at 6.75, golden hour at 17.5...) then work in every season. */
export function solarHour(h, season) {
  const [r, s] = sunTimes(season);
  h = ((h % 24) + 24) % 24;
  if (h >= r && h <= s) return 6 + (12 * (h - r)) / (s - r);
  const n = h < r ? h + 24 : h;
  return (18 + (12 * (n - s)) / (r + 24 - s)) % 24;
}

// ---------- r1-13's keyframes (in solar hours) ----------
// [hour, sky top, sky bottom]: moss-family skies, never blue. The world has no sky, so the bottom
// colour becomes the sea's reflection tint.
const SKY = [
  [0, '#121912', '#243027'], [4.6, '#141b15', '#2a3428'], [5.6, '#3b453d', '#8a7466'],
  [6.4, '#b3baa8', '#eed6c0'], [8.0, '#c5cfbb', '#efe0c8'], [12, '#cad6c3', '#efe6d2'],
  [16, '#ccd4bd', '#f0e2c4'], [17.6, '#d4cfae', '#efdab2'], [18.6, '#bba98a', '#e2c39c'],
  [19.5, '#525646', '#a5785c'], [20.6, '#19221a', '#323f2f'], [24, '#121912', '#243027'],
].map(([h, ...c]) => [h, ...c.map(hex)]);
// colour-grade tint (multiply)
const TINT = [
  [0, '#c6d1cb'], [5, '#cad1c8'], [6.4, '#fbe8de'], [8, '#fcf2e7'], [12, '#ffffff'],
  [16, '#fff5e6'], [18, '#fbe8cc'], [19.5, '#e8d0c4'], [20.6, '#c6d1cb'], [24, '#c6d1cb'],
].map(([h, c]) => [h, hex(c)]);
function kf(list, h) {
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (h >= a[0] && h <= b[0]) {
      const t = smooth(0, 1, (h - a[0]) / (b[0] - a[0]));
      return a.slice(1).map((c, j) => mix(c, b[j + 1], t));
    }
  }
  return list[0].slice(1);
}
const NOON_BOT = hex('#efe6d2');

// ---------- weather ----------
export const WEATHER = {
  clear: { overcast: 0, rain: 0, fog: 0, snow: 0 },
  overcast: { overcast: 0.85, rain: 0, fog: 0, snow: 0 },
  rain: { overcast: 1, rain: 1, fog: 0, snow: 0 },
  fog: { overcast: 0.5, rain: 0, fog: 1, snow: 0 },
  snow: { overcast: 0.8, rain: 0, fog: 0.12, snow: 1 },
};
export const WEATHER_IDS = Object.keys(WEATHER);

const rnd = (seed) => { let x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };
const dateSeed = (d) => d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();

/** The day's weather, fixed per date (r1-13's seed). Snow only falls in winter. */
export function weatherOfDay(d = new Date(), season = seasonOf(d)) {
  const x = rnd(dateSeed(d));
  let w = x < 0.5 ? 'clear' : x < 0.7 ? 'overcast' : x < 0.85 ? 'rain' : 'fog';
  if (w === 'rain' && season === 'winter' && rnd(dateSeed(d) + 0.5) < 0.6) w = 'snow';
  return w;
}

/** The weather at an hour of a given day: it isn't constant. Fog burns off by late morning and
 *  creeps back at night; rain and snow fall in a seeded window and leave overcast either side. */
export function weatherAt(kind, hour, d = new Date()) {
  const base = { ...WEATHER[kind] };
  if (kind === 'fog') {
    const k = Math.max(1 - smooth(9.5, 13, hour), smooth(19.5, 23, hour));
    return { overcast: lerp(0.25, 0.5, k), rain: 0, fog: lerp(0.18, 1, k), snow: 0 };
  }
  if (kind === 'rain' || kind === 'snow') {
    const s = dateSeed(d), start = 7 + rnd(s + 0.17) * 9, len = 3 + rnd(s + 0.29) * 5;
    const end = start + len, k = smooth(start - 0.7, start + 0.7, hour) * (1 - smooth(end - 0.7, end + 0.7, hour));
    if (kind === 'rain') return { overcast: lerp(0.8, 1, k), rain: k, fog: 0, snow: 0 };
    return { overcast: lerp(0.65, 0.8, k), rain: 0, fog: 0.12, snow: k };
  }
  return base;
}
/** Snow lying on the ground: on a snow day it builds up once it starts and stays. */
export function snowCoverAt(kind, hour, d = new Date()) {
  if (kind !== 'snow') return 0;
  const s = dateSeed(d), start = 7 + rnd(s + 0.17) * 9;
  return lerp(0.35, 1, smooth(start, start + 2.5, hour));
}

// ---------- presets (the debug scrubber's buttons) ----------
export const PRESETS = [
  { id: 'dawn', name: 'Dawn', solar: 6.75, weather: 'clear' },
  { id: 'noon', name: 'Noon', solar: 12.2, weather: 'clear' },
  { id: 'golden', name: 'Golden hour', solar: 17.45, weather: 'clear' },
  { id: 'rain', name: 'Overcast rain', solar: 14.5, weather: 'rain' },
  { id: 'night', name: 'Lamplit night', solar: 22.5, weather: 'clear' },
  { id: 'fog', name: 'Fog', solar: 8.3, weather: 'fog' },
  { id: 'snow', name: 'Snow', solar: 11, weather: 'snow', season: 'winter' },
];
/** Solar hour -> the real clock hour in a season (inverse of solarHour). */
export function clockHour(sh, season) {
  const [r, s] = sunTimes(season);
  sh = ((sh % 24) + 24) % 24;
  if (sh >= 6 && sh <= 18) return r + ((sh - 6) / 12) * (s - r);
  const n = sh < 6 ? sh + 24 : sh;
  return (s + ((n - 18) / 12) * (r + 24 - s)) % 24;
}

export const hh = (h) => {
  h = ((h % 24) + 24) % 24;
  const H = Math.floor(h), M = Math.floor((h - H) * 60);
  return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`;
};
export function timeName(sh) {
  sh = ((sh % 24) + 24) % 24;
  if (sh < 4.8 || sh >= 20.6) return 'Lamplit night';
  if (sh < 5.8) return 'Before dawn';
  if (sh < 7.8) return 'Dawn';
  if (sh < 10.8) return 'Morning';
  if (sh < 14.2) return 'Noon';
  if (sh < 16.8) return 'Afternoon';
  if (sh < 19) return 'Golden hour';
  return 'Dusk';
}
export function weatherName(st) {
  if (st.snow > 0.5) return 'snow';
  if (st.rain > 0.5) return 'rain';
  if (st.fog > 0.5) return 'fog';
  if (st.overcast > 0.5) return 'overcast';
  return 'clear';
}
export function lookName(st) {
  const t = timeName(solarHour(st.hour, st.season)), w = weatherName(st), night = t === 'Lamplit night';
  if (w === 'snow') return night ? 'Snowy night' : 'Snow';
  if (w === 'rain') return night ? 'Rainy night' : 'Overcast rain';
  if (w === 'fog') return night ? 'Foggy night' : 'Fog';
  if (w === 'overcast') return night ? t : 'Overcast ' + t.toLowerCase();
  return t;
}

// ---------- the look ----------
// The world's baked face colours were lit from iso.js LIGHT (upper left, ~45°). The sun swings
// across the back of the scene: rising on the left of the screen, high behind it at noon, setting
// on the right. Azimuth is the horizontal direction *toward* the sun, in world x/y.
const AZ_RISE = 140, AZ_SET = 310;
const sunDir = (frac) => { const a = (AZ_RISE + (AZ_SET - AZ_RISE) * frac) * RAD; return [Math.cos(a), Math.sin(a)]; };
const MOON = norm([-0.7, -0.05]); // the moon keeps the base light's direction
const SHADOW_K = 0.75 * 0.85; // iso.js shortens shadows by 0.75; a bit shorter again in low sun
const SHADOW_BASE = [0.7 / 0.71 * 0.75, 0.05 / 0.71 * 0.75];
/** Ground shadow offset per unit of height, for a sun at (dir, elevation in degrees). */
const shadowVec = (d, e) => { const t = Math.tan(Math.max(e, 26) * RAD); return [(-d[0] / t) * SHADOW_K, (-d[1] / t) * SHADOW_K]; };
const SEASON_TINT = { spring: [1, 1.01, 0.99], summer: [1.02, 1.0, 0.965], autumn: [1.025, 0.99, 0.95], winter: [0.97, 0.99, 1.025] };
// AMB: how far the grade moves from neutral (1 = r1-13's full strength). Ben's call.
export const AMB = { strength: 0.9 };

export function computeLook(st) {
  const season = st.season || 'winter';
  const oc = clamp(st.overcast), rain = clamp(st.rain), fog = clamp(st.fog), snow = clamp(st.snow || 0);
  const [rise, set, maxEl] = sunTimes(season);
  const h = ((st.hour % 24) + 24) % 24;
  const sh = solarHour(h, season);
  const frac = (h - rise) / (set - rise); // 0..1 while the sun is up
  const elev = Math.sin(clamp(frac, -0.25, 1.25) * Math.PI) * maxEl * (frac >= 0 && frac <= 1 ? 1 : 0.6);
  const day = smooth(-7, 7, elev);
  const warm = (1 - smooth(5, 22, elev)) * smooth(-8, 2, elev);
  const sd = sunDir(clamp(frac, 0, 1));

  // light colour (r1-13), normalised so a clear noon is exactly the untouched paper
  const sunCol = mix(hex('#fff6e6'), hex('#ffcf9e'), warm * 0.85);
  const dirCol = mix(mul(hex('#a9c0c6'), 0.4), mul(sunCol, 0.52), day);
  const dir = mul(dirCol, 1 - oc * 0.8 - fog * 0.15);
  let amb = mix([0.4, 0.47, 0.47], mix([0.68, 0.67, 0.64], [0.74, 0.69, 0.64], warm), day);
  amb = add(amb, mul([0.1, 0.11, 0.11], oc * day + fog * 0.06 + snow * 0.05));
  amb = mix(amb, [lum(amb), lum(amb), lum(amb)], oc * 0.4);
  const N = [1.07, 1.045, 0.99];
  const light = add(amb, mul(dir, 0.75)).map((v, i) => v / N[i]);

  let [, bot] = kf(SKY, sh);
  bot = mix(bot, mix([lum(bot), lum(bot), lum(bot)], hex('#d6d4c8'), 0.35 * day), oc * 0.75);
  bot = mix(bot, mix(hex('#3b463e'), hex('#e7e3d7'), day), fog * 0.65);
  let tint = kf(TINT, sh)[0];
  tint = mix(tint, mix(hex('#e0e4dd'), hex('#c6d1cb'), 1 - day), oc * 0.6);
  tint = mix(tint, mix(hex('#f0eee6'), hex('#cdd6d0'), 1 - day), fog * 0.5);

  const S = AMB.strength;
  let grade = mix([1, 1, 1], tint.map((v, i) => v * Math.min(1.04, light[i])), S);
  grade = grade.map((v, i) => v * lerp(1, SEASON_TINT[season][i], S));
  // the sea: the grade, plus a little of the sky's colour reflected
  const skyT = mix([1, 1, 1], bot.map((v, i) => clamp(v / NOON_BOT[i], 0, 1.05)), 0.2 * S);

  // light direction (world): the sun by day, the moon by night
  const Lsun = [Math.cos(Math.max(elev, 8) * RAD) * sd[0], Math.cos(Math.max(elev, 8) * RAD) * sd[1], Math.sin(Math.max(elev, 8) * RAD)];
  const Lmoon = [Math.cos(40 * RAD) * MOON[0], Math.cos(40 * RAD) * MOON[1], Math.sin(40 * RAD)];
  const L = norm(mix(Lmoon, Lsun, day));
  const relight = lerp(0.3, 1, day) * (1 - oc * 0.7) * (1 - fog * 0.5) * S;

  // shadows: strength and softness move continuously; the direction is bucketed (about hourly)
  const twilightDip = 1 - 0.55 * (1 - Math.abs(day * 2 - 1));
  const shOp = lerp(0.16, 0.34, day) * (1 - oc * 0.72) * (1 - fog * 0.45) * twilightDip;
  const shBlur = 0.7 + oc * 4.5 + fog * 2.5 + warm * 0.6;
  let bucket, vec;
  if (elev > 2 && frac > 0 && frac < 1) {
    const q = Math.round(frac * 12) / 12;
    const e = Math.sin(q * Math.PI) * maxEl;
    bucket = `${season}:${q.toFixed(3)}`;
    vec = shadowVec(sunDir(q), e);
  } else { bucket = 'moon'; vec = SHADOW_BASE.slice(); }

  const lights = Math.max(1 - smooth(-3, 8, elev), rain * 0.5, oc * 0.2, fog * 0.4, snow * 0.35);
  const fogCol = mix(hex('#3b463e'), hex('#ebe7dc'), day);
  const seasonW = SEASONS.map((s) => (s === season ? 1 : 0));

  // ---- dev mode's translation: the floor, the grid, the wire and its glow ----
  // r3-01: re-tuned to sit inside Night moss (devpal.js MOSS). A clear day is Night moss exactly;
  // the night goes deeper and a little cooler (moonlit sage, never cyan), golden hour warms the
  // ground to umber and the grid toward lamplight, cloud and fog grey it out.
  const night = 1 - day;
  const dWarm = warm * (1 - oc * 0.7) * (1 - fog * 0.7); // cloud and fog mute the low sun's colour
  let dBase = mix([0.026, 0.046, 0.042], MOSS_BG, day);
  dBase = mix(dBase, [0.062, 0.060, 0.034], dWarm * 0.8);
  dBase = mix(dBase, [0.046, 0.058, 0.050], oc * 0.6 * day);
  dBase = mix(dBase, [0.058, 0.074, 0.062], fog * 0.5);
  let dGrid = mix([0.52, 0.68, 0.60], MOSS_GRID, day);
  dGrid = mix(dGrid, [0.90, 0.70, 0.42], dWarm * 0.55);
  dGrid = mix(dGrid, [0.64, 0.67, 0.60], oc * 0.5);
  const dGridK = lerp(0.8, 1.05, day) * (1 - oc * 0.15);
  let wireTint = mix([0.86, 0.95, 1.0], [1, 1, 1], day);
  wireTint = mix(wireTint, [1.06, 0.95, 0.82], dWarm * 0.6);
  wireTint = mix(wireTint, [0.94, 0.96, 0.95], oc * 0.5);
  const glowCol = dWarm > 0.25 ? MOSS_LAMP : [0.60, 0.80, 0.68];
  const glowMix = Math.max(dWarm * 0.45, night * 0.22);
  const glowK = lerp(1.22, 0.9, day) * (1 - oc * 0.2);

  // ---- the HTML chrome and pages: warmer paper in the evening, a sun-swung shadow ----
  const C30 = Math.cos(Math.PI / 6);
  const svx = (vec[0] - vec[1]) * C30, svy = (vec[0] + vec[1]) * 0.5;
  const pageWarm = clamp(night * 0.75 + warm * 0.6);
  let wash = mix([1, 1, 1], [1, 0.925, 0.8], pageWarm * 0.55 * S);
  wash = mix(wash, [0.955, 0.958, 0.95], (oc * 0.5 + fog * 0.4) * day * S);
  let paper = mix(hex('#efe6d2'), hex('#e6d3ad'), night * 0.55 * S);
  paper = mix(paper, mul(paper, mix([1, 1, 1], tint, 0.35)), 0.6);

  return {
    hour: h, solar: sh, elev, day, warm, oc, rain, fog, snow, season, frac,
    name: lookName(st),
    grade, skyT, L, relight,
    shadow: { op: shOp / 0.34, soft: clamp((shBlur - 0.7) / 2.2, 0, 1.6), bucket, vec },
    lights, glow: lerp(0.16, 1, lights),
    fogCol, fogHaze: fog * 0.2 * S,
    seasonW, snowCover: clamp(st.snowCover ?? snow),
    dev: { base: dBase, grid: dGrid, gridK: dGridK, wireTint, glowCol, glowMix, glowK, fog },
    ui: {
      paper, wash,
      shx: clamp(svx * 6, -9, 9), shy: clamp(svy * 6 + 4, -2, 14), alpha: 0.12 + (shOp / 0.34) * 0.16,
    },
  };
}
