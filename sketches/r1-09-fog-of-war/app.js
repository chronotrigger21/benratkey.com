// r1-09 Fog-of-war archipelago: the chart inks itself in as you visit places.
const NS = "http://www.w3.org/2000/svg";
const SHEET = { w: 2400, h: 1600 };
const STORE = "r1-09-charted";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- seeded helpers ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Math.round(n * 10) / 10;

function blobPoints({ cx, cy, rx, ry, seed, bay }, jitter = 0, jseed = 1, scale = 1) {
  const R = rng(seed);
  const harm = [];
  for (let k = 2; k <= 7; k++) harm.push([k, (R() * 0.16) / (k * 0.55), R() * Math.PI * 2]);
  const J = rng(jseed);
  const n = 84, pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    let r = 1;
    for (const [k, a, p] of harm) r += a * Math.sin(k * t + p);
    r += Math.sin(t * 13 + seed) * 0.018 + Math.sin(t * 23 + seed * 2) * 0.01;
    if (bay) {
      let d = Math.atan2(Math.sin(t - bay.a), Math.cos(t - bay.a));
      r -= bay.depth * Math.exp(-(d * d) / bay.w);
    }
    r *= scale;
    let x = cx + Math.cos(t) * rx * r, y = cy + Math.sin(t) * ry * r;
    if (jitter) { x += (J() - 0.5) * jitter; y += (J() - 0.5) * jitter; }
    pts.push([x, y]);
  }
  return pts;
}
function smoothClosed(pts) {
  const n = pts.length;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + "Z";
}

// ---------- glyphs (stroke paths, origin at bottom centre) ----------
const G = {
  house: "M-10 0V-12L0-20L10-12V0ZM-3 0V-6H3V0",
  harbor: "M-34 0V-12L-25-19L-16-12V0ZM-16-4H-4V-16L4-23L12-16V-4M12-8H24V-18L30-23L36-18V-8M-40 0H40M2 0V14M14 0V14M26 0V14M-2 14H30M-26-8H-22",
  lighthouse: "M-6 0L-4-30H4L6 0ZM-5-30H5L3-36H-3ZM-4-12H4M-5-21H5M-9-33L-17-36M9-33L17-36M-9-30L-16-27M9-30L16-27",
  mushroom: "M-15-14C-15-32 15-32 15-14ZM-5-14C-6-7-5-3-7 0H7C5-3 6-7 5-14M-7-22A2 2 0 1 0-6.9-22M5-25A2.5 2.5 0 1 0 5.1-25M-1-19A1.5 1.5 0 1 0-0.9-19",
  archive: "M-17 0H17M-15-3H15M-12-3V-18M-6-3V-18M0-3V-18M6-3V-18M12-3V-18M-16-18H16L0-29Z",
  tent: "M-15 0L0-22L15 0ZM0-22V-34L9-31L0-28M-4 0L0-9L4 0",
  clocktower: "M-6 0V-28H6V0ZM-9-28L0-40L9-28M-4-19A4 4 0 1 0 4-19A4 4 0 1 0-4-19M0-19V-22M0-19H2.5M-3 0V-5H3V0",
  windsock: "M-18 0H18M-10 0V-32M-10-31L8-28V-21L-10-24M-1-29.5V-22.5M-22 6H22M-14 6V2",
  dome: "M-13 0V-10H13V0ZM-13-10C-13-27 13-27 13-10M2-21L12-31M9-34L15-28M-4 0V-5H4V0",
  stones: "M-13 0V-18M-7 0V-18M-15-18H-5V-22H-15ZM4 0V-14M10 0V-14M2-14H12V-17H2ZM-18 0H16",
  castle: "M-15 0V-20H-11V-16H-6V-20H-2V-16H2V-20H6V-16H11V-20H15V0ZM-3 0V-7A3 3 0 0 1 3-7V0M0-20V-31L8-28L0-25",
  telegraph: "M-34 0V-26M-40-22H-28M0 2V-26M-6-22H6M34 0V-26M28-22H40M-38-22Q-18-13-4-22M4-22Q20-13 30-22",
  inn: "M-10 0V-12L0-20L10-12V0ZM-3 0V-6H3V0M10-13H19M17-13V-10M13-10H21V-4H13Z",
  cottage: "M-12 0V-12L0-21L12-12V0ZM-3 0V-7H3V0M5-17V-23H8V-15M7-26C3-29 10-32 6-36C3-39 9-42 7-46",
  semaphore: "M0 0V-36M-8 0H8M0-32L-13-42M0-32L13-24M-13-42L-17-38L-14-35ZM13-24L17-20L13-18Z",
  friends: "M-26 0V-10L-18-17L-10-10V0ZM10 0V-10L18-17L26-10V0ZM-10-6Q0-16 10-6M-6-9V-4M0-11V-4M6-9V-4",
  press: "M-15 0V-16H15V0ZM-15-16L-9-24H9L15-16M-6 0V-10H6V0M-11-7H-8M8-7H11M-3-24V-30H3V-24",
  ship: "M-18 0Q0 9 18 0ZM0 0V-28M0-26L13-6H0M0-24L-11-6H0M0-28L6-26L0-24",
};
const TREE = "M0 0V-6M-4-9A4 4 0 1 0 4-9A4 4 0 1 0-4-9";
const HILL = "M-14 0Q-7-11 0-13Q7-11 14 0M-5-1L-3-8M0-1L1-9M5-1L5-7";

