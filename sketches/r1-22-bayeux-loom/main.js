import { PROJECTS, POSTS, SECTIONS } from "./data.js";

/* ============================================================
   Geometry: one long linen band in viewBox units (height H).
   ============================================================ */
const H = 620, W = 6900;
const X2021 = 480, YEAR_W = 400, X2026 = X2021 + 5 * YEAR_W, W2026 = 3600, XNOW = X2026 + W2026; // 6160
const LANE0 = 396, LANE_GAP = 9.5, WRITE_Y = 543;
const NEEDLE = { x: 6450, y: 250, ang: -39, len: 175 };
const rad = (NEEDLE.ang * Math.PI) / 180;
const EYE = { x: NEEDLE.x - Math.cos(rad) * (NEEDLE.len - 22), y: NEEDLE.y - Math.sin(rad) * (NEEDLE.len - 22) };

const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
let reduce = reduceMQ.matches;
reduceMQ.addEventListener?.("change", (e) => { reduce = e.matches; });

const PAL = {
  forest: "#33452a", moss: "#5e7a34", olive: "#6f7446", sage: "#899a6c", oxblood: "#7a2e28",
  lamp: "#e0893a", ochre: "#b08a3e", walnut: "#5b4632", rust: "#9b4f33", cream: "#f6eedc",
  ink: "#3a3428", wink: "#46403a", steel: "#8f8a7a",
};
const LINEN = "#e7dbc0";
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
const light = (c, t = 0.4) => mix(c, "#fff8e8", t);
const dark = (c, t = 0.35) => mix(c, "#1a140c", t);
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function dateParts(s) { const [y, m, d] = s.split("-").map(Number); return { y, m, d }; }
function xOf(s) {
  const { y, m, d } = dateParts(s);
  const f = (m - 1) / 12 + (d - 1) / 365;
  if (y < 2026) return X2021 + (y - 2021) * YEAR_W + f * YEAR_W;
  return X2026 + Math.min(1, f) * W2026;
}
const monthLabel = (s) => { const { y, m } = dateParts(s); return `${MONTHS[m - 1]} ${y}`; };

/* ---------- layout of scenes, lanes, medallions ---------- */
const projects = PROJECTS.map((p) => ({ ...p })).sort((a, b) => a.start.localeCompare(b.start));
let prevSx = -1e9;
projects.forEach((p, i) => {
  p.xs = xOf(p.start);
  p.idx = i;
  p.hw = p.name.length > 14 ? 122 : 98; // half-width of the loop under the scene
  p.sx = Math.max(p.xs + (i === PROJECTS.length - 1 ? 128 : 150), prevSx + 285);
  prevSx = p.sx;
  p.lane = LANE0 + i * LANE_GAP;
  p.base = p.y === "high" ? 238 : 334;
  p.c = PAL[p.color];
});
const posts = POSTS.map((p, i) => ({ ...p, i, x: xOf(p.date) }));
for (let i = 1; i < posts.length; i++) posts[i].x = Math.max(posts[i].x, posts[i - 1].x + 72);

/* ============================================================
   Stitch vocabulary
   ============================================================ */
const sa = (k) => `url(#sa-${k})`;   // satin hatch
const sb = (k) => `url(#sb-${k})`;   // satin, other direction
const la = (k) => `url(#la-${k})`;   // laid and couched
function stem(d, col, w = 2.6, extra = "") {
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${(w * 2.1).toFixed(1)} ${(w * 0.55).toFixed(1)}" ${extra}/>` +
    `<path d="${d}" fill="none" stroke="${light(col, 0.45)}" stroke-width="${(w * 0.32).toFixed(2)}" stroke-linecap="round" stroke-dasharray="${(w * 0.9).toFixed(1)} ${(w * 1.75).toFixed(1)}" opacity=".8" ${extra}/>`;
}
const shape = (d, fill, line, w = 2.2) => `<path d="${d}" fill="${fill}"/>` + stem(d, line, w);
const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
function caption(x, y, text, col, size = 15, cls = "cap", anchor = "middle") {
  return `<text class="${cls}" x="${x}" y="${y}" font-size="${size}" fill="${col}" text-anchor="${anchor}">${text}</text>`;
}
function bigText(x, y, text, k, size, anchor = "middle", ls = ".12em") {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" letter-spacing="${ls}" text-anchor="${anchor}" fill="${sa(k)}" stroke="${dark(PAL[k], 0.15)}" stroke-width="1" stroke-dasharray="2.6 1.3" paint-order="stroke">${text}</text>`;
}

function defs() {
  let s = "";
  for (const [k, c] of Object.entries(PAL)) {
    const l = light(c, 0.45), d = dark(c, 0.3);
    s += `<pattern id="sa-${k}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(58)"><rect width="3" height="2.35" fill="${c}"/><rect width="3" height=".7" fill="${l}" opacity=".6"/></pattern>`;
    s += `<pattern id="sb-${k}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-34)"><rect width="3" height="2.35" fill="${c}"/><rect width="3" height=".7" fill="${l}" opacity=".6"/></pattern>`;
    s += `<pattern id="la-${k}" width="16" height="8" patternUnits="userSpaceOnUse"><rect width="16" height="3.1" fill="${c}"/><rect y="4" width="16" height="3.1" fill="${c}"/><rect width="16" height=".8" fill="${l}" opacity=".5"/><rect y="4" width="16" height=".8" fill="${l}" opacity=".5"/><rect x="2" y="-.4" width="1.3" height="4" fill="${d}"/><rect x="10" y="3.6" width="1.3" height="4" fill="${d}"/></pattern>`;
  }
  s += `<pattern id="linen" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${LINEN}"/><rect width="6" height="1.3" fill="#f1e8d4" opacity=".75"/><rect y="3" width="6" height="1" fill="#d6c7a3" opacity=".5"/><rect width="1.2" height="6" fill="#f3ebd8" opacity=".45"/><rect x="3" width="1" height="6" fill="#d3c39e" opacity=".42"/></pattern>`;
  // slubs: irregular thick threads in the weave
  const r = rng(7);
  let slubs = "";
  for (let i = 0; i < 46; i++) {
    const x = r() * 240, y = r() * 150, w = 8 + r() * 30, horiz = r() < 0.6;
    slubs += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${horiz ? w.toFixed(1) : 1.4}" height="${horiz ? 1.4 : (w * 0.6).toFixed(1)}" fill="${r() < 0.5 ? "#d2c19a" : "#f4ecda"}" opacity="${(0.35 + r() * 0.4).toFixed(2)}"/>`;
  }
  s += `<pattern id="slubs" width="240" height="150" patternUnits="userSpaceOnUse">${slubs}</pattern>`;
  // age: slow tint drift along the strip
  let stops = "";
  const r2 = rng(11);
  for (let i = 0; i <= 14; i++) stops += `<stop offset="${(i / 14).toFixed(3)}" stop-color="#8a6a32" stop-opacity="${(r2() * 0.09).toFixed(3)}"/>`;
  s += `<linearGradient id="age" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0">${stops}</linearGradient>`;
  s += `<linearGradient id="edge" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7a5a2a" stop-opacity=".16"/><stop offset=".06" stop-color="#7a5a2a" stop-opacity="0"/><stop offset=".94" stop-color="#7a5a2a" stop-opacity="0"/><stop offset="1" stop-color="#7a5a2a" stop-opacity=".18"/></linearGradient>`;
  s += motifDefs();
  return `<defs>${s}</defs>`;
}

