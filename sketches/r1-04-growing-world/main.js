// r1-04 Growing world. The whole island is generated from CONTENT below.
// Same data -> same world: every shape comes from a PRNG seeded by a hash of the item's name;
// where it sits comes from its rank in date order (older at the north-west, newer toward the south-east coast).

// ---------------------------------------------------------------- content
// approx: true = Ben hasn't confirmed the date yet (placeholder for ordering only).
const CONTENT = [
  { kind: "post", name: "worldview interview with BEAST", date: "2021-10-30" },
  { kind: "post", name: "worldview interview with deepfates", date: "2021-12-15" },
  { kind: "post", name: "an open letter to jesus christ", date: "2022-01-30" },
  { kind: "post", name: "Philadelphia and Vibecamp", date: "2023-06-12" },
  { kind: "post", name: "advice to my past self", date: "2023-07-13" },
  { kind: "post", name: "books I read in 2023", date: "2024-01-17" },
  { kind: "project", name: "Flight award tracker", date: "2025-09-01", approx: true },
  { kind: "project", name: "Personal AI agent", date: "2026-01-15", approx: true },
  { kind: "project", name: "Monoco", date: "2026-02-03" },
  { kind: "project", name: "Lumiere", date: "2026-03-04" },
  { kind: "project", name: "Hard 17", date: "2026-03-10" },
  { kind: "project", name: "Memex", date: "2026-03-17" },
  { kind: "post", name: "Weekly round up #01: Personal updates from Oregon", date: "2026-05-27" },
  { kind: "post", name: "Weekly round up #02: Games and emulation", date: "2026-06-11" },
  { kind: "post", name: "Weekly round up #03: AI and tech", date: "2026-06-24" },
  { kind: "project", name: "Time Travel", date: "2026-07-01", approx: true },
  { kind: "project", name: "Mosswick", date: "2026-10-05" },
  { kind: "project", name: "Unciv controller support", date: "2026-12-04" },
];
const TODAY = "2026-12-07";

// ---------------------------------------------------------------- seeded randomness
function hash(str) { // FNV-1a 32-bit
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (n) => "0x" + n.toString(16).padStart(8, "0");

// ---------------------------------------------------------------- isometric projection
const TW = 40, TH = 20, LH = 7; // tile width, tile height, px per terrain tier
const P = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z];
const pts = (...ps) => ps.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
const poly = (fill, cls, ...ps) => `<polygon${cls ? ` class="${cls}"` : ""} fill="${fill}" points="${pts(...ps)}"/>`;

const C = {
  moss: ["#bcc095", "#a9b38a", "#97a274", "#869161", "#7a8355", "#6f7446"],
  kraftLight: "#dcc199", kraft: "#c9a878", kraftDark: "#a68456", kraftDeep: "#8d6e45",
  beach: "#e6d8b8", plaza: "#d8c9a2", parchment: "#efe6d2", parchmentDeep: "#e2d5b8",
  forest: "#2f3b26", olive: "#6f7446", sage: "#a3ae8a", oxblood: "#7a2e28", lamp: "#e8963c", ink: "#2a2a22",
};
function shade(hexCol, k) { // k in [-1,1] lightness nudge
  const n = parseInt(hexCol.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k))));
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((c) => c.toString(16).padStart(2, "0")).join("");
}

// ---------------------------------------------------------------- generator
function postType(name) {
  if (/interview/i.test(name)) return "interview";
  if (/round ?up/i.test(name)) return "roundup";
  return "essay";
}