// ---------- the places ----------
const ISLANDS = [
  { id: "harbor", name: "Home Harbor", label: "HOME HARBOR", glyph: "harbor", blobs: [{ cx: 1180, cy: 860, rx: 135, ry: 100, seed: 11, bay: { a: Math.PI * 0.5, depth: 0.32, w: 0.16 } }] },
  { id: "projects", name: "Projects", label: "PROJECTS ISLE", glyph: null, blobs: [{ cx: 1730, cy: 560, rx: 410, ry: 305, seed: 23 }] },
  { id: "writing", name: "Writing", label: "WRITING", sub: "What Hath God Wrought", glyph: "telegraph", blobs: [{ cx: 560, cy: 520, rx: 230, ry: 170, seed: 37 }] },
  { id: "about", name: "About", label: "ABOUT ISLAND", glyph: "cottage", blobs: [{ cx: 1060, cy: 370, rx: 150, ry: 115, seed: 41 }] },
  { id: "guestbook", name: "Guestbook", label: "GUESTBOOK CAY", glyph: "inn", blobs: [{ cx: 640, cy: 1180, rx: 170, ry: 120, seed: 53 }] },
  { id: "friends", name: "Friends", label: "FRIENDS ISLETS", glyph: "friends", blobs: [{ cx: 245, cy: 870, rx: 95, ry: 72, seed: 61 }, { cx: 385, cy: 975, rx: 66, ry: 50, seed: 67 }], gx: 315, gy: 935 },
  { id: "contact", name: "Contact", label: "CONTACT POINT", glyph: "semaphore", blobs: [{ cx: 1800, cy: 1190, rx: 150, ry: 110, seed: 71 }] },
  { id: "colophon", name: "Colophon", label: "COLOPHON ROCK", glyph: "press", blobs: [{ cx: 1210, cy: 1340, rx: 110, ry: 78, seed: 83 }] },
];
const PROJECTS = [
  { id: "memex", name: "Memex", x: 1500, y: 440, glyph: "archive" },
  { id: "hard17", name: "Hard 17", x: 1730, y: 360, glyph: "tent" },
  { id: "mosswick", name: "Mosswick", x: 1950, y: 450, glyph: "mushroom" },
  { id: "monoco", name: "Monoco", x: 1450, y: 610, glyph: "clocktower" },
  { id: "flight", name: "Flight award tracker", x: 1715, y: 565, glyph: "windsock" },
  { id: "lumiere", name: "Lumiere", x: 2010, y: 610, glyph: "lighthouse" },
  { id: "time-travel", name: "Time Travel", x: 1580, y: 750, glyph: "stones" },
  { id: "agent", name: "Personal AI agent", x: 1900, y: 715, glyph: "dome" },
  { id: "unciv", name: "Unciv controller support", x: 1765, y: 790, glyph: "castle" },
];
const NEIGHBORS = {
  projects: ["about", "contact"], writing: ["about", "guestbook", "friends"], about: ["writing", "projects"],
  guestbook: ["writing", "friends", "colophon"], friends: ["writing", "guestbook"], contact: ["projects", "colophon"],
  colophon: ["guestbook", "contact"],
};
const COUNTED = [...ISLANDS.filter((i) => i.id !== "harbor").map((i) => i.id), ...PROJECTS.map((p) => p.id)];
const BY_ID = Object.fromEntries([...ISLANDS.map((i) => [i.id, { ...i, kind: "island" }]), ...PROJECTS.map((p) => [p.id, { ...p, kind: "project" }])]);
for (const i of ISLANDS) BY_ID[i.id].c = i.gx ? [i.gx, i.gy] : [i.blobs[0].cx, i.blobs[0].cy];
for (const p of PROJECTS) BY_ID[p.id].c = [p.x, p.y - 15];

const POSTS = [
  ["Weekly round up #03: AI and tech", "Jun 24, 2026"],
  ["Weekly round up #02: Games and emulation", "Jun 11, 2026"],
  ["Weekly round up #01: Personal updates from Oregon", "May 27, 2026"],
  ["books I read in 2023", "Jan 17, 2024"],
  ["advice to my past self", "Jul 13, 2023"],
  ["Philadelphia and Vibecamp", "Jun 12, 2023"],
  ["an open letter to jesus christ", "Jan 30, 2022"],
  ["worldview interview with deepfates", "Dec 15, 2021"],
  ["worldview interview with BEAST", "Oct 30, 2021"],
];

// ---------- state ----------
let charted = new Set();
try { charted = new Set(JSON.parse(localStorage.getItem(STORE) || "[]").filter((id) => COUNTED.includes(id))); } catch {}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify([...charted])); } catch {} };

function statusOf(id) {
  if (id === "harbor" || charted.has(id)) return "inked";
  const p = BY_ID[id];
  if (p.kind === "project") return charted.has("projects") ? "pencil" : "ghost";
  return (NEIGHBORS[id] || []).some((n) => charted.has(n)) ? "pencil" : "ghost";
}

// ---------- build the chart ----------
const svg = document.getElementById("chart");
const world = document.getElementById("world");
const defs = svg.querySelector("defs");
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