/* ---------- border motifs ---------- */
const SPADE = "M0 -20C10 -8 22 0 14 10C8 16 2 12 2 8L6 20H-6L-2 8C-2 12 -8 16 -14 10C-22 0 -10 -8 0 -20Z";
const HEART = "M0 16C-20 2 -20 -14 -8 -14C-3 -14 0 -10 0 -7C0 -10 3 -14 8 -14C20 -14 20 2 0 16Z";
const DOG = "M-24 -2C-24 -10 -14 -12 10 -12C16 -12 18 -16 20 -20C24 -24 32 -20 33 -14C33 -10 28 -8 24 -8C22 -4 22 4 16 4H-18C-24 4 -24 2 -24 -2Z";
function motifDefs() {
  const P = PAL;
  const mush = `<g id="m-mush">${shape("M-6 20C-7 8 -5 0 -4 -2H4C5 0 7 8 6 20Z", la("cream"), P.walnut, 1.6)}${shape("M-20 -2C-20 -24 20 -24 20 -2Q0 4 -20 -2Z", sa("oxblood"), P.walnut, 1.6)}<circle cx="-9" cy="-10" r="2.6" fill="${P.cream}"/><circle cx="4" cy="-15" r="2.2" fill="${P.cream}"/><circle cx="11" cy="-6" r="2" fill="${P.cream}"/>${stem("M-17 21q2 -7 4 -10M15 21q-1 -7 -4 -9", P.moss, 1.6)}</g>`;
  const card = (pip, k, rot) => `<g transform="rotate(${rot})">${shape("M-14 -20h28v40h-28Z", sa("cream"), P.ink, 1.5)}<path d="${pip}" transform="scale(.55)" fill="${sa(k)}"/></g>`;
  const cardS = `<g id="m-cards">${card(SPADE, "forest", -12)}</g>`;
  const cardH = `<g id="m-cardh">${card(HEART, "oxblood", 10)}</g>`;
  const book = `<g id="m-book">${shape("M0 -10C-8 -16 -20 -16 -27 -12V14C-20 10 -8 10 0 16Z", la("sage"), P.olive, 1.6)}${shape("M0 -10C8 -16 20 -16 27 -12V14C20 10 8 10 0 16Z", la("sage"), P.olive, 1.6)}${stem("M0 -10V16", P.walnut, 1.6)}${stem("M-21 -6H-6M-21 0H-6M6 -6H21M6 0H21", P.olive, 1)}</g>`;
  const dog = `<g id="m-dog">${shape(DOG, sa("walnut"), dark(P.walnut, 0.3), 1.4)}${stem("M-16 4v9M-9 4v9M9 4v9M15 4v9", P.walnut, 3)}<path d="M22 -18C19 -12 21 -8 25 -9C25 -13 24 -16 22 -18Z" fill="${dark(P.walnut, 0.35)}"/>${stem("M-24 -4C-30 -8 -32 -14 -30 -19", P.walnut, 2)}<circle cx="28" cy="-16" r="1.4" fill="${P.cream}"/>${stem("M18 -12l3 7", P.oxblood, 2)}</g>`;
  const snakeD = "M-28 6C-20 -6 -10 -6 -4 4C2 14 12 14 18 2C22 -6 28 -6 32 -2";
  const snake = `<g id="m-snake"><path d="${snakeD}" fill="none" stroke="${P.forest}" stroke-width="6.5" stroke-linecap="round"/><path d="${snakeD}" fill="none" stroke="#d4b25a" stroke-width="1.7" stroke-dasharray="4 2" stroke-linecap="round"/><ellipse cx="34" cy="-2" rx="5.5" ry="3.8" fill="${P.forest}"/><path d="M39 -2l5 -1.5M39 -2l5 2" stroke="${P.oxblood}" stroke-width="1" fill="none"/></g>`;
  return mush + cardS + cardH + book + dog + snake;
}

/* ---------- linen ground, edges, borders ---------- */
function ground() {
  const r = rng(3);
  let fray = "";
  for (let x = 0; x < W; x += 2.4 + r() * 2) {
    fray += `M${x.toFixed(1)} 9v${-(1.5 + r() * 5).toFixed(1)}`;
    fray += `M${(x + r()).toFixed(1)} 611v${(1.5 + r() * 5).toFixed(1)}`;
  }
  return `<path d="${fray}" stroke="#d9cba9" stroke-width="1" opacity=".9"/>` +
    `<rect x="0" y="8" width="${W}" height="604" fill="url(#linen)"/>` +
    `<rect x="0" y="8" width="${W}" height="604" fill="url(#slubs)"/>` +
    `<rect x="0" y="8" width="${W}" height="604" fill="url(#age)"/>` +
    `<rect x="0" y="8" width="${W}" height="604" fill="url(#edge)"/>`;
}
function borders() {
  const P = PAL;
  let s = stem(`M0 19H${W}M0 25H${W}M0 87H${W}M0 93H${W}`, P.olive, 2.2);
  s += stem(`M0 487H${W}M0 493H${W}M0 595H${W}M0 601H${W}`, P.olive, 2.2);
  // top border: motifs between diagonal bars
  const seq = ["m-mush", "m-cards", "m-book", "m-dog", "m-snake", "m-cardh"];
  let bars = "";
  let i = 0;
  for (let x = 74; x < W - 30; x += 128, i++) {
    s += `<use href="#${seq[i % seq.length]}" x="${x}" y="56"/>`;
    const bx = x + 64;
    bars += `M${bx - 11} 29L${bx + 11} 83`;
  }
  // bottom border: sprigs and bars, avoiding medallions
  let sprigs = "";
  for (let x = 40; x < W - 20; x += 92) {
    if (posts.some((p) => Math.abs(p.x - x) < 50)) continue;
    bars += `M${x - 11} 499L${x + 11} 589`;
    const cx = x + 46;
    if (posts.some((p) => Math.abs(p.x - cx) < 52)) continue;
    sprigs += `M${cx} 580C${cx - 2} 562 ${cx + 2} 530 ${cx} 508`;
    for (let k = 0; k < 3; k++) {
      const y = 568 - k * 20;
      s += `<path d="M${cx} ${y}c-10 -2 -15 -9 -15 -15c8 0 13 6 15 15Z" fill="${sa(k % 2 ? "sage" : "olive")}"/>`;
      s += `<path d="M${cx} ${y - 8}c10 -2 15 -9 15 -15c-8 0 -13 6 -15 15Z" fill="${sb(k % 2 ? "olive" : "sage")}"/>`;
    }
  }
  s += stem(bars, P.olive, 2.2) + stem(sprigs, P.moss, 1.8);
  return s;
}

/* ---------- the opening panel ---------- */
function incipit() {
  const P = PAL;
  let s = stem(rect(34, 112, 392, 360), P.olive, 2) + stem(rect(44, 122, 372, 340), P.oxblood, 1.4);
  for (const [x, y] of [[44, 122], [416, 122], [44, 462], [416, 462]]) s += `<path d="M${x - 7} ${y}l7 -7l7 7l-7 7Z" fill="${sa("lamp")}"/>`;
  s += `<use href="#m-mush" transform="translate(230 168) scale(1.2)"/>`;
  s += bigText(230, 246, "BEN RATKEY", "forest", 44);
  s += caption(230, 278, "PROJECTS & WRITING · 2021 — NOW", P.oxblood, 11, "sub");
  s += `<foreignObject x="70" y="298" width="320" height="64"><div xmlns="http://www.w3.org/1999/xhtml" class="copy-slot">One line: who you are</div></foreignObject>`;
  s += caption(200, 418, "PULL A THREAD", P.olive, 12, "sub");
  s += stem("M300 414H372M362 406l10 8l-10 8", P.olive, 2);
  return s;
}

