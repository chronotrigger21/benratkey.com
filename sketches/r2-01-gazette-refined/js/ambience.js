// Ambience model: a continuous state {hour, overcast, rain, fog} -> a "look" (light, sky, tint, shadows).
// Everything the scene and the UI do comes from computeLook(), so a real site could share it.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
export const hex = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const mul = (a, b) => a.map((v, i) => v * (typeof b === "number" ? b : b[i]));
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const css = (c, alpha) => {
  const [r, g, b] = c.map((v) => Math.round(clamp(v) * 255));
  return alpha == null ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
};
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

// [hour, sky top, sky bottom]: moss-family skies, never blue
const SKY = [
  [0, "#121912", "#243027"],
  [4.6, "#141b15", "#2a3428"],
  [5.6, "#3b453d", "#8a7466"],
  [6.4, "#b3baa8", "#eed6c0"],
  [8.0, "#c5cfbb", "#efe0c8"],
  [12, "#cad6c3", "#efe6d2"],
  [16, "#ccd4bd", "#f0e2c4"],
  [17.6, "#d4cfae", "#efdab2"],
  [18.6, "#bba98a", "#e2c39c"],
  [19.5, "#525646", "#a5785c"],
  [20.6, "#19221a", "#323f2f"],
  [24, "#121912", "#243027"],
].map(([h, ...c]) => [h, ...c.map(hex)]);