function parchmentImage() {
  const res = 0.7, pad = 90;
  const W = (SHEET.w + pad * 2) * res, H = (SHEET.h + pad * 2) * res;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.scale(res, res); x.translate(pad, pad);
  // deckled edge
  const R = rng(7), edge = [];
  const walk = (x0, y0, x1, y1, nx, ny) => {
    const len = Math.hypot(x1 - x0, y1 - y0), steps = Math.round(len / 9);
    for (let i = 0; i < steps; i++) {
      const t = i / steps, j = (R() - 0.5) * 7 + (R() < 0.05 ? -R() * 12 : 0) + Math.sin(t * 40) * 1.5;
      edge.push([x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j]);
    }
  };
  walk(0, 0, SHEET.w, 0, 0, 1); walk(SHEET.w, 0, SHEET.w, SHEET.h, 1, 0);
  walk(SHEET.w, SHEET.h, 0, SHEET.h, 0, 1); walk(0, SHEET.h, 0, 0, 1, 0);
  const path = new Path2D();
  edge.forEach(([a, b], i) => (i ? path.lineTo(a, b) : path.moveTo(a, b)));
  path.closePath();
  x.save();
  x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 50 * res; x.shadowOffsetY = 16 * res;
  x.fillStyle = "#f1e7cf"; x.fill(path);
  x.restore();
  x.save(); x.clip(path);
  // mottling
  for (let i = 0; i < 60; i++) {
    const gx = R() * SHEET.w, gy = R() * SHEET.h, gr = 60 + R() * 260;
    const g = x.createRadialGradient(gx, gy, 0, gx, gy, gr);
    const warm = R() < 0.5;
    g.addColorStop(0, warm ? "rgba(190,150,90,.07)" : "rgba(255,250,235,.10)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
  }
  // laid lines and chain lines
  x.strokeStyle = "rgba(120,95,55,.05)"; x.lineWidth = 1;
  for (let yy = 0; yy < SHEET.h; yy += 6) { x.beginPath(); x.moveTo(0, yy); x.lineTo(SHEET.w, yy); x.stroke(); }
  x.strokeStyle = "rgba(120,95,55,.06)"; x.lineWidth = 2;
  for (let xx = 40; xx < SHEET.w; xx += 96) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, SHEET.h); x.stroke(); }
  // folds
  const fold = (x0, y0, x1, y1, dx, dy) => {
    x.strokeStyle = "rgba(110,80,40,.10)"; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    x.strokeStyle = "rgba(255,252,240,.35)"; x.lineWidth = 2; x.beginPath(); x.moveTo(x0 + dx, y0 + dy); x.lineTo(x1 + dx, y1 + dy); x.stroke();
  };
  fold(SHEET.w / 2, 0, SHEET.w / 2, SHEET.h, 3, 0); fold(0, SHEET.h / 2, SHEET.w, SHEET.h / 2, 0, 3);
  // foxing
  for (let i = 0; i < 90; i++) {
    x.fillStyle = `rgba(150,100,50,${0.04 + R() * 0.08})`;
    x.beginPath(); x.arc(R() * SHEET.w, R() * SHEET.h, 1 + R() * 4, 0, 7); x.fill();
  }
  // edge burn
  for (let i = 10; i > 0; i--) { x.strokeStyle = "rgba(140,95,40,.022)"; x.lineWidth = i * 16; x.stroke(path); }
  x.strokeStyle = "rgba(120,80,35,.25)"; x.lineWidth = 2; x.stroke(path);
  x.restore();
  return { href: c.toDataURL("image/webp", 0.85), x: -pad, y: -pad, w: SHEET.w + pad * 2, h: SHEET.h + pad * 2 };
}

function compass(g, cx, cy, r) {
  const rose = el("g", { transform: `translate(${cx} ${cy})`, opacity: 0.88 }, g);
  el("circle", { r, fill: "none", stroke: "#2e2418", "stroke-width": 1.6 }, rose);
  el("circle", { r: r - 10, fill: "none", stroke: "#2e2418", "stroke-width": 0.8 }, rose);
  el("circle", { r: r * 0.3, fill: "none", stroke: "#7a2e28", "stroke-width": 0.8 }, rose);
  let ticks = "";
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2, l = i % 8 === 0 ? 10 : i % 2 === 0 ? 6 : 3;
    ticks += `M${f(Math.cos(a) * (r - 10))} ${f(Math.sin(a) * (r - 10))}L${f(Math.cos(a) * (r - 10 + l))} ${f(Math.sin(a) * (r - 10 + l))}`;
  }
  el("path", { d: ticks, stroke: "#2e2418", "stroke-width": 1 }, rose);
  const point = (a, len, w, colour) => {
    const ca = Math.cos(a), sa = Math.sin(a), cl = Math.cos(a + Math.PI / 2), sl = Math.sin(a + Math.PI / 2);
    const tip = [ca * len, sa * len], l = [cl * w, sl * w], rr = [-cl * w, -sl * w];
    el("path", { d: `M0 0L${f(tip[0])} ${f(tip[1])}L${f(l[0])} ${f(l[1])}Z`, fill: colour, stroke: "#2e2418", "stroke-width": 1 }, rose);
    el("path", { d: `M0 0L${f(tip[0])} ${f(tip[1])}L${f(rr[0])} ${f(rr[1])}Z`, fill: "#f1e7cf", stroke: "#2e2418", "stroke-width": 1 }, rose);
  };
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + Math.PI / 8 + (i * Math.PI) / 4;
    point(a, r * 0.55, r * 0.07, "#2e2418");
  }
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + Math.PI / 4 + (i * Math.PI) / 2;
    point(a, r * 0.72, r * 0.1, "#2e2418");
  }
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 2;
    point(a, r - 12, r * 0.13, i === 0 ? "#7a2e28" : "#2e2418");
  }
  el("circle", { r: 4, fill: "#7a2e28" }, rose);
  const t = el("text", { y: -r - 14, "text-anchor": "middle", "font-size": 30, "font-weight": 600, fill: "#7a2e28" }, rose);
  t.textContent = "N";
}

function rhumbs(g, cx, cy, n, len) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    d += `M${cx} ${cy}L${f(cx + Math.cos(a) * len)} ${f(cy + Math.sin(a) * len)}`;
  }
  el("path", { d, stroke: "#7a2e28", "stroke-width": 1, opacity: 0.13, fill: "none" }, g);
}

function scaleOut(pts, b, k) { return pts.map(([x, y]) => [b.cx + (x - b.cx) * k, b.cy + (y - b.cy) * k]); }

const nodes = {}; // id -> { g, inks: [paths], route }
let blotSeed = 100;