/* ---------- prologue landscape (2021–2025) ---------- */
const hillY = (x) => 354 + 12 * Math.sin(x / 170) + 7 * Math.sin(x / 67 + 1.3);
function tree(x, top, bot, label) {
  const P = PAL;
  let s = stem(`M${x} ${bot}C${x - 5} ${bot - (bot - top) * 0.4} ${x + 5} ${bot - (bot - top) * 0.7} ${x} ${top + 18}`, P.walnut, 3.4);
  const n = Math.max(2, Math.floor((bot - top - 50) / 46));
  for (let k = 0; k < n; k++) {
    const y = top + 48 + k * 46, sz = 1 - k * 0.08;
    for (const dir of [-1, 1]) {
      const ex = x + dir * 34 * sz, ey = y - 34 * sz;
      s += stem(`M${x} ${y}C${x + dir * 18} ${y - 4} ${x + dir * 36 * sz} ${y - 18} ${ex} ${ey}C${x + dir * 26 * sz} ${ey - 8} ${x + dir * 18} ${ey + 2} ${x + dir * 22} ${ey + 8}`, P.walnut, 2);
      s += `<path d="M${ex} ${ey}c${dir * 4} -10 ${dir * 14} -16 ${dir * 20} -16c0 8 ${-dir * 8} 16 ${-dir * 20} 16Z" fill="${sa(k % 2 ? "olive" : "moss")}"/>`;
    }
  }
  s += `<path d="M${x} ${top + 22}c-12 -8 -14 -22 0 -34c14 12 12 26 0 34Z" fill="${sb("moss")}"/>`;
  if (label) s += bigText(x, top - 12, label, "olive", 30, "middle", ".08em");
  return s;
}
function prologue() {
  const P = PAL;
  let line = "", area = "";
  const x0 = X2021, x1 = X2026 - 30;
  for (let x = x0; x <= x1; x += 16) line += `${x === x0 ? "M" : "L"}${x} ${hillY(x).toFixed(1)}`;
  area = `${line}L${x1} 384L${x0} 384Z`;
  let s = `<path d="${area}" fill="${la("sage")}" opacity=".55"/>` + stem(line, P.olive, 2.6);
  // grass tufts
  let tufts = "";
  const r = rng(21);
  for (let x = x0 + 30; x < x1; x += 40 + r() * 50) {
    const y = hillY(x);
    tufts += `M${x.toFixed(0)} ${(y + 1).toFixed(1)}q-2 -7 -6 -10M${x.toFixed(0)} ${(y + 1).toFixed(1)}q1 -8 4 -12`;
  }
  s += stem(tufts, P.moss, 1.6);
  // sun and birds
  s += `<circle cx="1180" cy="196" r="21" fill="${sa("lamp")}"/>` + stem(circ(1180, 196, 21), dark(P.lamp, 0.2), 1.8);
  let rays = "";
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; rays += `M${(1180 + Math.cos(a) * 29).toFixed(1)} ${(196 + Math.sin(a) * 29).toFixed(1)}L${(1180 + Math.cos(a) * 39).toFixed(1)} ${(196 + Math.sin(a) * 39).toFixed(1)}`; }
  s += stem(rays, P.ochre, 2);
  let birds = "";
  for (const [x, y] of [[860, 176], [884, 188], [1520, 214], [1700, 168], [1724, 180], [2380, 200]]) birds += `M${x} ${y}q6 -7 12 0q6 -7 12 0`;
  s += stem(birds, P.ink, 1.6);
  // small trees on the hills
  for (const x of [690, 1440, 1980]) s += tree(x, hillY(x) - 118, hillY(x) + 2);
  // a house with a smoking chimney
  const hx = 1580, hy = hillY(1580);
  s += shape(`M${hx - 34} ${hy}V${hy - 40}H${hx + 34}V${hy}Z`, la("cream"), P.walnut, 1.8);
  s += shape(`M${hx - 42} ${hy - 38}L${hx} ${hy - 74}L${hx + 42} ${hy - 38}Z`, sa("oxblood"), dark(P.oxblood, 0.3), 1.8);
  s += `<path d="${rect(hx - 8, hy - 26, 16, 26)}" fill="${sa("walnut")}"/>` + `<path d="${rect(hx + 14, hy - 32, 12, 10)}" fill="${sa("lamp")}"/>`;
  s += stem(`M${hx + 22} ${hy - 62}v-18M${hx + 22} ${hy - 86}c-6 -6 6 -12 0 -18c-6 -6 6 -12 0 -18`, P.ink, 1.6);
  // garter snake in the grass, Pepper on the hill
  s += `<use href="#m-snake" transform="translate(1880 ${(hillY(1880) + 6).toFixed(1)}) scale(1.5)"/>`;
  const px = 2290, py = hillY(2290);
  s += `<use href="#m-dog" transform="translate(${px} ${(py - 26).toFixed(1)}) scale(2.1)"/>`;
  s += caption(px + 6, py + 22, "PEPPER", P.walnut, 11, "sub");
  // year trees
  for (let k = 0; k < 5; k++) { const x = X2021 + k * YEAR_W; s += tree(x, 156, k === 0 ? 384 : hillY(x) + 2, String(2021 + k)); }
  s += tree(X2026, 156, 384, "2026");
  s += caption(X2021 + 28, 474, "WHAT HATH GOD WROUGHT · WRITING", P.wink, 11, "sub", "start");
  return s;
}

/* ============================================================
   Scenes: one stitched vignette per project. Local origin is
   the scene's ground line (y = 0), drawn upward.
   ============================================================ */