// Color-grade tint, applied with multiply over sky + scene
const TINT = [
  [0, "#c6d1cb"], [5, "#cad1c8"], [6.4, "#fbe8de"], [8, "#fcf2e7"], [12, "#ffffff"],
  [16, "#fff5e6"], [18, "#fbe8cc"], [19.5, "#e8d0c4"], [20.6, "#c6d1cb"], [24, "#c6d1cb"],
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

export const WEATHER = {
  clear: { overcast: 0, rain: 0, fog: 0 },
  overcast: { overcast: 1, rain: 0, fog: 0 },
  rain: { overcast: 1, rain: 1, fog: 0 },
  fog: { overcast: 0.55, rain: 0, fog: 1 },
};

export const PRESETS = [
  { id: "dawn", name: "Dawn", hour: 6.75, weather: "clear" },
  { id: "noon", name: "Noon", hour: 12.4, weather: "clear" },
  { id: "golden", name: "Golden hour", hour: 17.45, weather: "clear" },
  { id: "rain", name: "Overcast rain", hour: 15, weather: "rain" },
  { id: "night", name: "Lamplit night", hour: 22, weather: "clear" },
  { id: "fog", name: "Fog", hour: 8.2, weather: "fog" },
];
export const presetState = (p) => ({ hour: p.hour, ...WEATHER[p.weather] });

export const hh = (h) => {
  h = ((h % 24) + 24) % 24;
  const H = Math.floor(h), M = Math.floor((h - H) * 60);
  return `${String(H).padStart(2, "0")}:${String(M).padStart(2, "0")}`;
};

export function timeName(h) {
  h = ((h % 24) + 24) % 24;
  if (h < 4.8 || h >= 20.6) return "Lamplit night";
  if (h < 5.8) return "Before dawn";
  if (h < 7.8) return "Dawn";
  if (h < 10.8) return "Morning";
  if (h < 14.2) return "Noon";
  if (h < 16.8) return "Afternoon";
  if (h < 19) return "Golden hour";
  return "Dusk";
}
export function weatherName(st) {
  if (st.rain > 0.5) return "rain";
  if (st.fog > 0.5) return "fog";
  if (st.overcast > 0.5) return "overcast";
  return "clear";
}
export function presetName(st) {
  const t = timeName(st.hour), w = weatherName(st);
  if (w === "rain") return t === "Lamplit night" ? "Rainy night" : "Overcast rain";
  if (w === "fog") return t === "Lamplit night" ? "Foggy night" : "Fog";
  if (w === "overcast") return t === "Lamplit night" ? t : "Overcast " + t.toLowerCase();
  return t;
}

const RAD = Math.PI / 180;
const C30 = Math.cos(Math.PI / 6);

export function computeLook(st) {
  const h = ((st.hour % 24) + 24) % 24;
  const oc = clamp(st.overcast), rain = clamp(st.rain), fog = clamp(st.fog);
  const th = ((h - 6) / 12) * Math.PI; // 6h east, 12h south, 18h west
  const elev = Math.sin(th) * 58;
  const day = smooth(-7, 7, elev);
  const warm = (1 - smooth(5, 26, elev)) * smooth(-8, 2, elev);
  const dS = [Math.cos(th), Math.sin(th)];
  const dM = [-dS[0], -dS[1]];
  const mElev = Math.max(-elev * 0.75, 0);
  const Lv = (d, e) => [Math.cos(e * RAD) * d[0], Math.cos(e * RAD) * d[1], Math.sin(e * RAD)];
  const L = norm(mix(Lv(dM, Math.max(mElev, 28)), Lv(dS, Math.max(elev, 22)), day));

  const sunCol = mix(hex("#fff6e6"), hex("#ffcf9e"), warm * 0.85);
  const dirCol = mix(mul(hex("#a9c0c6"), 0.4), mul(sunCol, 0.52), day);
  const dir = mul(dirCol, 1 - oc * 0.8 - fog * 0.15);
  let amb = mix([0.4, 0.47, 0.47], mix([0.68, 0.67, 0.64], [0.74, 0.69, 0.64], warm), day);
  amb = add(amb, mul([0.1, 0.11, 0.11], oc * day + fog * 0.06));
  amb = mix(amb, [lum(amb), lum(amb), lum(amb)], oc * 0.4);

  // shadow vector on the ground, per unit of height (world units)
  const sv = (d, e) => { const t = Math.tan(Math.max(e, 18) * RAD); return [-d[0] / t, -d[1] / t]; };
  const shW = mix(sv(dM, Math.max(mElev, 34)), sv(dS, elev), day);
  const twilightDip = 1 - 0.55 * (1 - Math.abs(day * 2 - 1));
  const shOp = lerp(0.16, 0.34, day) * (1 - oc * 0.72) * (1 - fog * 0.45) * twilightDip;
  const shBlur = 0.7 + oc * 4.5 + fog * 2.5 + warm * 0.6;
  const shCol = mix([0.08, 0.13, 0.12], [0.25, 0.17, 0.07], day);

  // sky
  let [top, bot] = kf(SKY, h);
  const greyed = (c, toward) => mix([lum(c) * 0.98, lum(c), lum(c) * 0.98], toward, 0.35 * day);
  top = mix(top, greyed(top, hex("#c4c8bd")), oc * 0.75);
  bot = mix(bot, greyed(bot, hex("#d6d4c8")), oc * 0.75);
  const fogSky = mix(hex("#3b463e"), hex("#e7e3d7"), day);
  top = mix(top, fogSky, fog * 0.55);
  bot = mix(bot, fogSky, fog * 0.65);

  let tint = kf(TINT, h)[0];
  tint = mix(tint, mix(hex("#e0e4dd"), hex("#c6d1cb"), 1 - day), oc * 0.6);
  tint = mix(tint, mix(hex("#f0eee6"), hex("#cdd6d0"), 1 - day), fog * 0.5);

  const windows = Math.max(1 - smooth(-3, 9, elev), rain * 0.55, oc * 0.25, fog * 0.4);
  const lamp = Math.max(1 - smooth(-2, 6, elev), fog * 0.85, rain * 0.45);
  const stars = (1 - smooth(-14, -3, elev)) * (1 - oc) * (1 - fog * 0.8);
  const clearSky = (1 - oc * 0.9) * (1 - fog * 0.6);

  // screen-space shadow direction for flat UI cards (per unit "lift")
  let sx = (shW[0] - shW[1]) * C30, sy = (shW[0] + shW[1]) * 0.5;
  const sl = Math.hypot(sx, sy), maxL = 2.4;
  if (sl > maxL) { sx *= maxL / sl; sy *= maxL / sl; }
  const parchment = hex("#efe6d2");
  let paper = mix(parchment, hex("#e2cfa8"), (1 - day) * 0.6);
  paper = mix(paper, mul(paper, tint), 0.45);

  return {
    hour: h, elev, day, warm, oc, rain, fog,
    light: { L, dir, amb },
    shadow: { w: shW, opacity: shOp, blur: shBlur, color: shCol },
    sky: { top, bot },
    tint,
    windows, lamp, stars,
    sun: {
      x: 50 + 40 * Math.cos(th), y: 64 - 54 * Math.sin(th),
      opacity: smooth(-5, 2, elev) * clearSky,
      color: mix(hex("#f8ecc8"), hex("#f0a35f"), warm),
    },
    moon: { x: 50 - 40 * Math.cos(th), y: 64 + 48 * Math.sin(th), opacity: smooth(2, 12, -elev) * clearSky },
    cloud: mix(mix(top, hex("#f4efe2"), 0.55 * day + 0.12), hex("#d0d2c8"), oc * 0.3 * day),
    ui: {
      paper,
      shx: sx * 5, shy: sy * 5 + 1.5,
      blur: 2 + shBlur * 1.6,
      alpha: 0.1 + shOp * 0.55,
      shColor: shCol,
    },
  };
}

// Weather of the day: fixed per date, deterministic
export function weatherOfDay(d = new Date()) {
  const s = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
  let x = Math.sin(s * 12.9898) * 43758.5453;
  x -= Math.floor(x);
  return x < 0.5 ? "clear" : x < 0.7 ? "overcast" : x < 0.85 ? "rain" : "fog";
}
export const liveHour = (d = new Date()) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