function buildIsland(layer, routeLayer, isl) {
  const g = el("g", { class: "island", id: `isl-${isl.id}`, "data-place": isl.id }, layer);
  const coastD = isl.blobs.map((b) => smoothClosed(blobPoints(b))).join("");
  const innerD = isl.blobs.map((b) => smoothClosed(blobPoints(b, 0, 1, 0.8))).join("");
  const b0 = isl.blobs[0];
  // tap target: a generous ellipse around each blob
  for (const b of isl.blobs) el("ellipse", { class: "hit", cx: b.cx, cy: b.cy, rx: b.rx * 1.25, ry: b.ry * 1.35 }, g);
  // ghost: dotted pencil outline
  const ghost = el("g", { class: "ghost" }, g);
  el("path", { class: "ghost-line", d: coastD }, ghost);
  // pencil: two loose sketchy passes
  const pencil = el("g", { class: "pencil" }, g);
  for (let p = 0; p < 2; p++) {
    el("path", { class: "pencil-line", d: isl.blobs.map((b) => smoothClosed(blobPoints(b, 4, b.seed * 3 + p, 1 + (p ? 0.012 : -0.008)))).join("") }, pencil);
  }
  // inked
  const inked = el("g", { class: "inked" }, g);
  const after = el("g", { class: "after" }, inked);
  el("path", { d: coastD, fill: "#c9a878", opacity: 0.16 }, after);
  const mask = el("mask", { id: `hm-${isl.id}`, maskUnits: "userSpaceOnUse", x: -100, y: -100, width: SHEET.w + 200, height: SHEET.h + 200 }, defs);
  el("path", { d: coastD, fill: "#fff" }, mask);
  el("path", { d: innerD, fill: "#000" }, mask);
  el("path", { d: coastD, fill: "url(#hatch)", opacity: 0.42, mask: `url(#hm-${isl.id})` }, after);
  for (const b of isl.blobs) {
    const pts = blobPoints(b);
    [[1.07, 0.5], [1.14, 0.3], [1.22, 0.16]].forEach(([k, o]) =>
      el("path", { d: smoothClosed(scaleOut(pts, b, k)), fill: "none", stroke: "#2e2418", "stroke-width": 1.1, opacity: o }, after));
  }
  // hills and trees
  const R = rng(b0.seed * 7);
  const gx = isl.gx ?? b0.cx, gy = isl.gy ?? b0.cy;
  for (const b of isl.blobs) {
    const count = Math.round((b.rx * b.ry) / (isl.id === "projects" ? 5200 : 2200));
    const placed = [];
    for (let i = 0; i < count * 2 && placed.length < count; i++) {
      const a = R() * Math.PI * 2, rr = 0.25 + R() * 0.45;
      const x = b.cx + Math.cos(a) * b.rx * rr, y = b.cy + Math.sin(a) * b.ry * rr + 10;
      if (Math.hypot(x - gx, y - gy) < 55) continue;
      if (isl.id === "projects" && PROJECTS.some((p) => Math.hypot(p.x - x, p.y - y + 20) < 95)) continue;
      if (placed.some(([px, py]) => Math.hypot(px - x, py - y) < 34)) continue;
      placed.push([x, y]);
      const tree = R() < 0.55;
      el("path", { d: tree ? TREE : HILL, transform: `translate(${f(x)} ${f(y)}) scale(${tree ? 1.3 : 1.5})`, fill: "none", stroke: "#2e2418", "stroke-width": 1.2, opacity: 0.75 }, after);
    }
  }
  const coast = el("path", { class: "ink coast-ink", d: coastD, pathLength: 1 }, inked);
  const inks = [coast];
  if (isl.glyph) {
    const glyph = el("path", { class: "ink glyph-ink", d: G[isl.glyph], pathLength: 1, transform: `translate(${gx} ${gy + 20}) scale(1.6)` }, inked);
    if (isl.id === "harbor") glyph.setAttribute("transform", `translate(${b0.cx} ${b0.cy + 10}) scale(1.5)`);
    inks.push(glyph);
  }
  // ink blot near where the pen started
  const BR = rng(blotSeed++);
  const bx = b0.cx + b0.rx * (0.95 + BR() * 0.1), by = b0.cy + (BR() - 0.5) * 30;
  const blot = el("g", { class: "blot" }, g);
  el("path", { d: smoothClosed(blobPoints({ cx: bx + 14, cy: by - 8, rx: 6, ry: 5, seed: blotSeed })), fill: "#2e2418" }, blot);
  el("circle", { cx: bx + 26, cy: by - 1, r: 1.8, fill: "#2e2418" }, blot);
  el("circle", { cx: bx + 21, cy: by + 6, r: 1.1, fill: "#2e2418" }, blot);
  // labels
  const ly = Math.min(...isl.blobs.map((b) => b.cy - b.ry)) - 38;
  const lx = isl.blobs.length > 1 ? 300 : b0.cx;
  const lab = el("g", { class: "label" }, g);
  const big = isl.id === "projects" ? 40 : 30;
  const t1 = el("text", { class: "lbl-ink", x: lx, y: ly, "text-anchor": "middle", "font-size": big, "font-weight": 600, "letter-spacing": big * 0.22 }, lab);
  t1.textContent = isl.label;
  if (isl.sub) {
    const ts = el("text", { class: "lbl-ink-sub", x: lx, y: ly + 30, "text-anchor": "middle", "font-size": 19, "font-weight": 400, "letter-spacing": 2, fill: "#7a2e28" }, lab);
    ts.textContent = isl.sub;
    ts.style.fill = "#7a2e28";
  }
  if (isl.id !== "harbor") {
    const t2 = el("text", { class: "lbl-ghost", x: lx, y: ly, "text-anchor": "middle", "font-size": big * 0.85, "font-weight": 400, "letter-spacing": big * 0.12 }, lab);
    t2.textContent = isl.name;
    const t3 = el("text", { class: "lbl-sub", x: lx, y: ly + 24, "text-anchor": "middle", "font-size": 14 }, lab);
    t3.textContent = "UNCHARTED";
  } else {
    const t3 = el("text", { class: "lbl-ink-sub", x: lx, y: ly + 26, "text-anchor": "middle", "font-size": 15, "letter-spacing": 4 }, lab);
    t3.textContent = "YOU ARE HERE";
    t3.style.fill = "#7a2e28";
  }
  // route from the harbor, revealed through a mask
  let route = null;
  if (isl.id !== "harbor") {
    const h = [1180, 860], to = BY_ID[isl.id].c;
    const dx = to[0] - h[0], dy = to[1] - h[1], dist = Math.hypot(dx, dy);
    const ux = dx / dist, uy = dy / dist;
    const s = [h[0] + ux * 150, h[1] + uy * 115];
    const e = [to[0] - ux * (b0.rx * 0.95 + 20), to[1] - uy * (b0.ry * 0.95 + 20)];
    const mx = (s[0] + e[0]) / 2 - uy * dist * 0.12, my = (s[1] + e[1]) / 2 + ux * dist * 0.12;
    const d = `M${f(s[0])} ${f(s[1])}Q${f(mx)} ${f(my)} ${f(e[0])} ${f(e[1])}`;
    const m = el("mask", { id: `rm-${isl.id}`, maskUnits: "userSpaceOnUse", x: -100, y: -100, width: SHEET.w + 200, height: SHEET.h + 200 }, defs);
    const mp = el("path", { class: "route-mask", d, pathLength: 1 }, m);
    el("path", { class: "route", d, mask: `url(#rm-${isl.id})` }, routeLayer);
    route = mp;
  }
  nodes[isl.id] = { g, inks, route, kind: "island" };
}