function mushroom(x, b, h, r) {
  const P = PAL, top = b - h;
  let s = shape(`M${x - r * 0.24} ${b}C${x - r * 0.3} ${b - h * 0.5} ${x - r * 0.2} ${top + 4} ${x - r * 0.18} ${top}H${x + r * 0.18}C${x + r * 0.2} ${top + 4} ${x + r * 0.3} ${b - h * 0.5} ${x + r * 0.24} ${b}Z`, la("cream"), P.walnut, 1.8);
  s += shape(`M${x - r} ${top}C${x - r} ${top - r * 1.15} ${x + r} ${top - r * 1.15} ${x + r} ${top}Q${x} ${top + r * 0.28} ${x - r} ${top}Z`, sa("oxblood"), dark(P.oxblood, 0.35), 2);
  for (const [dx, dy, rr] of [[-0.45, -0.45, 0.13], [0.1, -0.7, 0.11], [0.55, -0.3, 0.1], [-0.05, -0.25, 0.08]]) s += `<circle cx="${x + dx * r}" cy="${top + dy * r}" r="${rr * r}" fill="${PAL.cream}"/>`;
  return s;
}
function hexPath(cx, cy, r) {
  let d = "";
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; d += `${k ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; }
  return d + "Z";
}
const SCENES = {
  monoco() {
    const P = PAL;
    let s = shape("M-58 -128H58V-6H-58Z", la("sage"), P.forest, 2.4);
    s += `<path d="${rect(-18, -136, 36, 14)}" fill="${sa("walnut")}"/>`;
    [-104, -74, -44].forEach((y, i) => {
      s += stem(`M-44 ${y - 9}h18v18h-18Z`, P.ink, 1.8);
      if (i < 2) s += `<path d="M-41 ${y}l5 6l11 -14" fill="none" stroke="${sa("forest")}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += stem(`M-14 ${y}H${i === 2 ? 22 : 42}`, P.forest, 2.2);
    });
    s += shape("M68 -14C80 -62 98 -104 114 -132C102 -98 86 -56 74 -12Z", sa("oxblood"), dark(P.oxblood, 0.3), 1.4);
    s += stem("M64 -4L112 -128", P.ink, 1.4);
    return s;
  },
  lumiere() {
    const P = PAL;
    const heads = [[-96, -100, "sage"], [-88, -30, "olive"], [92, -104, "olive"], [98, -34, "sage"]];
    let s = stem(heads.map(([x, y]) => `M0 -80L${x} ${y}`).join("") + "M-96 -100L-88 -30M92 -104L98 -34", P.ochre, 1.4, 'stroke-opacity=".9"');
    for (const [x, y, k] of heads) {
      s += `<circle cx="${x}" cy="${y - 8}" r="9" fill="${sa(k)}"/>` + shape(`M${x - 14} ${y + 16}C${x - 14} ${y + 2} ${x + 14} ${y + 2} ${x + 14} ${y + 16}Z`, sb(k), dark(PAL[k], 0.2), 1.4);
    }
    s += stem("M-14 -118C-14 -140 14 -140 14 -118", P.ink, 2);
    s += `<path d="M-22 -118H22L16 -108H-16Z" fill="${sa("walnut")}"/>`;
    s += shape("M-18 -108H18L23 -50H-23Z", sa("lamp"), P.walnut, 2.2);
    s += stem("M0 -108V-50M-9 -108L-11 -50M9 -108L11 -50", dark(P.lamp, 0.35), 1.2);
    s += `<path d="M-27 -50H27L22 -40H-22Z" fill="${sa("walnut")}"/>`;
    let rays = "";
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; rays += `M${(Math.cos(a) * 36).toFixed(1)} ${(-79 + Math.sin(a) * 36).toFixed(1)}l${(Math.cos(a) * 9).toFixed(1)} ${(Math.sin(a) * 9).toFixed(1)}`; }
    s += stem(rays, P.lamp, 2);
    s += stem("M-30 -40H30", P.walnut, 2);
    return s;
  },
  hard17() {
    const P = PAL;
    let s = `<path d="M-118 0C-104 -38 104 -38 118 0Z" fill="${la("moss")}"/>` + stem("M-118 0C-104 -38 104 -38 118 0", P.forest, 2);
    const card = (tx, ty, rot, pip, k, num) =>
      `<g transform="translate(${tx} ${ty}) rotate(${rot})">${shape("M-30 -42h60v84h-60Z", sa("cream"), P.ink, 1.8)}<path d="${pip}" transform="scale(1.1)" fill="${sa(k)}"/>${stem(pip, dark(PAL[k], 0.25), 1, 'transform="scale(1.1)"')}<text x="-23" y="-26" font-size="13" font-weight="700" fill="${PAL[k]}">${num}</text><text x="23" y="36" font-size="13" font-weight="700" fill="${PAL[k]}" text-anchor="end">${num}</text></g>`;
    s += card(-32, -70, -10, SPADE, "forest", "10");
    s += card(30, -66, 9, HEART, "oxblood", "7");
    for (let k = 0; k < 4; k++) s += `<ellipse cx="88" cy="${-14 - k * 6}" rx="16" ry="5" fill="${sa(k % 2 ? "ochre" : "oxblood")}"/>` + stem(`M72 ${-14 - k * 6}a16 5 0 0 0 32 0`, P.ink, 1);
    return s;
  },
  memex() {
    const P = PAL;
    let s = stem("M-108 -4H108", P.walnut, 2.6);
    s += shape("M-96 -4V-96H-70V-4Z", sa("olive"), dark(P.olive, 0.3), 1.6);
    s += shape("M-68 -4V-118H-46V-4Z", sb("oxblood"), dark(P.oxblood, 0.3), 1.6);
    s += shape("M-44 -4V-86H-16V-4Z", sa("sage"), dark(P.sage, 0.3), 1.6);
    s += shape("M-14 -4L8 -100L28 -95L6 -4Z", sb("ochre"), dark(P.ochre, 0.3), 1.6);
    s += stem("M-96 -80H-70M-96 -24H-70M-68 -100H-46M-68 -22H-46M-44 -70H-16", P.cream, 1.6);
    s += `<path d="${circ(64, -52, 38)}" fill="${la("olive")}"/>` + stem(circ(64, -52, 38), dark(P.olive, 0.3), 2);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; s += `<circle cx="${(64 + Math.cos(a) * 21).toFixed(1)}" cy="${(-52 + Math.sin(a) * 21).toFixed(1)}" r="7.5" fill="${LINEN}"/>` + stem(circ(64 + Math.cos(a) * 21, -52 + Math.sin(a) * 21, 7.5), P.ink, 1.1); }
    s += `<circle cx="64" cy="-52" r="4" fill="${P.ink}"/>`;
    s += stem("M100 -40C112 -30 110 -14 120 -6", P.ink, 3.2);
    return s;
  },
  flight() {
    const P = PAL;
    const cloud = "M-110 -30C-110 -50 -80 -55 -72 -42C-66 -62 -30 -60 -30 -38C-14 -40 -10 -20 -26 -18H-104C-118 -18 -118 -30 -110 -30Z";
    let s = shape(cloud, la("cream"), P.sage, 2);
    s += `<g transform="translate(150 -66) scale(.75)">${shape(cloud, la("cream"), P.sage, 2.4)}</g>`;
    s += `<path d="M-96 -6C-40 -50 0 -86 40 -100" fill="none" stroke="${P.sage}" stroke-width="2.4" stroke-dasharray="7 7" stroke-linecap="round"/>`;
    s += `<g transform="translate(66 -108) rotate(-16)">${shape("M-40 0C-40 -7 30 -9 44 -2C48 0 44 5 38 5L-36 6C-40 6 -40 2 -40 0Z", sa("sage"), dark(P.sage, 0.35), 1.8)}${shape("M-4 1L-22 28H-11L17 3Z", sb("sage"), dark(P.sage, 0.35), 1.6)}${shape("M-4 -2L-16 -20H-8L14 -4Z", sb("sage"), dark(P.sage, 0.35), 1.4)}${shape("M-35 0L-46 -17H-38L-25 -1Z", sb("olive"), dark(P.olive, 0.3), 1.4)}<circle cx="-14" cy="-2" r="1.6" fill="${P.cream}"/><circle cx="-4" cy="-2.4" r="1.6" fill="${P.cream}"/><circle cx="6" cy="-2.8" r="1.6" fill="${P.cream}"/><circle cx="16" cy="-3" r="1.6" fill="${P.cream}"/></g>`;
    s += shape("M-66 -104l-7 22l7 -5l7 5Z", sa("oxblood"), dark(P.oxblood, 0.3), 1.2);
    s += `<circle cx="-66" cy="-108" r="11" fill="${sa("ochre")}"/>` + stem(circ(-66, -108, 11), dark(P.ochre, 0.3), 1.6);
    s += `<path d="M-66 -114l1.8 4l4.2 .4l-3.2 2.8l1 4.2l-3.8 -2.2l-3.8 2.2l1 -4.2l-3.2 -2.8l4.2 -.4Z" fill="${P.cream}"/>`;
    return s;
  },
  agent() {
    const P = PAL;
    let s = shape("M-100 -4V-68H-22V-4Z", la("sage"), P.walnut, 2);
    s += shape("M-110 -64L-61 -110L-12 -64Z", sa("oxblood"), dark(P.oxblood, 0.3), 2);
    s += `<path d="${rect(-74, -36, 18, 32)}" fill="${sa("walnut")}"/>` + `<path d="${rect(-46, -56, 16, 14)}" fill="${sa("lamp")}"/>` + stem(rect(-46, -56, 16, 14), P.walnut, 1.2);
    s += shape("M12 -4V-104H62V-4Z", sa("walnut"), P.ink, 2);
    s += stem("M20 -86H54M20 -70H54M20 -54H54", P.cream, 1.6);
    s += `<circle cx="22" cy="-22" r="3" fill="${P.lamp}"/><circle cx="32" cy="-22" r="3" fill="${P.moss}"/><circle cx="42" cy="-22" r="3" fill="${P.lamp}"/>`;
    s += `<path d="M-22 -14C-8 -14 -4 -30 12 -30" fill="none" stroke="${P.ink}" stroke-width="2" stroke-dasharray="4 3"/>`;
    s += shape("M66 -138H120C124 -138 126 -136 126 -132V-112C126 -108 124 -106 120 -106H90L78 -94L80 -106H66C62 -106 60 -108 60 -112V-132C60 -136 62 -138 66 -138Z", sa("cream"), P.walnut, 1.6);
    s += `<text x="93" y="-116" font-size="15" font-weight="700" fill="${P.walnut}" text-anchor="middle">&gt;_</text>`;
    return s;
  },
  timetravel() {
    const P = PAL;
    let s = shape("M-104 -4V-12H-74V-4Z", sa("cream"), P.walnut, 1.4) + shape("M-102 -12V-100H-76V-12Z", la("cream"), P.walnut, 1.6) + shape("M-106 -100V-110H-72V-100Z", sa("cream"), P.walnut, 1.4);
    s += stem("M-95 -96V-16M-89 -96V-16M-83 -96V-16", P.ochre, 1.2);
    s += `<path d="M-38 -130H38V-119H-38Z" fill="${sa("ochre")}"/><path d="M-38 -11H38V0H-38Z" fill="${sa("ochre")}"/>`;
    s += stem("M-33 -119V-11M33 -119V-11", P.walnut, 2.4);
    const glass = "M-26 -119C-26 -84 -6 -74 -4 -65C-6 -56 -26 -46 -26 -11H26C26 -46 6 -56 4 -65C6 -74 26 -84 26 -119Z";
    s += `<path d="${glass}" fill="#efe7d4"/>` + `<path d="M-19 -98C-14 -84 -6 -78 -2 -68H2C6 -78 14 -84 19 -98Z" fill="${sa("ochre")}"/>` + `<path d="M-24 -11C-18 -34 18 -34 24 -11Z" fill="${sb("ochre")}"/>` + stem("M0 -66V-28", P.ochre, 1.2, 'stroke-dasharray="2 2"') + stem(glass, P.ink, 1.6);
    s += shape("M72 -4V-92h7v-9h9v9h9v-9h9v9h7V-4Z", la("olive"), dark(P.olive, 0.3), 1.6);
    s += `<path d="M87 -70h12v18h-12Z" fill="${sa("walnut")}"/>`;
    return s;
  },
  mosswick() {
    const P = PAL;
    let s = `<path d="M-118 0C-84 -28 84 -28 118 0Z" fill="${la("moss")}"/>` + stem("M-118 0C-84 -28 84 -28 118 0", P.forest, 2);
    s += mushroom(-38, -14, 62, 40) + mushroom(40, -12, 40, 27) + mushroom(86, -4, 22, 15);
    s += stem("M-96 -8q-2 -8 -6 -12M-92 -8q1 -9 4 -13M8 -16q-2 -8 -5 -11M64 -10q1 -8 4 -12", P.moss, 1.8);
    return s;
  },
  unciv() {
    const P = PAL;
    let s = "";
    const hx = [[-45, -118, "moss"], [0, -118, "ochre"], [45, -118, "sage"], [-22.5, -80, "olive"], [22.5, -80, "moss"], [67.5, -80, "ochre"], [-67.5, -80, "sage"]];
    for (const [x, y, k] of hx) s += shape(hexPath(x, y, 25), la(k), P.walnut, 1.6);
    s += `<path d="M2 -128l6 -14l6 14Z" fill="${sa("oxblood")}"/>` + stem("M8 -142V-128", P.ink, 1.4);
    s += `<g transform="translate(0 -26)">${shape("M-50 -18C-66 -18 -74 0 -70 14C-66 26 -54 26 -46 16L-32 4H32L46 16C54 26 66 26 70 14C74 0 66 -18 50 -18Z", sa("rust"), dark(P.rust, 0.35), 2)}<path d="M-46 -5h6v-6h6v6h6v6h-6v6h-6v-6h-6Z" fill="${P.cream}"/><circle cx="38" cy="-8" r="4" fill="${P.cream}"/><circle cx="48" cy="0" r="4" fill="${P.lamp}"/><circle cx="28" cy="0" r="4" fill="${P.cream}"/><circle cx="38" cy="8" r="4" fill="${P.cream}"/></g>`;
    return s;
  },
};
function scenes() {
  let s = "";
  for (const p of projects) {
    const capCol = p.color === "lamp" ? dark(p.c, 0.3) : p.color === "sage" ? dark(p.c, 0.45) : p.color === "ochre" ? dark(p.c, 0.25) : p.c;
    s += `<g class="scene" data-id="${p.id}" transform="translate(${p.sx} ${p.base})">` +
      `<ellipse class="glow" cx="0" cy="-58" rx="150" ry="104" fill="#f4ecd8"/>` +
      SCENES[p.id]() +
      caption(0, 30, p.name.toUpperCase(), capCol, p.name.length > 14 ? 12.5 : 15, p.name.length > 14 ? "cap long" : "cap") +
      caption(0, 46, monthLabel(p.start), PAL.ink, 10, "sub") + `</g>`;
  }
  return s;
}