// Everything about an item's shape depends only on its name (seed). Its place depends on its rank.
function prepare(item, rank) {
  const seed = hash(item.kind + ":" + item.name.trim().toLowerCase());
  const r = mulberry32(seed);
  const it = { ...item, seed, rank, id: "i" + rank };
  it.cx = 6 + rank * 2.7 + (r() - 0.5) * 1.2;
  it.cy = (item.kind === "post" ? 8 : 13.6) + (r() - 0.5) * 2.4;
  it.r0 = item.kind === "post" ? 3.4 + r() * 1.1 : 3.7 + r() * 0.9;
  it.wob = [0.08 + r() * 0.12, r() * 6.283, 0.04 + r() * 0.1, r() * 6.283];
  // trees: polar offsets, kept only where the land is this item's
  it.trees = Array.from({ length: 3 + Math.floor(r() * 6) }, () => ({ a: r() * 6.283, d: 0.35 + r() * 0.55, s: 0.8 + r() * 0.5, tone: r() }));
  if (item.kind === "post") {
    it.type = postType(item.name);
    it.Hp = it.type === "essay" ? 7 + Math.floor(r() * 3) : it.type === "interview" ? 5 + Math.floor(r() * 2) : 4 + Math.floor(r() * 2);
    it.rh = it.r0 * (0.72 + r() * 0.15);
    const ang = r() * 6.283;
    it.peaks = it.type === "interview"
      ? [[it.cx + Math.cos(ang) * 0.9, it.cy + Math.sin(ang) * 0.9], [it.cx - Math.cos(ang) * 0.9, it.cy - Math.sin(ang) * 0.9]]
      : [[it.cx + (r() - 0.5) * 0.6, it.cy + (r() - 0.5) * 0.6]];
    it.flag = r() > 0.5 ? C.oxblood : C.lamp;
  } else {
    it.nHouses = 3 + Math.floor(r() * 4);
    it.townR = 1.75 + it.nHouses * 0.12;
    it.houses = Array.from({ length: it.nHouses }, () => ({
      w: 0.48 + r() * 0.2, d: 0.44 + r() * 0.18, wh: 9 + r() * 7, rh: 6 + r() * 5,
      roof: [C.oxblood, C.kraftDark, C.olive, "#8a5a3c", C.forest][Math.floor(r() * 5)],
      ridgeX: r() > 0.5, ox: (r() - 0.5) * 0.2, oy: (r() - 0.5) * 0.2, pick: r(),
    }));
  }
  return it;
}

function radiusAt(it, ang) {
  const [a1, p1, a2, p2] = it.wob;
  return it.r0 * (1 + a1 * Math.sin(2 * ang + p1) + a2 * Math.sin(3 * ang + p2));
}
function field(it, x, y) {
  const dx = (x - it.cx) / 1.15, dy = y - it.cy;
  return 1 - Math.hypot(dx, dy) / radiusAt(it, Math.atan2(dy, dx));
}
function hillH(it, x, y) {
  let best = 0;
  for (const [px, py] of it.peaks) {
    const d = Math.hypot(x - px, y - py) / it.rh;
    if (d < 1) { const t = 1 - d; best = Math.max(best, it.Hp * t * t * (3 - 2 * t)); }
  }
  return Math.round(best);
}

// Build the heightfield + props for the active items.
function build(active) {
  const cells = new Map(); // "x,y" -> {x,y,h,owner,town}
  if (!active.length) return { cells, props: [] };
  const minX = Math.floor(Math.min(...active.map((i) => i.cx)) - 7);
  const maxX = Math.ceil(Math.max(...active.map((i) => i.cx)) + 7);
  for (let y = 0; y < 22; y++) for (let x = minX; x <= maxX; x++) {
    const sx = x + 0.5, sy = y + 0.5;
    let best = 0, owner = null;
    for (const it of active) { const f = field(it, sx, sy); if (f > best) { best = f; owner = it; } }
    if (!owner) continue;
    let h = best > 0.42 ? 2 : 1, town = null;
    for (const it of active) {
      if (it.kind === "post") { const hh = hillH(it, sx, sy); if (hh > h) { h = hh; owner = it; } }
    }
    for (const it of active) {
      if (it.kind === "project" && Math.hypot((sx - it.cx) / 1.1, sy - it.cy) < it.townR) { h = 2; town = it; owner = it; }
    }
    cells.set(x + "," + y, { x, y, h, owner, town });
  }
  const H = (x, y) => cells.get(x + "," + y)?.h || 0;
  const props = []; // {x,y,svg,id,k}
  for (const it of active) {
    // trees
    it.trees.forEach((t, k) => {
      const tx = it.cx + Math.cos(t.a) * t.d * it.r0 * 1.1, ty = it.cy + Math.sin(t.a) * t.d * it.r0;
      const c = cells.get(Math.floor(tx) + "," + Math.floor(ty));
      if (!c || c.owner !== it || c.town || c.h > 6) return;
      props.push({ x: c.x, y: c.y, id: it.id, k: 10 + k, svg: tree(tx, ty, c.h * LH, t) });
    });
    if (it.kind === "project") {
      // houses on the town cells nearest the center
      const townCells = [...cells.values()].filter((c) => c.town === it)
        .sort((a, b) => Math.hypot(a.x + .5 - it.cx, a.y + .5 - it.cy) - Math.hypot(b.x + .5 - it.cx, b.y + .5 - it.cy));
      it.houses.forEach((hs, k) => {
        const c = townCells[k]; if (!c) return;
        const big = k === 0;
        props.push({ x: c.x, y: c.y, id: it.id, k, svg: house(c.x + 0.5 + hs.ox, c.y + 0.5 + hs.oy, c.h * LH, hs, big ? it : null) });
      });
      it.anchor = P(it.cx, it.cy, 2 * LH + 34);
    } else {
      it.peaks.forEach(([px, py], k) => {
        const c = cells.get(Math.floor(px) + "," + Math.floor(py)); if (!c) return;
        const z = c.h * LH;
        const svg = it.type === "essay" ? obelisk(px, py, z, it) : it.type === "roundup" ? cairn(px, py, z, it) : pennant(px, py, z, it.flag, "");
        props.push({ x: c.x, y: c.y, id: it.id, k, svg });
        if (k === 0) it.anchor = P(px, py, z + (it.type === "essay" ? 46 : 30));
      });
    }
  }
  return { cells, props, H };
}