function buildPlace(layer, p) {
  const g = el("g", { class: "place", id: `pl-${p.id}`, "data-place": p.id, transform: `translate(${p.x} ${p.y})` }, layer);
  el("circle", { class: "hit", r: 48, cy: -14 }, g);
  const ghost = el("g", { class: "ghost" }, g);
  el("circle", { class: "ghost-line", r: 14, cy: -12, "stroke-dasharray": "1.5 6" }, ghost);
  const pencil = el("g", { class: "pencil" }, g);
  el("path", { class: "pencil-line", d: G[p.glyph], transform: "scale(1.3)" }, pencil);
  const inked = el("g", { class: "inked" }, g);
  const ink = el("path", { class: "ink glyph-ink", d: G[p.glyph], pathLength: 1, transform: "scale(1.3)" }, inked);
  const t1 = el("text", { class: "lbl-ink", y: 30, "text-anchor": "middle", "font-size": 19, "font-weight": 600, "letter-spacing": 1.5 }, g);
  t1.textContent = p.name;
  const t2 = el("text", { class: "lbl-ghost", y: 30, "text-anchor": "middle", "font-size": 17 }, g);
  t2.textContent = p.name;
  nodes[p.id] = { g, inks: [ink], kind: "project" };
}

function buildChart() {
  const img = parchmentImage();
  el("image", { href: img.href, x: img.x, y: img.y, width: img.w, height: img.h, preserveAspectRatio: "none" }, world);
  const deco = el("g", { "clip-path": "url(#sheet-clip)" }, world);
  rhumbs(deco, 250, 260, 32, 3000);
  rhumbs(deco, 2180, 330, 16, 3000);
  // a frame rule around the sheet
  el("rect", { x: 34, y: 34, width: SHEET.w - 68, height: SHEET.h - 68, fill: "none", stroke: "#2e2418", "stroke-width": 1.6, opacity: 0.55 }, world);
  el("rect", { x: 44, y: 44, width: SHEET.w - 88, height: SHEET.h - 88, fill: "none", stroke: "#2e2418", "stroke-width": 0.8, opacity: 0.45 }, world);
  let deg = "";
  for (let x = 44; x <= SHEET.w - 44; x += 40) deg += `M${x} 34V${(x / 40) % 5 < 1 ? 50 : 44}M${x} ${SHEET.h - 34}V${SHEET.h - 44}`;
  el("path", { d: deg, stroke: "#2e2418", "stroke-width": 0.8, opacity: 0.4 }, world);
  // sea marks
  const SR = rng(5);
  let waves = "";
  for (let i = 0; i < 70; i++) {
    const x = 80 + SR() * (SHEET.w - 160), y = 80 + SR() * (SHEET.h - 160);
    const near = ISLANDS.some((isl) => isl.blobs.some((b) => ((x - b.cx) / (b.rx * 1.35)) ** 2 + ((y - b.cy) / (b.ry * 1.45)) ** 2 < 1));
    if (near || (x < 470 && y < 470) || (x < 640 && y > 1320)) continue;
    waves += `M${f(x)} ${f(y)}q6 -6 12 0t12 0`;
  }
  el("path", { d: waves, fill: "none", stroke: "#7d786c", "stroke-width": 1.2, opacity: 0.5 }, world);

  const routeLayer = el("g", { class: "routes" }, world);
  const isLayer = el("g", {}, world);
  for (const isl of ISLANDS) buildIsland(isLayer, routeLayer, isl);
  const plLayer = el("g", {}, world);
  for (const p of PROJECTS) buildPlace(plLayer, p);

  compass(world, 250, 260, 120);
  compass(world, 2180, 330, 62);

  // cartouche
  const ct = el("g", { transform: "translate(90 1352)" }, world);
  el("rect", { width: 470, height: 172, fill: "#f3ead3", stroke: "#2e2418", "stroke-width": 1.6 }, ct);
  el("rect", { x: 8, y: 8, width: 454, height: 156, fill: "none", stroke: "#2e2418", "stroke-width": 0.8 }, ct);
  const ct1 = el("text", { x: 235, y: 58, "text-anchor": "middle", "font-size": 18, "letter-spacing": 8, fill: "#7a2e28", "font-weight": 600 }, ct);
  ct1.textContent = "A CHART OF THE";
  const ct2 = el("text", { x: 235, y: 104, "text-anchor": "middle", "font-size": 40, "letter-spacing": 5, fill: "#2e2418", "font-weight": 600 }, ct);
  ct2.textContent = "RATKEY ISLES";
  const ct3 = el("text", { x: 235, y: 140, "text-anchor": "middle", "font-size": 15, "letter-spacing": 3, fill: "#5d5547" }, ct);
  ct3.textContent = "INKED AS VISITED · MMXXVI";
  // scale bar
  const sb = el("g", { transform: "translate(1930 1500)" }, world);
  for (let i = 0; i < 4; i++) el("rect", { x: i * 80, y: 0, width: 80, height: 10, fill: i % 2 ? "#f1e7cf" : "#2e2418", stroke: "#2e2418", "stroke-width": 1 }, sb);
  for (let i = 0; i <= 4; i++) { const t = el("text", { x: i * 80, y: 32, "text-anchor": "middle", "font-size": 15, fill: "#2e2418" }, sb); t.textContent = i * 5; }
  const sbl = el("text", { x: 160, y: -12, "text-anchor": "middle", "font-size": 14, "letter-spacing": 5, fill: "#2e2418" }, sb);
  sbl.textContent = "LEAGUES";
  // the ship, moored off the harbor
  const ship = el("g", { transform: "translate(1150 1010) scale(1.6)" }, world);
  const bob = el("g", { class: reduced ? "" : "ship-bob" }, ship);
  el("path", { d: G.ship, fill: "none", stroke: "#2e2418", "stroke-width": 1.4, "stroke-linejoin": "round" }, bob);
  el("path", { d: "M-24 5q4-3 8 0t8 0M10 5q4-3 8 0t8 0", fill: "none", stroke: "#7d786c", "stroke-width": 1 }, bob);
  // the reward: a garter snake in the far sea once the chart is complete
  const sn = el("g", { class: "snake" }, world);
  el("path", { d: "M2040 1010C2080 960 2120 1050 2160 1000S2240 950 2270 1000", fill: "none", stroke: "#2e2418", "stroke-width": 9, "stroke-linecap": "round" }, sn);
  el("path", { d: "M2040 1010C2080 960 2120 1050 2160 1000S2240 950 2270 1000", fill: "none", stroke: "#d8c48a", "stroke-width": 2.5, "stroke-dasharray": "10 6" }, sn);
  el("path", { d: "M2270 1000l14 -8 6 4-4 10-14 2zM2290 998l9 -2M2290 998l8 4", fill: "#2e2418", stroke: "#2e2418", "stroke-width": 1.5 }, sn);
  const snt = el("text", { x: 2160, y: 1075, "text-anchor": "middle", "font-size": 18, "letter-spacing": 3, fill: "#7a2e28" }, sn);
  snt.textContent = "HERE BE GARTER SNAKES";
}