/* ---------- medallions for posts ---------- */
function medallions() {
  let s = "";
  for (const p of posts) {
    const { y, m } = dateParts(p.date);
    s += `<g class="medal" data-post="${p.i}" transform="translate(${p.x.toFixed(1)} ${WRITE_Y})"><title>${p.title}</title>` +
      `<circle class="glow" r="44" fill="#f7f0de"/>` +
      `<circle r="31" fill="#efe6d1"/>` +
      `<circle class="ring" r="27.5" fill="none" stroke="${sa("wink")}" stroke-width="6"/>` +
      stem(circ(0, 0, 32), PAL.oxblood, 1.4) +
      `<path d="M-6 -16c4 -6 10 -8 14 -8c-2 4 -6 10 -12 12Z" fill="${sa("oxblood")}"/>` +
      caption(0, 2, MONTHS[m - 1], PAL.wink, 8.5, "sub") +
      `<text x="0" y="16" font-size="13" font-weight="700" fill="${PAL.wink}" text-anchor="middle">${y}</text></g>`;
  }
  return s;
}

/* ---------- the unfinished end: needle, NOW, chalk underdrawing ---------- */
function ending() {
  const P = PAL;
  let s = tree(XNOW + 50, 156, 384, "NOW");
  const chalk = `fill="none" stroke="#b4a582" stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round"`;
  s += `<path d="${rect(6610, 140, 230, 250)}" ${chalk}/>`;
  s += `<path d="M6680 360C6676 320 6684 300 6688 292H6712C6716 300 6724 320 6720 360ZM6650 292C6650 240 6750 240 6750 292Q6700 304 6650 292Z" ${chalk}/>`;
  s += `<path d="${hexPath(6790, 330, 22)}" ${chalk}/><path d="M6770 190q30 -30 50 0" ${chalk}/>`;
  s += `<text x="6725" y="420" font-size="11" fill="#a8997a" text-anchor="middle" class="sub">NEXT</text>`;
  // needle
  s += `<g transform="translate(${NEEDLE.x} ${NEEDLE.y}) rotate(${NEEDLE.ang})"><path d="M-${NEEDLE.len} 0C-${NEEDLE.len - 10} -5.5 ${NEEDLE.len - 30} -4 ${NEEDLE.len} 0C${NEEDLE.len - 30} 4 -${NEEDLE.len - 10} 5.5 -${NEEDLE.len} 0Z" fill="${sa("steel")}"/>` +
    stem(`M-${NEEDLE.len} 0C-${NEEDLE.len - 10} -5.5 ${NEEDLE.len - 30} -4 ${NEEDLE.len} 0C${NEEDLE.len - 30} 4 -${NEEDLE.len - 10} 5.5 -${NEEDLE.len} 0Z`, dark(P.steel, 0.3), 1) +
    `<ellipse cx="-${NEEDLE.len - 22}" cy="0" rx="9" ry="2.2" fill="${LINEN}"/>` +
    `<path d="M-${NEEDLE.len - 40} -1.6H${NEEDLE.len - 40}" stroke="#f3efe4" stroke-width="1" opacity=".6"/></g>`;
  return s;
}
// threads pass through the eye and hang loose as one twisted bundle
function bundle() {
  const cols = [PAL.forest, PAL.lamp, PAL.oxblood, PAL.olive, PAL.moss, PAL.rust];
  let s = "";
  cols.forEach((c, i) => {
    const o = (i - 2.5) * 2.2;
    s += `<path d="M${EYE.x} ${EYE.y}C${EYE.x - 20 + o} ${EYE.y - 40} ${EYE.x - 70 + o} ${EYE.y - 30} ${EYE.x - 64 + o * 2} ${EYE.y + 10}C${EYE.x - 58 + o * 2} ${EYE.y + 50} ${EYE.x - 10 + o * 3} ${EYE.y + 60} ${EYE.x + 4 + o * 3} ${EYE.y + 104}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${18 + i * 3} 3"/>`;
  });
  return s;
}