// ---------------------------------------------------------------- papercraft pieces
function box(x0, y0, x1, y1, z0, z1, top, left, right) {
  return poly(left, "", P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)) +
    poly(right, "", P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0)) +
    poly(top, "", P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1));
}
function groundShadow(x0, y0, x1, y1, z, len) {
  return poly("rgba(40,30,15,.22)", "", P(x0 + .1, y0, z), P(x1 + len, y0, z), P(x1 + len, y1, z), P(x0 + .1, y1, z));
}
function tree(x, y, z, t) {
  const rr = 0.2 * t.s, th = 20 * t.s;
  const base = P(x, y, z), apex = P(x, y, z + th);
  const rx = rr * TW / 1.414, ry = rr * TH / 1.414;
  const dark = t.tone > 0.55 ? C.forest : "#3f4c2e", light = t.tone > 0.55 ? C.olive : "#7d8a55";
  return `<ellipse cx="${(base[0] + 7).toFixed(1)}" cy="${(base[1] + 2).toFixed(1)}" rx="${(rx * 1.3).toFixed(1)}" ry="${(ry * 1.1).toFixed(1)}" fill="rgba(40,30,15,.22)"/>` +
    `<line x1="${base[0].toFixed(1)}" y1="${base[1].toFixed(1)}" x2="${base[0].toFixed(1)}" y2="${(base[1] - 4).toFixed(1)}" stroke="${C.kraftDeep}" stroke-width="2"/>` +
    poly(light, "", apex, [base[0] - rx, base[1] - 3], [base[0], base[1] - 3 + ry]) +
    poly(dark, "", apex, [base[0], base[1] - 3 + ry], [base[0] + rx, base[1] - 3]);
}
function house(cx, cy, z, hs, flagFor) {
  const w = hs.w * (flagFor ? 1.2 : 1), d = hs.d * (flagFor ? 1.15 : 1);
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - d / 2, y1 = cy + d / 2;
  const wh = hs.wh * (flagFor ? 1.25 : 1), top = z + wh + hs.rh, zw = z + wh;
  const wallL = C.parchment, wallR = C.parchmentDeep, gable = "#d6c7a6";
  let s = groundShadow(x0, y0, x1, y1, z, 0.45 + wh / 40);
  s += poly(wallL, "", P(x0, y1, zw), P(x1, y1, zw), P(x1, y1, z), P(x0, y1, z));
  s += poly(wallR, "", P(x1, y0, zw), P(x1, y1, zw), P(x1, y1, z), P(x1, y0, z));
  const roofA = shade(hs.roof, 0.18), roofB = hs.roof;
  if (hs.ridgeX) { // ridge runs along x; gable end on the right face
    s += poly(roofA, "", P(x0, y0, zw), P(x1, y0, zw), P(x1, cy, top), P(x0, cy, top));
    s += poly(gable, "", P(x1, y0, zw), P(x1, y1, zw), P(x1, cy, top));
    s += poly(roofB, "", P(x0, cy, top), P(x1, cy, top), P(x1, y1 + .04, zw - 1), P(x0, y1 + .04, zw - 1));
    // door + window on the left wall
    const dm = (x0 + x1) / 2;
    s += poly(C.kraftDeep, "", P(dm - .07, y1, z + 6), P(dm + .07, y1, z + 6), P(dm + .07, y1, z), P(dm - .07, y1, z));
  } else { // ridge runs along y; gable end on the left face
    s += poly(roofA, "", P(x0, y0, zw), P(cx, y0, top), P(cx, y1, top), P(x0, y1, zw));
    s += poly(gable, "", P(x0, y1, zw), P(x1, y1, zw), P(cx, y1, top));
    s += poly(roofB, "", P(cx, y0, top), P(x1 + .04, y0, zw - 1), P(x1 + .04, y1, zw - 1), P(cx, y1, top));
    const dm = (y0 + y1) / 2;
    s += poly(C.kraftDeep, "", P(x1, dm - .07, z + 6), P(x1, dm + .07, z + 6), P(x1, dm + .07, z), P(x1, dm - .07, z));
  }
  if (flagFor) s += pennant(hs.ridgeX ? cx : cx, hs.ridgeX ? cy : cy, top, C.lamp, flagFor.name[0]);
  return s;
}
function pennant(x, y, z, col, letter) {
  const b = P(x, y, z), t = [b[0], b[1] - 22];
  return `<line x1="${b[0].toFixed(1)}" y1="${b[1].toFixed(1)}" x2="${t[0].toFixed(1)}" y2="${t[1].toFixed(1)}" stroke="${C.ink}" stroke-width="1.2"/>` +
    `<g class="flutter"><polygon fill="${col}" points="${pts(t, [t[0] + 15, t[1] + 4], [t[0], t[1] + 8])}"/>` +
    (letter ? `<text x="${(t[0] + 2.5).toFixed(1)}" y="${(t[1] + 6.4).toFixed(1)}" font-size="6.5" font-weight="700" fill="${C.parchment}" font-family="Space Grotesk, sans-serif">${letter}</text>` : "") + `</g>`;
}
function obelisk(x, y, z, it) {
  const s = 0.16, h = 30 + it.Hp * 1.5;
  let o = groundShadow(x - s, y - s, x + s, y + s, z, 1.1);
  o += box(x - s, y - s, x + s, y + s, z, z + 4, C.kraftLight, C.kraft, C.kraftDark);
  o += box(x - s * .7, y - s * .7, x + s * .7, y + s * .7, z + 4, z + h, C.parchment, C.parchment, C.parchmentDeep);
  const tip = P(x, y, z + h + 9), a = s * .7;
  o += poly(C.oxblood, "", P(x - a, y + a, z + h), P(x + a, y + a, z + h), tip);
  o += poly(shade(C.oxblood, -0.25), "", P(x + a, y - a, z + h), P(x + a, y + a, z + h), tip);
  return o;
}
function cairn(x, y, z, it) {
  let o = groundShadow(x - .25, y - .25, x + .25, y + .25, z, .5), zz = z;
  [[.26, 5], [.19, 5], [.13, 4]].forEach(([s, h], i) => {
    const jx = (i % 2 ? .04 : -.03);
    o += box(x - s + jx, y - s, x + s + jx, y + s, zz, zz + h, C.parchmentDeep, C.kraftLight, C.kraft); zz += h;
  });
  const num = (it.name.match(/#(\d+)/) || [, ""])[1];
  return o + pennant(x, y, zz, it.flag, num ? num.replace(/^0/, "") : "");
}

// ---------------------------------------------------------------- render
const $ = (s) => document.querySelector(s);
const svg = $("#world"), cam = $("#cam"), landG = $("#land"), shadowG = $("#shadow"), wavesG = $("#waves"), boatG = $("#boat");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

let items = [];          // prepared, date-sorted
let step = 0;            // how many items are visible
let world = null;
let prevHeights = new Map();

function rebuildItems(list) {
  items = list.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map(prepare);
}

function render(fresh = new Set()) {
  const active = items.slice(0, step);
  world = build(active);
  const { cells, props } = world;
  const H = (x, y) => cells.get(x + "," + y)?.h || 0;
  const freshItems = active.filter((i) => fresh.has(i.id));
  const animate = !reduced.matches && fresh.size > 0;

  // sea shadow under the card land
  // (shadows of newly risen land fade in after the card stands up, instead of appearing first)
  let sh = "", shNew = "";
  for (const c of cells.values()) {
    const o = [7, 4];
    const q = [P(c.x, c.y, -4), P(c.x + 1, c.y, -4), P(c.x + 1, c.y + 1, -4), P(c.x, c.y + 1, -4)].map((p) => [p[0] + o[0], p[1] + o[1]]);
    const isNew = animate && !prevHeights.get(c.x + "," + c.y);
    if (isNew) shNew += `<polygon points="${pts(...q)}"/>`; else sh += `<polygon points="${pts(...q)}"/>`;
  }
  shadowG.innerHTML = sh + (shNew ? `<g class="shfade">${shNew}</g>` : "");
  shadowG.setAttribute("fill", "#2a2216");

  // painter's order: back to front, props after the column they stand on
  const propsAt = new Map();
  for (const p of props) { const k = p.x + "," + p.y; (propsAt.get(k) || propsAt.set(k, []).get(k)).push(p); }
  const order = [...cells.values()].sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.x - b.x);
  let out = "";
  for (const c of order) {
    const { x, y, h } = c, z = h * LH;
    const hl = H(x, y + 1), hr = H(x + 1, y), back = H(x - 1, y);
    const seaAdj = !H(x + 1, y) || !H(x - 1, y) || !H(x, y + 1) || !H(x, y - 1);
    const jitter = ((hash(x + ":" + y) % 100) / 100 - 0.5) * 0.06;
    let top = c.town ? C.plaza : h === 1 && seaAdj ? C.beach : h >= 8 ? C.parchment : h >= 7 ? C.kraftLight : C.moss[Math.min(h, 6) - 1];
    top = shade(top, jitter);
    let s = "";
    if (hl < h) { const zb = hl > 0 ? hl * LH : -5; s += poly(shade(C.kraft, jitter), "", P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, zb), P(x, y + 1, zb)); }
    if (hr < h) { const zb = hr > 0 ? hr * LH : -5; s += poly(shade(C.kraftDark, jitter), "", P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, zb), P(x + 1, y, zb)); }
    s += `<polygon class="t" fill="${top}" stroke="${top}" stroke-width=".6" points="${pts(P(x, y, z), P(x + 1, y, z), P(x + 1, y + 1, z), P(x, y + 1, z))}"/>`;
    if (back > h) { // a taller neighbour up-left casts a shadow across this top
      const w = Math.min(0.95, 0.28 * (back - h) + 0.15);
      s += poly("rgba(40,30,15,.16)", "", P(x, y, z), P(x, y + 1, z), P(x + w, y + 1, z), P(x + w, y, z));
    }
    if (h > 1 && hl < h && hl > 0) s += `<polyline fill="none" stroke="rgba(255,250,235,.35)" stroke-width=".8" points="${pts(P(x, y + 1, z), P(x + 1, y + 1, z))}"/>`;
    let cls = "c";
    let style = "";
    const prev = prevHeights.get(x + "," + y) || 0;
    if (animate && prev !== h) {
      const near = freshItems.reduce((m, it) => Math.min(m, Math.hypot(x + .5 - it.cx, y + .5 - it.cy)), 99);
      cls += " rise"; style = ` style="--d:${Math.round(Math.min(near, 9) * 45)}ms"`;
    }
    out += `<g class="${cls}" data-id="${c.owner.id}"${style}>${s}</g>`;
    const here = propsAt.get(x + "," + y);
    if (here) for (const p of here) {
      const pop = animate && fresh.has(p.id);
      out += `<g class="p${pop ? " pop" : ""}" data-id="${p.id}"${pop ? ` style="--d:${380 + p.k * 90}ms"` : ""}>${p.svg}</g>`;
    }
  }
  // year stakes in the sea along the front edge
  let lastYear = "";
  for (const it of active) {
    const yr = it.date.slice(0, 4);
    if (yr === lastYear) continue; lastYear = yr;
    const b = P(it.cx + 0.5, 20.4, 0);
    const pop = animate && fresh.has(it.id);
    out += `<g class="yr${pop ? " pop" : ""}" style="--d:200ms"><line x1="${b[0]}" y1="${b[1]}" x2="${b[0]}" y2="${b[1] - 16}" stroke="${C.kraftDeep}" stroke-width="1.5"/>` +
      `<rect x="${b[0] - 17}" y="${b[1] - 30}" width="34" height="15" rx="1.5" fill="${C.parchment}"/><rect x="${b[0] - 15}" y="${b[1] - 27}" width="34" height="15" rx="1.5" fill="rgba(40,30,15,.18)" style="mix-blend-mode:multiply"/>` +
      `<text x="${b[0]}" y="${b[1] - 19}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${C.forest}" font-family="Space Grotesk, sans-serif">${yr}</text></g>`;
  }
  landG.innerHTML = out;

  // a paper boat off the newest coast
  const last = active[active.length - 1];
  if (last) {
    const b = P(last.cx + 6, 17.5, 0);
    boatG.innerHTML = `<g transform="translate(${b[0].toFixed(1)} ${b[1].toFixed(1)})"><g class="boat">` +
      `<ellipse cx="6" cy="4" rx="16" ry="3" fill="rgba(40,30,15,.18)"/>` +
      `<polygon fill="${C.parchment}" points="-14,-2 14,-2 9,4 -9,4"/><polygon fill="${C.parchmentDeep}" points="-14,-2 -9,4 -4,-2"/>` +
      `<polygon fill="${C.parchment}" points="0,-20 0,-3 -10,-3"/><polygon fill="${C.parchmentDeep}" points="0,-20 9,-3 0,-3"/></g></g>`;
  } else boatG.innerHTML = "";

  prevHeights = new Map([...cells.values()].map((c) => [c.x + "," + c.y, c.h]));
  applyHighlight();
}