// ---------- camera ----------
const cam = { x: SHEET.w / 2, y: SHEET.h / 2, s: 0.4 };
let glideId = 0;
const isPhone = () => innerWidth <= 760;
function freeArea() {
  const W = innerWidth, H = innerHeight;
  if (isPhone()) {
    const card = document.getElementById("card");
    const bottom = document.body.classList.contains("card-open") ? card.offsetHeight : 104;
    return { x0: 0, x1: W, y0: 0, y1: H - bottom };
  }
  const right = document.body.classList.contains("card-open") ? 372 : 70;
  return { x0: 332, x1: W - right, y0: 0, y1: H };
}
function minScale() { return Math.min(innerWidth / (SHEET.w + 300), innerHeight / (SHEET.h + 300)); }
function clampCam() {
  cam.s = Math.max(minScale(), Math.min(2.2, cam.s));
  cam.x = Math.max(-50, Math.min(SHEET.w + 50, cam.x));
  cam.y = Math.max(-50, Math.min(SHEET.h + 50, cam.y));
}
function render() {
  clampCam();
  world.setAttribute("transform", `translate(${f(innerWidth / 2)} ${f(innerHeight / 2)}) scale(${cam.s.toFixed(4)}) translate(${f(-cam.x)} ${f(-cam.y)})`);
}
// the camera target that puts world point (wx, wy) at the centre of the free area
function camFor(wx, wy, s) {
  const a = freeArea();
  const fx = (a.x0 + a.x1) / 2, fy = (a.y0 + a.y1) / 2;
  return { x: wx - (fx - innerWidth / 2) / s, y: wy - (fy - innerHeight / 2) / s, s };
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function tween(ms, fn, easing = ease) {
  return new Promise((res) => {
    if (reduced || ms <= 0) { fn(1); return res(); }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      fn(easing(t));
      t < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
}
function glide(target, ms = 1300) {
  const id = ++glideId, from = { ...cam };
  return tween(ms, (t) => {
    if (id !== glideId) return;
    // a gentle pull-back in the middle of long glides, like lifting your eyes off the chart
    const dist = Math.hypot(target.x - from.x, target.y - from.y);
    const lift = Math.min(0.25, dist / 4000) * Math.sin(Math.PI * t);
    cam.x = from.x + (target.x - from.x) * t;
    cam.y = from.y + (target.y - from.y) * t;
    cam.s = (from.s + (target.s - from.s) * t) * (1 - lift);
    render();
  });
}
function fitAll() {
  const a = freeArea();
  const s = Math.min((a.x1 - a.x0 - 40) / SHEET.w, (a.y1 - a.y0 - 40) / SHEET.h);
  if (isPhone()) return camFor(1200, 800, Math.max(s, 0.42));
  return camFor(SHEET.w / 2, SHEET.h / 2, s);
}

// ---------- drawing ----------
function setInkDrawn(path, p) { path.style.strokeDashoffset = String(1 - p); }
function makeNib() {
  const nib = el("g", { class: "nib" }, world);
  const inner = el("g", { transform: "rotate(28) scale(1.5)" }, nib);
  el("path", { d: "M0 0L-7-24Q0-34 7-24Z", fill: "#3b3a3f", stroke: "#1d1c20", "stroke-width": 1 }, inner);
  el("path", { d: "M0 0V-15", stroke: "#e9dcbc", "stroke-width": 0.8 }, inner);
  el("circle", { cy: -17, r: 2, fill: "#e9dcbc" }, inner);
  el("path", { d: "M-7-24Q0-34 7-24L9-40H-9Z", fill: "#7a2e28", stroke: "#4b1b17", "stroke-width": 1 }, inner);
  return nib;
}
async function drawPath(path, ms, withNib) {
  if (reduced) { setInkDrawn(path, 1); return; }
  const nib = withNib ? makeNib() : null;
  let len = 0;
  try { len = path.getTotalLength(); } catch {}
  let m = null;
  try { m = world.getCTM().inverse().multiply(path.getCTM()); } catch {}
  await tween(ms, (t) => {
    setInkDrawn(path, t);
    if (nib && len) {
      let pt = path.getPointAtLength(len * t);
      if (m) pt = pt.matrixTransform(m);
      nib.setAttribute("transform", `translate(${f(pt.x)} ${f(pt.y)})`);
    }
  }, (t) => t);
  nib?.remove();
}
const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

function applyStates() {
  for (const id of Object.keys(nodes)) {
    const n = nodes[id], st = statusOf(id);
    n.g.classList.remove("st-ghost", "st-pencil", "st-inked");
    n.g.classList.add(`st-${st}`);
  }
}
function setInstant(id, on) {
  const n = nodes[id];
  n.inks.forEach((p) => setInkDrawn(p, on ? 1 : 0));
  if (n.route) setInkDrawn(n.route, on ? 1 : 0);
  n.g.classList.toggle("drawn", on);
}
async function inkIn(id, speed = 1) {
  const n = nodes[id];
  n.g.classList.remove("drawn");
  n.inks.forEach((p) => setInkDrawn(p, 0));
  applyStates();
  if (n.route) await drawPath(n.route, 650 * speed, false);
  if (n.kind === "island") {
    await drawPath(n.inks[0], (id === "projects" ? 2400 : 1700) * speed, true);
    n.g.classList.add("drawn");
    if (n.inks[1]) await drawPath(n.inks[1], 800 * speed, true);
  } else {
    await drawPath(n.inks[0], 900 * speed, true);
    n.g.classList.add("drawn");
  }
}

// ---------- log ----------
const list = document.getElementById("places");
function entry(id, name, sub) {
  const li = document.createElement("li");
  const b = document.createElement("button");
  b.className = `entry${sub ? " sub" : ""}${id === "harbor" ? " harbor" : ""}`;
  b.dataset.go = id;
  b.innerHTML = `<span class="mk"></span><span class="nm"></span><span class="st"></span>`;
  b.querySelector(".nm").textContent = name;
  li.appendChild(b);
  list.appendChild(li);
}
function buildLog() {
  entry("harbor", "Home Harbor");
  const g1 = document.createElement("li"); g1.className = "group"; g1.textContent = "Islands"; list.appendChild(g1);
  for (const isl of ISLANDS.slice(1)) {
    entry(isl.id, isl.id === "writing" ? "Writing: What Hath God Wrought" : isl.name);
    if (isl.id === "projects") for (const p of PROJECTS) entry(p.id, p.name, true);
  }
  const ticks = document.getElementById("ticks");
  ticks.innerHTML = COUNTED.map(() => "<i></i>").join("");
}
function updateLog() {
  for (const b of list.querySelectorAll(".entry")) {
    const id = b.dataset.go, on = id === "harbor" || charted.has(id);
    b.classList.toggle("charted", on);
    b.querySelector(".st").textContent = id === "harbor" ? "home" : on ? "charted" : "uncharted";
    b.classList.toggle("current", id === current);
  }
  const n = COUNTED.filter((id) => charted.has(id)).length;
  document.getElementById("prog-text").textContent = n === COUNTED.length ? `All ${n} places charted` : `${n} of ${COUNTED.length} places charted`;
  document.querySelectorAll("#ticks i").forEach((t, i) => t.classList.toggle("on", i < n));
  document.body.classList.toggle("complete", n === COUNTED.length);
  for (const id of Object.keys(nodes)) nodes[id].g.classList.toggle("current", id === current);
}

// ---------- card ----------
const card = document.getElementById("card");
const cardBody = document.getElementById("card-body");
let current = null;
function slot(text) { return `<div class="copy-slot">${text}</div>`; }
function cardHTML(id, isNew) {
  const p = BY_ID[id];
  const kicker = id === "harbor" ? "Home port" : p.kind === "project" ? "Projects Isle" : "Island";
  const badge = isNew ? `<span class="new">newly charted</span>` : "";
  let h = `<div class="kicker">${kicker}${badge}</div><h2>${p.kind === "project" ? p.name : id === "writing" ? "What Hath God Wrought" : p.name}</h2>`;
  if (id === "harbor") {
    h += slot("One line: who you are") + `<p class="sub">Every island and landmark in the log is open from the start. Visiting one inks it onto the chart.</p>`;
  } else if (id === "projects") {
    h += slot("One line: what you build") + `<ul class="plist">${PROJECTS.map((q) => `<li><button data-go="${q.id}">${q.name}</button><span class="uc">${charted.has(q.id) ? "charted" : "uncharted"}</span></li>`).join("")}</ul>`;
  } else if (id === "writing") {
    h += `<p class="sub">Writing</p>` + slot("One line: what the blog is") + `<ul>${POSTS.map(([t, d]) => `<li><a href="#">${t}</a><span class="d">${d}</span></li>`).join("")}</ul>`;
  } else if (id === "guestbook") {
    h += slot("A line inviting visitors to sign") + `<div class="row"><a class="btn" href="#">Sign the guestbook</a></div>`;
  } else if (id === "about") {
    h += slot("A few lines: who you are, where you are");
  } else if (id === "contact") {
    h += slot("How to reach you (reuse old site copy)");
  } else if (id === "friends") {
    h += slot("One line about your neighbors") + slot("List of friends' sites");
  } else if (id === "colophon") {
    h += slot("How this site was made") + `<p class="sub">This chart is sketch r1-09 of the version archive.</p>`;
  } else {
    h += slot(`One line: what ${p.name} is`) + `<div class="row"><a class="btn" href="#">Open project page</a><button class="btn" data-go="projects">Back to Projects Isle</button></div>`;
  }
  if (id !== "harbor") h += `<div class="row"><button class="btn" data-go="harbor">Sail home</button></div>`;
  return h;
}
function openCard(id, isNew) {
  cardBody.innerHTML = cardHTML(id, isNew);
  card.hidden = false;
  document.body.classList.add("card-open");
  document.getElementById("log").classList.add("away");
  document.getElementById("log").classList.remove("open");
  card.scrollTop = 0;
}
function closeCard() {
  card.hidden = true;
  document.body.classList.remove("card-open");
  document.getElementById("log").classList.remove("away");
  current = null;
  updateLog();
}

// ---------- visiting ----------
let busy = Promise.resolve();
async function visit(id) {
  current = id;
  const p = BY_ID[id];
  const isNew = id !== "harbor" && !charted.has(id);
  const islandNew = p.kind === "project" && !charted.has("projects");
  openCard(id, isNew);
  updateLog();
  const s = p.kind === "project" ? (isPhone() ? 0.95 : 1.05) : id === "projects" ? (isPhone() ? 0.42 : 0.62) : isPhone() ? 0.6 : 0.85;
  const target = camFor(p.c[0], p.c[1], s);
  const moving = glide(target, 1300);
  if (!isNew) return moving;
  if (islandNew) charted.add("projects");
  charted.add(id);
  save();
  updateLog();
  await moving;
  await busy;
  busy = (async () => {
    if (islandNew) { await inkIn("projects", 0.7); }
    await inkIn(id);
    applyStates();
  })();
  return busy;
}

async function revealAll() {
  closeCard();
  const todo = COUNTED.filter((id) => !charted.has(id));
  if (!todo.length) return;
  await glide(fitAll(), 1000);
  todo.forEach((id) => charted.add(id));
  save(); updateLog();
  const islands = todo.filter((id) => BY_ID[id].kind === "island");
  const places = todo.filter((id) => BY_ID[id].kind === "project");
  await Promise.all(islands.map((id, i) => sleep(i * 260).then(() => inkIn(id, 0.65))));
  await Promise.all(places.map((id, i) => sleep(i * 120).then(() => inkIn(id, 0.6))));
  applyStates();
}

function resetChart() {
  charted.clear(); save();
  closeCard();
  for (const id of Object.keys(nodes)) setInstant(id, id === "harbor");
  applyStates(); updateLog();
  glide(fitAll(), 900);
}

// ---------- input ----------
const pointers = new Map();
let drag = null;
svg.addEventListener("pointerdown", (e) => {
  svg.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, target: e.target.closest?.("[data-place]")?.dataset.place };
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    drag = { pinch: true, d: Math.hypot(a.x - b.x, a.y - b.y), s: cam.s, moved: true, mid: [(a.x + b.x) / 2, (a.y + b.y) / 2], cx: cam.x, cy: cam.y };
  }
});
svg.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId) || !drag) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (drag.pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    // world point under the original midpoint stays under the current midpoint
    const wx = drag.cx + (drag.mid[0] - innerWidth / 2) / drag.s, wy = drag.cy + (drag.mid[1] - innerHeight / 2) / drag.s;
    cam.s = drag.s * (d / drag.d); clampCam();
    cam.x = wx - (mid[0] - innerWidth / 2) / cam.s; cam.y = wy - (mid[1] - innerHeight / 2) / cam.s;
    glideId++; render();
    return;
  }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) > 7) { drag.moved = true; svg.classList.add("dragging"); glideId++; }
  if (drag.moved && !drag.pinch) { cam.x = drag.cx - dx / cam.s; cam.y = drag.cy - dy / cam.s; render(); }
});
const endPointer = (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size === 0) {
    svg.classList.remove("dragging");
    if (drag && !drag.moved && drag.target && e.type === "pointerup") visit(drag.target);
    drag = null;
  } else if (pointers.size === 1 && drag?.pinch) {
    const [p] = [...pointers.values()];
    drag = { x: p.x, y: p.y, cx: cam.x, cy: cam.y, moved: true };
  }
};
svg.addEventListener("pointerup", endPointer);
svg.addEventListener("pointercancel", endPointer);
svg.addEventListener("wheel", (e) => {
  e.preventDefault();
  const k = Math.exp(-e.deltaY * 0.0015);
  const wx = cam.x + (e.clientX - innerWidth / 2) / cam.s, wy = cam.y + (e.clientY - innerHeight / 2) / cam.s;
  cam.s *= k; clampCam();
  cam.x = wx - (e.clientX - innerWidth / 2) / cam.s; cam.y = wy - (e.clientY - innerHeight / 2) / cam.s;
  glideId++; render();
}, { passive: false });