/* ---------- thread routes ---------- */
function routeFor(p) {
  const { xs, sx, lane: y, base, hw } = p, b = base + 10, o = hw + 52;
  return `M${xs} ${y}H${Math.max(xs, sx - o)}C${sx - o + 32} ${y} ${sx - hw - 30} ${b} ${sx - hw} ${b}H${sx + hw}C${sx + hw + 30} ${b} ${sx + o - 32} ${y} ${sx + o} ${y}H6190C6262 ${y} ${EYE.x - 70} ${EYE.y + 10} ${EYE.x} ${EYE.y}`;
}
const WRITE_ROUTE = `M${X2021} ${WRITE_Y}H6190C6280 ${WRITE_Y} ${EYE.x - 60} ${EYE.y + 40} ${EYE.x} ${EYE.y}`;
function threadMarkup(id, name, route, c, x, y) {
  const l = light(c, 0.45);
  let tassel = `<path d="M0 0C-8 4 -12 14 -10 26" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`;
  for (let k = -3; k <= 3; k++) tassel += `<path d="M${-10 + k * 1.2} 31Q${-10 + k * 2.6} 42 ${-10 + k * 4} ${52 + (k % 2) * 3}" fill="none" stroke="${k % 2 ? l : c}" stroke-width="1.7" stroke-linecap="round"/>`;
  tassel += `<path d="${rect(-15.5, 25, 11, 7)}" fill="${sa("cream")}"/><path d="M-15.5 27.3h11M-15.5 29.6h11" stroke="${dark(c, 0.2)}" stroke-width="1"/>`;
  tassel += `<circle cx="-10" cy="32" r="22" fill="transparent"/>`;
  return `<g class="thread" data-thread="${id}" tabindex="0" role="button" aria-label="Pull the ${name} thread">` +
    `<path class="t-hit" d="${route}" fill="none" stroke="transparent" stroke-width="22" pointer-events="stroke"/>` +
    `<path class="t-shadow" fill="none" stroke="rgba(40,28,12,.4)" stroke-width="6" stroke-linecap="round" pointer-events="none"/>` +
    `<path class="t-main" fill="none" stroke="${c}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>` +
    `<path class="t-hi" fill="none" stroke="${l}" stroke-width="1.3" stroke-linecap="round" opacity=".75" pointer-events="none"/>` +
    `<g class="tassel"><g transform="translate(${x} ${y})">${tassel}</g></g></g>`;
}

/* ============================================================
   Build the strip
   ============================================================ */
const svg = document.getElementById("strip");
svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
let threadsSvg = `<g id="threads">` + threadMarkup("writing", "What Hath God Wrought", WRITE_ROUTE, PAL.wink, X2021, WRITE_Y);
for (const p of projects) threadsSvg += threadMarkup(p.id, p.name, routeFor(p), p.c, p.xs, p.lane);
threadsSvg += `</g>`;
svg.innerHTML = defs() + ground() + borders() + incipit() + prologue() + scenes() + ending() + threadsSvg + bundle() + medallions();

/* ---------- thread state ---------- */
const threads = [];
const byId = {};
function makeThread(id, data) {
  const g = svg.querySelector(`[data-thread="${id}"]`);
  const hit = g.querySelector(".t-hit");
  const len = hit.getTotalLength();
  const pts = [];
  const step = 8;
  const at = (s) => { const q = hit.getPointAtLength(s); return { s, x: q.x, y: q.y }; };
  for (let s = 0; s <= len; s += step) pts.push(at(s));
  if (pts[pts.length - 1].s < len) pts.push(at(len));
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
    pts[i].nx = -dy / m; pts[i].ny = dx / m;
  }
  const t = {
    id, data, g, len, pts,
    main: g.querySelector(".t-main"), hi: g.querySelector(".t-hi"), shadow: g.querySelector(".t-shadow"), tassel: g.querySelector(".tassel"),
    D: { x: 0, y: 0 }, V: { x: 0, y: 0 }, sg: 0, h: 0, slack: 1, op: 1, phase: Math.random() * 6, dragging: false, dirty: true,
  };
  threads.push(t); byId[id] = t;
  renderThread(t);
}
makeThread("writing", { kind: "writing" });
for (const p of projects) makeThread(p.id, { kind: "project", ...p });