function drawWaves() { // deterministic paper-strip waves across the whole possible sea
  const r = mulberry32(7);
  let s = "";
  for (let i = 0; i < 260; i++) {
    const p = P(-12 + r() * 90, -10 + r() * 44, -2);
    const w = 10 + r() * 16;
    s += `<path d="M${(p[0]).toFixed(0)} ${p[1].toFixed(0)} q${w / 4} -3 ${w / 2} 0 t${w / 2} 0" fill="none" stroke="${r() > .5 ? "#cdd6c8" : "#a4b3a5"}" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  wavesG.innerHTML = s;
}

// ---------------------------------------------------------------- camera
const camState = { x: 0, y: 0, s: 1 };
let glideRaf = 0;
function applyCam() { cam.setAttribute("transform", `translate(${camState.x.toFixed(1)} ${camState.y.toFixed(1)}) scale(${camState.s.toFixed(4)})`); positionTag(); }
function centerOn(wx, wy, s = camState.s) {
  return { x: innerWidth / 2 - wx * s, y: viewCenterY() - wy * s, s };
}
function viewCenterY() { return innerWidth <= 700 ? innerHeight * 0.48 : innerHeight * 0.5; }
function glideTo(target, ms = 1300) {
  cancelAnimationFrame(glideRaf);
  if (reduced.matches) { Object.assign(camState, target); applyCam(); return; }
  const from = { ...camState }, t0 = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const tick = (now) => {
    const t = Math.min(1, (now - t0) / ms), e = ease(t);
    camState.x = from.x + (target.x - from.x) * e; camState.y = from.y + (target.y - from.y) * e; camState.s = from.s + (target.s - from.s) * e;
    applyCam();
    if (t < 1) glideRaf = requestAnimationFrame(tick);
  };
  glideRaf = requestAnimationFrame(tick);
}
function itemCenter(it) { return P(it.cx, it.cy, 14); }
function fitAll(instant) {
  const xs = [], ys = [];
  for (const it of items) { const [a, b] = itemCenter(it); xs.push(a); ys.push(b); }
  const w = Math.max(...xs) - Math.min(...xs) + 360, h = Math.max(...ys) - Math.min(...ys) + 260;
  const phone = innerWidth <= 700;
  let s = Math.min(innerWidth / w, (innerHeight - (phone ? 260 : 200)) / h);
  s = Math.max(phone ? 0.78 : 0.5, Math.min(1.25, s));
  let cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  if (phone) { const [a, b] = itemCenter(items[items.length - 1]); cx = a - 110; cy = b - 70; } // start at the newest coast
  const t = centerOn(cx, cy, s);
  if (instant) { Object.assign(camState, t); applyCam(); } else glideTo(t);
}
function ensureVisible(it) {
  const [wx, wy] = itemCenter(it);
  const sx = wx * camState.s + camState.x, sy = wy * camState.s + camState.y;
  const m = 90;
  if (sx < m || sx > innerWidth - m || sy < 150 || sy > innerHeight - 170) glideTo(centerOn(wx, wy));
}

// ---------------------------------------------------------------- pan / zoom / pick
const pointers = new Map();
let drag = null, pinch = null, moved = 0;
svg.addEventListener("pointerdown", (e) => {
  svg.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  cancelAnimationFrame(glideRaf);
  if (pointers.size === 1) { drag = { x: e.clientX, y: e.clientY, cx: camState.x, cy: camState.y }; moved = 0; }
  else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, ...camState };
    drag = null; moved = 99;
  }
});
svg.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId)) { if (e.pointerType === "mouse") hover(e); return; }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const s = clampS(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    camState.s = s;
    camState.x = mx - (pinch.mx - pinch.x) * (s / pinch.s);
    camState.y = my - (pinch.my - pinch.y) * (s / pinch.s);
    applyCam();
  } else if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    moved = Math.max(moved, Math.hypot(dx, dy));
    if (moved > 5) { svg.classList.add("dragging"); camState.x = drag.cx + dx; camState.y = drag.cy + dy; applyCam(); }
  }
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (pointers.size === 0) {
    svg.classList.remove("dragging");
    if (drag && moved <= 5 && e.type === "pointerup") tap(e);
    drag = null;
  }
}
svg.addEventListener("pointerup", endPointer);
svg.addEventListener("pointercancel", endPointer);
svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !pointers.size) setHover(null); });
svg.addEventListener("wheel", (e) => {
  e.preventDefault(); cancelAnimationFrame(glideRaf);
  const s = clampS(camState.s * Math.exp(-e.deltaY * 0.0015));
  camState.x = e.clientX - (e.clientX - camState.x) * (s / camState.s);
  camState.y = e.clientY - (e.clientY - camState.y) * (s / camState.s);
  camState.s = s; applyCam();
}, { passive: false });
const clampS = (s) => Math.max(0.3, Math.min(2.6, s));

function itemAt(x, y) {
  const el = document.elementFromPoint(x, y);
  const g = el && el.closest && el.closest("#land [data-id]");
  return g ? items.find((i) => i.id === g.dataset.id) : null;
}
let hovered = null, selected = null;
function hover(e) { setHover(itemAt(e.clientX, e.clientY)); }
function setHover(it) { if (it === hovered) return; hovered = it; applyHighlight(); }
function tap(e) {
  const it = itemAt(e.clientX, e.clientY);
  select(it);
}
function select(it) {
  selected = it; applyHighlight(); showCard(it);
}
function applyHighlight() {
  landG.querySelectorAll(".hl").forEach((g) => g.classList.remove("hl"));
  const ids = new Set([hovered?.id, selected?.id].filter(Boolean));
  for (const id of ids) landG.querySelectorAll(`[data-id="${id}"]`).forEach((g) => g.classList.add("hl"));
  positionTag();
}
const tag = $("#tag");
function positionTag() {
  const it = hovered || selected;
  if (!it || !it.anchor || items.indexOf(it) >= step) { tag.classList.remove("show"); return; }
  tag.textContent = it.name;
  tag.style.left = (it.anchor[0] * camState.s + camState.x) + "px";
  tag.style.top = (it.anchor[1] * camState.s + camState.y) + "px";
  tag.classList.add("show");
}

// ---------------------------------------------------------------- card
const card = $("#card");
const fmtDate = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
function showCard(it) {
  if (!it) { card.classList.add("hidden"); return; }
  const isPost = it.kind === "post";
  const kind = it.fake ? "Fake post · not saved" : isPost
    ? `Post · ${it.type === "essay" ? "peak with obelisk" : it.type === "interview" ? "twin peaks" : "hill with cairn"}`
    : `Project · town of ${it.nHouses} houses`;
  const date = it.approx ? `~${it.date.slice(0, 4)} <i>· date to confirm</i>` : fmtDate(it.date);
  card.innerHTML = `<button class="x" aria-label="Close">×</button>
    <div class="kind">${kind}</div><h2>${esc(it.name)}</h2><div class="date">${date}</div>
    <div class="copy-slot">${isPost ? "One line: what this post is about" : `One line: what ${esc(it.name)} is`}</div>
    <a href="#" class="open">${isPost ? "Read the post →" : "Visit the town →"}</a>
    <div class="seed">seed ${hex(it.seed)} · grown from its name</div>`;
  card.classList.remove("hidden");
  card.querySelector(".x").onclick = () => select(null);
  card.querySelector(".open").onclick = (e) => { e.preventDefault(); toast(`Placeholder: the ${isPost ? "post" : "project"} page for “${it.name}”`); };
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let toastT = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200); }

// ---------------------------------------------------------------- time control
const slider = $("#slider"), ticks = $("#ticks"), readout = $("#readout");
function drawTicks() {
  slider.max = items.length;
  let s = "", lastYear = "", lastPct = -99;
  items.forEach((it, i) => {
    const pct = ((i + 1) / items.length) * 100;
    s += `<i class="${it.fake ? "fake" : it.kind}" style="left:${pct}%"></i>`;
    const yr = it.date.slice(0, 4);
    if (yr !== lastYear && pct - lastPct > 7) { s += `<em style="left:${pct}%">’${yr.slice(2)}</em>`; lastPct = pct; }
    lastYear = yr;
  });
  ticks.innerHTML = s;
}
function updateReadout() {
  slider.value = step;
  ticks.querySelectorAll("i").forEach((t, i) => t.classList.toggle("on", i < step));
  const it = items[step - 1];
  readout.innerHTML = it
    ? `<b>${it.date.slice(0, 4)}</b><span>${step} of ${items.length} · ${esc(it.name)}</span>`
    : `<b>—</b><span>Before anything was made: open sea</span>`;
  if (step === items.length) readout.innerHTML += `<span style="margin-left:auto;color:var(--olive)">today</span>`;
}
function setStep(n, { glide = true } = {}) {
  n = Math.max(0, Math.min(items.length, n));
  if (n === step) return;
  const fresh = new Set(items.slice(step, n).map((i) => i.id));
  step = n;
  if (selected && items.indexOf(selected) >= step) select(null);
  render(fresh);
  updateReadout();
  const last = items[step - 1];
  if (glide && last && fresh.size) ensureVisible(last);
}
slider.addEventListener("input", () => { stopPlay(); setStep(+slider.value); });
$("#prev").onclick = () => { stopPlay(); setStep(step - 1); };
$("#next").onclick = () => { stopPlay(); setStep(step + 1); };
addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" && e.target.type !== "range") return;
  if (e.key === "ArrowLeft") { stopPlay(); setStep(step - 1); e.preventDefault(); }
  if (e.key === "ArrowRight") { stopPlay(); setStep(step + 1); e.preventDefault(); }
});
let playT = 0;
const playBtn = $("#play");
function stopPlay() { clearTimeout(playT); playT = 0; playBtn.textContent = "▶"; playBtn.classList.remove("on"); }
playBtn.onclick = () => {
  if (playT) return stopPlay();
  playBtn.textContent = "❚❚"; playBtn.classList.add("on");
  if (step >= items.length) { step = 0; render(); updateReadout(); glideTo(centerOn(...itemCenter(items[0]), camState.s)); }
  const tick = () => {
    if (step >= items.length) return stopPlay();
    setStep(step + 1);
    playT = setTimeout(tick, reduced.matches ? 700 : 1150);
  };
  playT = setTimeout(tick, 500);
};

// ---------------------------------------------------------------- fake posts
const grow = $("#grow"), addBtn = $("#addBtn"), titleIn = $("#title"), seedOut = $("#seedOut");
let fakes = [];
addBtn.onclick = () => {
  const open = grow.classList.toggle("open");
  addBtn.setAttribute("aria-expanded", open);
  if (open) titleIn.focus();
};
titleIn.addEventListener("input", () => {
  const t = titleIn.value.trim();
  seedOut.textContent = t ? "seed " + hex(hash("post:" + t.toLowerCase())) : "seed —";
});
grow.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = titleIn.value.trim();
  if (!name) { titleIn.focus(); return; }
  stopPlay();
  const dupe = items.find((i) => i.kind === "post" && i.name.toLowerCase() === name.toLowerCase());
  if (dupe) { setStep(items.length, { glide: false }); glideTo(centerOn(...itemCenter(dupe))); select(dupe); toast("That hill already exists: same title, same seed"); return; }
  fakes.push({ kind: "post", name, date: TODAY, fake: true });
  const oldLen = items.length;
  rebuildItems([...CONTENT, ...fakes]);
  drawTicks();
  step = oldLen; // everything before is already standing; only the new hill grows
  prevHeights = new Map([...build(items.slice(0, step)).cells.values()].map((c) => [c.x + "," + c.y, c.h]));
  setStep(items.length, { glide: false });
  const it = items[items.length - 1];
  glideTo(centerOn(...itemCenter(it)));
  setTimeout(() => select(it), reduced.matches ? 0 : 900);
  titleIn.value = ""; seedOut.textContent = "seed —";
});

// ---------------------------------------------------------------- nav
document.querySelectorAll("nav a").forEach((a) => a.addEventListener("click", (e) => {
  e.preventDefault();
  const go = a.dataset.go;
  if (go === "project" || go === "post") {
    if (step < items.length) setStep(items.length, { glide: false });
    const set = items.filter((i) => i.kind === go);
    const xs = set.map((i) => itemCenter(i)[0]), ys = set.map((i) => itemCenter(i)[1]);
    glideTo(centerOn((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, Math.max(camState.s, innerWidth <= 700 ? 0.7 : 0.9)));
    toast(go === "project" ? "Projects: the towns along the coast" : "Writing: the hills inland");
  } else toast(`Placeholder: ${go} page`);
}));

// ---------------------------------------------------------------- boot
rebuildItems(CONTENT);
drawTicks();
drawWaves();
step = items.length;
render();
updateReadout();
fitAll(true);
new ResizeObserver(() => document.documentElement.style.setProperty("--bar-h", $("#timebar").offsetHeight + "px")).observe($("#timebar"));
addEventListener("resize", () => { drawTicks(); updateReadout(); positionTag(); });