const zoomBy = (k) => glide({ x: cam.x, y: cam.y, s: Math.max(minScale(), Math.min(2.2, cam.s * k)) }, 450);
document.getElementById("zoom-in").onclick = () => zoomBy(1.4);
document.getElementById("zoom-out").onclick = () => zoomBy(1 / 1.4);
document.getElementById("zoom-fit").onclick = () => glide(fitAll(), 900);

document.addEventListener("click", (e) => {
  const go = e.target.closest("[data-go]");
  if (go) { e.preventDefault(); visit(go.dataset.go); return; }
  if (e.target.closest('a[href="#"]')) e.preventDefault();
});
document.getElementById("card-close").onclick = closeCard;
document.getElementById("reveal-all").onclick = revealAll;
document.getElementById("reset").onclick = resetChart;
const log = document.getElementById("log");
document.getElementById("log-toggle").onclick = () => {
  if (!isPhone()) return;
  log.classList.toggle("open");
  document.getElementById("log-toggle").setAttribute("aria-expanded", log.classList.contains("open"));
};
addEventListener("keydown", (e) => { if (e.key === "Escape" && !card.hidden) closeCard(); });
addEventListener("resize", render);

// ---------- go ----------
document.body.classList.add("no-anim");
buildChart();
buildLog();
for (const id of Object.keys(nodes)) setInstant(id, statusOf(id) === "inked");
applyStates();
updateLog();
Object.assign(cam, fitAll());
render();
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("no-anim")));