function renderThread(t) {
  const dm = Math.hypot(t.D.x, t.D.y);
  const T = Math.max(t.h, Math.min(1, dm / 70));
  const A = 1.4 * t.slack * (1 - T);
  const L = 150 + dm * 1.8;
  let d = "";
  for (const p of t.pts) {
    const pin = Math.min(1, (t.len - p.s) / 160);
    const w = A * pin * Math.sin(p.s * 0.085 + t.phase);
    const g = Math.exp(-(((p.s - t.sg) / L) ** 2)) * pin;
    const x = p.x + p.nx * w + t.D.x * g;
    const y = p.y + p.ny * w + t.D.y * g - 2.5 * T * pin;
    d += (d ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  const dash = `${(22 + 10 * T).toFixed(1)} ${(9 * (1 - T) + 1.2).toFixed(1)}`;
  t.main.setAttribute("d", d); t.hi.setAttribute("d", d); t.shadow.setAttribute("d", d);
  t.main.setAttribute("stroke-dasharray", dash); t.hi.setAttribute("stroke-dasharray", dash); t.shadow.setAttribute("stroke-dasharray", dash);
  t.main.setAttribute("stroke-width", (4.4 + 1.6 * T).toFixed(2));
  t.shadow.setAttribute("transform", `translate(${(1 + 3 * T).toFixed(1)} ${(1.5 + 6 * T).toFixed(1)})`);
  t.shadow.setAttribute("stroke-width", (5 + 3 * T).toFixed(1));
  t.shadow.setAttribute("opacity", (0.25 + 0.45 * T).toFixed(2));
  const g0 = Math.exp(-((t.sg / L) ** 2));
  t.tassel.setAttribute("transform", `translate(${(t.D.x * g0).toFixed(1)} ${(t.D.y * g0 - 2.5 * T).toFixed(1)})`);
  t.g.style.opacity = t.op.toFixed(3);
}

/* ============================================================
   Camera, physics loop
   ============================================================ */
const band = document.getElementById("band");
const roll = document.getElementById("roll");
const rollShadow = document.getElementById("rollShadow");
const isPhone = () => innerWidth <= 720;
let scale = 1, viewW = 1000, cam = 0, camT = 0, vel = 0, tween = null, dragPan = false;
let sel = null, selPost = null, tagAnchor = null;

function clampX(x) { return Math.max(-20, Math.min(W - viewW + 20, x)); }
function layout() {
  const bh = band.clientHeight;
  scale = bh / H;
  svg.setAttribute("width", (W * scale).toFixed(1));
  svg.setAttribute("height", (H * scale).toFixed(1));
  Object.assign(rollShadow.style, { top: `${8 * scale}px`, width: `${W * scale}px`, height: `${604 * scale}px` });
  viewW = band.clientWidth / scale;
  cam = camT = clampX(cam);
  applyCam();
}
function applyCam() {
  roll.style.transform = `translate3d(${(-cam * scale).toFixed(2)}px,0,0)`;
  rulerWin.style.left = `${(cam / W) * 100}%`;
  rulerWin.style.width = `${(viewW / W) * 100}%`;
  positionTag();
}
const easeGlide = (k) => 1 - Math.pow(1 - k, 3.2);
function glideTo(x, dur = 1200) {
  x = clampX(x); vel = 0;
  if (reduce) { tween = null; cam = camT = x; applyCam(); return; }
  tween = { from: cam, to: x, t0: performance.now(), dur };
  kick();
}

let running = false, last = 0;
function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
function approach(o, key, target, rate, dt) {
  const v = o[key];
  if (v === target) return false;
  if (reduce || Math.abs(target - v) < 0.003) { o[key] = target; return true; }
  o[key] = v + (target - v) * (1 - Math.exp(-dt * rate));
  return true;
}
function stepThread(t, dt) {
  let moving = t.dirty;
  if (!t.dragging) {
    const dm = Math.hypot(t.D.x, t.D.y), vm = Math.hypot(t.V.x, t.V.y);
    if (dm || vm) {
      if (reduce) { t.D.x = t.D.y = t.V.x = t.V.y = 0; }
      else {
        const k = 105, c = 8.5; // soft, slightly underdamped spring
        const sub = 2, h = dt / sub;
        for (let i = 0; i < sub; i++) {
          t.V.x += (-k * t.D.x - c * t.V.x) * h; t.V.y += (-k * t.D.y - c * t.V.y) * h;
          t.D.x += t.V.x * h; t.D.y += t.V.y * h;
        }
        if (Math.hypot(t.D.x, t.D.y) < 0.05 && Math.hypot(t.V.x, t.V.y) < 0.4) t.D.x = t.D.y = t.V.x = t.V.y = 0;
      }
      moving = true;
    }
  }
  const other = sel && sel !== t;
  if (approach(t, "h", sel === t ? 0.32 : 0, 4, dt)) moving = true;
  if (approach(t, "slack", other ? 3.6 : 1, 2.5, dt)) moving = true;
  if (approach(t, "op", other ? 0.3 : 1, 4, dt)) moving = true;
  t.dirty = false;
  return moving;
}
function frame(now) {
  const dt = Math.min(0.034, (now - last) / 1000); last = now;
  let more = false;
  if (tween) {
    const k = Math.min(1, (now - tween.t0) / tween.dur);
    cam = camT = tween.from + (tween.to - tween.from) * easeGlide(k);
    if (k >= 1) tween = null; else more = true;
  } else if (!dragPan) {
    if (vel) { camT = clampX(camT + vel * dt); vel *= Math.exp(-dt * 3.2); if (Math.abs(vel) < 4) vel = 0; else more = true; }
    const diff = camT - cam;
    if (Math.abs(diff) > 0.3 && !reduce) { cam += diff * (1 - Math.exp(-dt * 12)); more = true; } else cam = camT;
  }
  applyCam();
  for (const t of threads) if (stepThread(t, dt)) { renderThread(t); more = true; }
  if (more) requestAnimationFrame(frame); else running = false;
}

/* ============================================================
   Selection and the linen tag
   ============================================================ */
const tag = document.getElementById("tag");
const tagBody = document.getElementById("tagBody");
const tagCard = document.getElementById("tagCard");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function setHighlights() {
  svg.classList.toggle("has-sel", !!sel);
  svg.querySelectorAll(".scene").forEach((el) => el.classList.toggle("sel", !!sel && el.dataset.id === sel.id));
  svg.querySelectorAll(".medal").forEach((el) => el.classList.toggle("sel", !!sel && sel.id === "writing" && (selPost === null || +el.dataset.post === selPost)));
}
function openTag(html, anchor) {
  tagBody.innerHTML = html;
  tagAnchor = anchor;
  tag.hidden = false;
  // restart the unfold
  tagCard.style.animation = "none"; void tagCard.offsetWidth; tagCard.style.animation = "";
  positionTag();
}
function positionTag() {
  if (tag.hidden || isPhone()) return;
  const bw = band.clientWidth;
  const tw = tag.offsetWidth || 300;
  let left = tagAnchor == null ? bw - tw - 24 : (tagAnchor - cam) * scale;
  left = Math.max(12, Math.min(bw - tw - 12, left));
  tag.style.left = `${left}px`;
  tag.style.top = `${Math.max(0, band.offsetTop - 14)}px`;
}
function projectTag(p) {
  const facts = [["Started", monthLabel(p.start)], ...p.facts];
  return `<p class="tag-kicker"><span class="bobbin" style="--c:${p.c}"></span>Project · thread ${p.idx + 1} of ${projects.length}</p>` +
    `<h2>${esc(p.name)}</h2><dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` +
    `<div class="copy-slot">Two lines: what it is, why you made it</div><a class="go" href="#">Open project →</a>`;
}
function writingTag() {
  return `<p class="tag-kicker"><span class="bobbin" style="--c:${PAL.wink}"></span>Writing · ${posts.length} posts</p><h2>What Hath God Wrought</h2>` +
    `<ul class="postlist">${posts.slice().reverse().map((p) => `<li><a href="#" data-goto-post="${p.i}" style="color:inherit;text-decoration:none">${esc(p.title)}</a> <span style="opacity:.6;font-size:.7rem">${monthLabel(p.date)}</span></li>`).join("")}</ul>` +
    `<div class="copy-slot">One line: what the blog is</div><a class="go" href="#">Open Writing →</a>`;
}
function postTag(p) {
  return `<p class="tag-kicker"><span class="bobbin" style="--c:${PAL.wink}"></span>Post · ${monthLabel(p.date)}</p><h2 style="text-transform:none;letter-spacing:.02em">${esc(p.title)}</h2>` +
    `<dl><dt>Thread</dt><dd>What Hath God Wrought</dd><dt>Date</dt><dd>${p.date}</dd></dl><a class="go" href="#">Read post →</a>`;
}

function select(t, { fromDrag = false, post = null } = {}) {
  const changed = sel !== t || selPost !== post;
  sel = t; selPost = post;
  t.g.parentNode.appendChild(t.g); // lift above the other threads
  setHighlights();
  if (t.id === "writing") {
    if (post != null) {
      const p = posts[post];
      if (changed || tag.hidden) openTag(postTag(p), p.x + 50);
      if (!fromDrag && (p.x < cam + 40 || p.x > cam + viewW - 40)) glideTo(p.x - viewW * (isPhone() ? 0.5 : 0.35));
    } else if (changed || tag.hidden) openTag(writingTag(), null);
  } else {
    const p = t.data;
    if (changed || tag.hidden) openTag(projectTag(p), p.sx + 160);
    if (!fromDrag) glideTo(p.sx - viewW * (isPhone() ? 0.5 : 0.36));
  }
  kick();
}
function closeTag() {
  sel = null; selPost = null; tag.hidden = true; setHighlights(); kick();
}
function showSection(name) {
  if (name === "Projects") { closeTag(); glideTo(X2026 - 40); return; }
  if (name === "Writing") { select(byId.writing); glideTo(X2021 - 60); return; }
  sel = null; selPost = null; setHighlights(); kick();
  openTag(`<p class="tag-kicker">Section</p><h2>${name}</h2><div class="copy-slot">Placeholder: the ${name} page</div><a class="go" href="#">Open ${name} →</a>`, null);
}
function tug(t, fromTassel) {
  if (reduce) return;
  if (fromTassel) { t.sg = 0; t.V.x = -130; t.V.y = 230; }
  else { t.V.y -= 250; }
  t.dirty = true; kick();
}

document.getElementById("tagClose").addEventListener("click", closeTag);
tagBody.addEventListener("click", (e) => {
  const a = e.target.closest("[data-goto-post]");
  if (a) { e.preventDefault(); select(byId.writing, { post: +a.dataset.gotoPost }); }
});

/* ============================================================
   Input: pan, pull, wheel, keys
   ============================================================ */
function toView(e) {
  const r = band.getBoundingClientRect();
  return { x: cam + (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
}
function nearestS(t, v) {
  let best = 0, bd = Infinity;
  for (const p of t.pts) { const d = (p.x - v.x) ** 2 + (p.y - v.y) ** 2; if (d < bd) { bd = d; best = p.s; } }
  return best;
}
let ptr = null;
band.addEventListener("pointerdown", (e) => {
  if (e.button > 0 || ptr) return;
  const th = e.target.closest("[data-thread]");
  ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, target: e.target, moved: false, hist: [[e.clientX, performance.now()]] };
  band.setPointerCapture(e.pointerId);
  if (th) {
    const t = byId[th.dataset.thread];
    ptr.mode = "pull"; ptr.thread = t; ptr.tassel = !!e.target.closest(".tassel");
    t.sg = ptr.tassel ? 0 : nearestS(t, toView(e));
    t.dragging = true; t.V.x = t.V.y = 0; t.D.x = t.D.y = 0; t.dirty = true;
    kick();
  } else {
    ptr.mode = "pan"; ptr.cam0 = cam; tween = null; vel = 0; camT = cam; dragPan = true;
    band.classList.add("panning");
  }
});
band.addEventListener("pointermove", (e) => {
  if (!ptr || e.pointerId !== ptr.id) return;
  const dx = e.clientX - ptr.x0, dy = e.clientY - ptr.y0;
  if (!ptr.moved && Math.hypot(dx, dy) > 6) ptr.moved = true;
  if (ptr.mode === "pull") {
    const t = ptr.thread;
    const rx = dx / scale, ry = dy / scale, m = Math.hypot(rx, ry), maxD = 95;
    const f = m ? (maxD * (1 - Math.exp(-m / maxD))) / m : 0; // rubber-band resistance
    t.D.x = rx * f; t.D.y = ry * f; t.dirty = true;
    if (m > 26 && sel !== t) select(t, { fromDrag: true });
    kick();
  } else {
    cam = camT = clampX(ptr.cam0 - dx / scale);
    ptr.hist.push([e.clientX, performance.now()]);
    if (ptr.hist.length > 6) ptr.hist.shift();
    applyCam();
  }
});
function endPointer(e, cancelled) {
  if (!ptr || e.pointerId !== ptr.id) return;
  const p = ptr; ptr = null;
  if (p.mode === "pull") {
    const t = p.thread;
    t.dragging = false;
    if (!p.moved && !cancelled) { select(t); tug(t, p.tassel); }
    kick();
  } else {
    dragPan = false; band.classList.remove("panning");
    if (!p.moved && !cancelled) clickAt(p.target);
    else if (!reduce && p.hist.length > 1) {
      const [x1, t1] = p.hist[p.hist.length - 1], [x0, t0] = p.hist[0];
      const dtm = (t1 - t0) / 1000;
      if (dtm > 0 && performance.now() - t1 < 80) vel = -((x1 - x0) / scale) / dtm;
    }
    kick();
  }
}
band.addEventListener("pointerup", (e) => endPointer(e, false));
band.addEventListener("pointercancel", (e) => endPointer(e, true));

function clickAt(target) {
  const medal = target.closest?.(".medal");
  if (medal) { select(byId.writing, { post: +medal.dataset.post }); return; }
  const scene = target.closest?.(".scene");
  if (scene) { const t = byId[scene.dataset.id]; select(t); tug(t, false); return; }
  if (sel || !tag.hidden) closeTag();
}

addEventListener("wheel", (e) => {
  if (e.target.closest?.(".tag-card")) return;
  e.preventDefault();
  let d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (e.deltaMode === 1) d *= 32;
  tween = null; vel = 0;
  camT = clampX(camT + d / scale);
  if (reduce) { cam = camT; applyCam(); }
  kick();
}, { passive: false });

addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeTag(); return; }
  const th = e.target.closest?.("[data-thread]");
  if (th && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); const t = byId[th.dataset.thread]; select(t); tug(t, true); return; }
  if (e.target.closest?.("nav, .tag-card")) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); glideTo(camT + (e.key === "ArrowRight" ? 1 : -1) * viewW * 0.45, 700); }
  if (e.key === "Home") glideTo(0);
  if (e.key === "End") glideTo(W);
});
// keep keyboard focus visible: glide to a focused thread's tassel
svg.addEventListener("focusin", (e) => {
  const th = e.target.closest?.("[data-thread]");
  if (!th || ptr) return;
  const t = byId[th.dataset.thread];
  const x = t.pts[0].x;
  if (x < cam + 40 || x > cam + viewW - 40) glideTo(x - viewW * 0.3, 700);
});

/* ============================================================
   Ruler / minimap
   ============================================================ */
const ruler = document.getElementById("ruler");
const rulerSvg = document.getElementById("rulerSvg");
const rulerLabels = document.getElementById("rulerLabels");
const rulerWin = document.getElementById("rulerWin");
(function buildRuler() {
  rulerSvg.setAttribute("viewBox", `0 0 ${W} 46`);
  let s = "", labels = "";
  const ns = `vector-effect="non-scaling-stroke"`;
  for (let k = 0; k <= 5; k++) {
    const x = X2021 + k * YEAR_W;
    s += `<line x1="${x}" x2="${x}" y1="0" y2="46" stroke="rgba(236,227,204,.28)" stroke-width="1" ${ns}/>`;
    labels += `<span style="left:${(x / W) * 100}%"><b>${isPhone() ? "’" + (21 + k) : 2021 + k}</b></span>`;
  }
  for (let m = 1; m < 12; m++) {
    const x = X2026 + (m / 12) * W2026;
    s += `<line x1="${x}" x2="${x}" y1="0" y2="7" stroke="rgba(236,227,204,.25)" stroke-width="1" ${ns}/>`;
    labels += `<span class="m" style="left:${(x / W) * 100}%">${MONTHS[m][0]}</span>`;
  }
  s += `<line x1="${XNOW}" x2="${XNOW}" y1="0" y2="46" stroke="${PAL.lamp}" stroke-width="1" ${ns}/>`;
  labels += `<span style="left:${(XNOW / W) * 100}%;color:${PAL.lamp}">NOW</span>`;
  projects.forEach((p, i) => {
    s += `<line data-r="${p.id}" x1="${p.xs}" x2="${EYE.x}" y1="${10 + i * 1.9}" y2="${10 + i * 1.9}" stroke="${p.c}" stroke-width="2" ${ns}/>`;
    s += `<line x1="${p.sx - 40}" x2="${p.sx + 40}" y1="${10 + i * 1.9}" y2="${10 + i * 1.9}" stroke="${light(p.c, 0.3)}" stroke-width="4" ${ns}/>`;
  });
  s += `<line x1="${X2021}" x2="${EYE.x}" y1="30" y2="30" stroke="#a79f8c" stroke-width="1.5" ${ns}/>`;
  for (const p of posts) s += `<line x1="${p.x}" x2="${p.x}" y1="26" y2="34" stroke="${PAL.cream}" stroke-width="2.5" ${ns}/>`;
  rulerSvg.innerHTML = s;
  rulerLabels.innerHTML = labels;
})();
let rptr = null;
const rulerX = (e) => { const r = ruler.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
ruler.addEventListener("pointerdown", (e) => {
  rptr = { id: e.pointerId, x0: e.clientX, moved: false };
  ruler.setPointerCapture(e.pointerId);
  glideTo(rulerX(e) - viewW / 2, 700);
});
ruler.addEventListener("pointermove", (e) => {
  if (!rptr || rptr.id !== e.pointerId) return;
  if (Math.abs(e.clientX - rptr.x0) > 4) rptr.moved = true;
  if (rptr.moved) { tween = null; vel = 0; cam = camT = clampX(rulerX(e) - viewW / 2); applyCam(); }
});
ruler.addEventListener("pointerup", () => { rptr = null; });
ruler.addEventListener("pointercancel", () => { rptr = null; });

/* ---------- nav ---------- */
const nav = document.getElementById("nav");
nav.innerHTML = SECTIONS.map((s) => `<button type="button" data-sec="${s}">${s}</button>`).join("");
nav.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showSection(b.dataset.sec); });
document.querySelector(".name").addEventListener("click", (e) => { e.preventDefault(); closeTag(); glideTo(0); });

/* ---------- go ---------- */
addEventListener("resize", layout);
layout();
document.fonts?.ready.then(layout);
// debug/test hook (harmless): ?x=<viewBox x> starts the strip elsewhere
const qx = new URLSearchParams(location.search).get("x");
if (qx) { cam = camT = clampX(+qx); applyCam(); }
else if (isPhone()) { cam = camT = clampX(230 - viewW / 2); applyCam(); }
