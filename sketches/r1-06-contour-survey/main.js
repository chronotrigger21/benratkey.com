// r1-06 Contour survey: a deterministic height field, contoured with marching squares
// at three levels of detail, drawn on a 2D canvas with a gliding camera.

const SHEET = 1300;          // sheet size in world units
const UNIT_M = 4;            // metres per world unit (for the scale bar and grid refs)
const COL = {
  olive: "#6f7446", forest: "#2f3b26", sage: "#a3ae8a", ink: "#2a2a22",
  oxblood: "#7a2e28", parchment: "rgba(239, 230, 210, 0.94)",
};
const DEG = Math.PI / 180;

// ---------------------------------------------------------------- content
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

// Sections: one main landform each. Items are sub-peaks (offsets from the section centre).
const SECTIONS = [
  {
    id: "projects", name: "Projects", x: 430, y: 420, a: 360, sig: 290, p: 4,
    items: [
      ["memex", "Memex", -120, -70, 34, 30, "l"],
      ["hard17", "Hard 17", -5, -125, 30, 28, "r"],
      ["mosswick", "Mosswick", 115, -85, 36, 30, "r"],
      ["monoco", "Monoco", -35, 5, 40, 32, "r"],
      ["lumiere", "Lumiere", 85, 15, 30, 28, "r"],
      ["flight", "Flight award tracker", -135, 85, 28, 27, "l"],
      ["agent", "Personal AI agent", 15, 105, 32, 30, "r"],
      ["timetravel", "Time Travel", 130, 110, 28, 27, "r"],
      ["unciv", "Unciv controller support", -55, 160, 26, 26, "l"],
    ],
    margin: [105, 125, 60, 55], // left, right, top, bottom (world units) for the section view
  },
  {
    id: "writing", name: "Writing", sub: "What Hath God Wrought", x: 960, y: 450, a: 260,
    ridge: { su: 330, sv: 100, rot: 65 * DEG },
    items: POSTS.map(([t, d], k) => [`post${k}`, t, null, null, 44, 18, k % 2 ? "l" : "r", d, -180 + k * 45, k % 2 ? 5 : -5]),
    margin: [175, 175, 75, 40],
  },
  {
    id: "guestbook", name: "Guestbook", x: 290, y: 940, a: 280, sig: 150, p: 4,
    items: [
      ["sign", "Sign the register", -40, -15, 38, 24, "l"],
      ["read", "Read the register", 45, 30, 34, 22, "r"],
    ],
    margin: [150, 150, 70, 70],
  },
  {
    id: "about", name: "About", x: 760, y: 900, a: 320, sig: 160, p: 4,
    items: [
      ["bio", "Bio", -55, -25, 40, 26, "l"],
      ["now", "Now", 50, -40, 36, 24, "r"],
      ["uses", "Uses", 5, 55, 34, 24, "r"],
    ],
    margin: [110, 110, 70, 70],
  },
  { id: "friends", name: "Friends", x: 130, y: 690, a: 150, sig: 58, p: 2, small: true },
  { id: "contact", name: "Contact", x: 1140, y: 1010, a: 130, sig: 55, p: 2, small: true },
  { id: "colophon", name: "Colophon", x: 560, y: 1150, a: 110, sig: 50, p: 2, small: true },
];
const FILLERS = [
  [1200, 170, 90, 70], [110, 150, 70, 80], [1215, 690, 105, 72], [990, 1200, 60, 60],
  [60, 1160, 55, 70], [720, 110, 60, 90], [1250, 400, 45, 50],
];

// Field-note copy: prompts only, Ben writes the words.
const SLOTS = {
  projects: (n) => `One line: what ${n} is`,
  writing: () => "One line: what this post is about",
  sign: "One line: an invitation to sign",
  read: "One line: how to read the register",
  bio: "A few lines: who you are",
  now: "A few lines: what you're up to this month",
  uses: "One line: your tools and setup",
  friends: "One line: who your neighbors are",
  contact: "How to reach you (old site copy is reusable)",
  colophon: "One line: how this site was made",
};

// ---------------------------------------------------------------- height field
function hash2(i, j) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function base(x, y) {
  return 14 + 58 * vnoise(x / 330 + 3.1, y / 330 + 7.7) + 13 * vnoise(x / 125 + 11.3, y / 125 + 2.9);
}

const FEATS = [];
function addFeat(x, y, a, su, sv, rot, kind, p) {
  const rc = kind === 1 ? Math.max(2.4 * su, 4 * sv) : (p === 4 ? 2.6 : 4.2) * Math.max(su, sv);
  FEATS.push({ x, y, a, su, sv, c: Math.cos(rot), s: Math.sin(rot), kind, p, rc });
}
function H(x, y) {
  let h = base(x, y);
  for (let k = 0; k < FEATS.length; k++) {
    const f = FEATS[k];
    const dx = x - f.x, dy = y - f.y;
    if (dx > f.rc || dx < -f.rc || dy > f.rc || dy < -f.rc) continue;
    const u = (dx * f.c + dy * f.s) / f.su, v = (-dx * f.s + dy * f.c) / f.sv;
    let E;
    if (f.kind === 1) { const u2 = u * u; E = u2 * u2 + v * v; }
    else { const r2 = u * u + v * v; E = f.p === 4 ? r2 * r2 : r2; }
    if (E < 40) h += f.a * Math.exp(-0.5 * E);
  }
  return h;
}

// Build features and item positions.
let rng = 12345;
const rand = () => ((rng = (Math.imul(rng, 1103515245) + 12345) >>> 0) / 4294967296);
const ITEMS = [];
for (const s of SECTIONS) {
  if (s.ridge) addFeat(s.x, s.y, s.a, s.ridge.su, s.ridge.sv, s.ridge.rot, 1, 0);
  else addFeat(s.x, s.y, s.a, s.sig, s.sig, 0, 0, s.p);
  s.itemObjs = [];
  for (const it of s.items || []) {
    const [id, name, dx, dy, a, sig, side, date, t, perp] = it;
    let x, y;
    if (s.ridge) {
      const c = Math.cos(s.ridge.rot), sn = Math.sin(s.ridge.rot);
      x = s.x + c * t - sn * perp; y = s.y + sn * t + c * perp;
    } else { x = s.x + dx; y = s.y + dy; }
    addFeat(x, y, a, sig, sig, 0, 0, 2);
    // micro relief: only resolved by the 1 m supplementary contours
    for (let m = 0; m < 4; m++) {
      const ang = rand() * Math.PI * 2, r = sig * (0.5 + rand() * 0.9);
      addFeat(x + Math.cos(ang) * r, y + Math.sin(ang) * r, 2.4 + rand() * 3, 6 + rand() * 5, 6 + rand() * 5, 0, 0, 2);
    }
    const o = { id, name, x, y, sig, side, date, sec: s };
    s.itemObjs.push(o); ITEMS.push(o);
  }
}
for (const [x, y, a, sig] of FILLERS) addFeat(x, y, a, sig, sig, 0, 0, 2);

function climb(x, y, step = 1.5, n = 300) {
  let h = H(x, y);
  for (let i = 0; i < n; i++) {
    let best = h, bx = x, by = y;
    for (const [ox, oy] of [[step, 0], [-step, 0], [0, step], [0, -step], [step, step], [-step, -step], [step, -step], [-step, step]]) {
      const v = H(x + ox, y + oy); if (v > best) { best = v; bx = x + ox; by = y + oy; }
    }
    if (best === h) { if (step < 0.3) break; step /= 2; continue; }
    x = bx; y = by; h = best;
  }
  return { x, y, h };
}
for (const s of SECTIONS) {
  for (const it of s.itemObjs) {
    const p = climb(it.x, it.y, 1, 200);
    if (Math.hypot(p.x - it.x, p.y - it.y) < it.sig * 0.5) Object.assign(it, { x: p.x, y: p.y, h: p.h });
    else it.h = H(it.x, it.y);
  }
  if (s.itemObjs.length) {
    const top = s.itemObjs.reduce((a, b) => (b.h > a.h ? b : a));
    s.peak = { x: top.x, y: top.y, h: top.h };
    // view rect: item extents plus margins
    const xs = s.itemObjs.map((i) => i.x), ys = s.itemObjs.map((i) => i.y);
    const [ml, mr, mt, mb] = s.margin;
    s.view = { x0: Math.min(...xs) - ml, x1: Math.max(...xs) + mr, y0: Math.min(...ys) - mt, y1: Math.max(...ys) + mb };
    const v = s.view, cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2;
    const hw = Math.max(200, (v.x1 - v.x0) / 2), hh = Math.max(190, (v.y1 - v.y0) / 2);
    s.view = { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh };
  } else {
    s.peak = climb(s.x, s.y);
    s.view = { x0: s.x - s.sig * 1.8, x1: s.x + s.sig * 1.8, y0: s.y - s.sig * 1.8, y1: s.y + s.sig * 1.8 };
  }
}
const SPOTS = FILLERS.map(([x, y, , sig]) => ({ ...climb(x, y), x0: x, y0: y, sig }))
  .filter((p) => Math.hypot(p.x - p.x0, p.y - p.y0) < p.sig).filter((p) => p.x > 30 && p.x < SHEET - 30 && p.y > 30 && p.y < SHEET - 30);
SPOTS.push(...[[640, 640], [250, 560], [1100, 820], [880, 1080]].map(([x, y]) => ({ x, y, h: H(x, y), low: true })));

// ---------------------------------------------------------------- marching squares
function makeGrid(x0, y0, x1, y1, cell) {
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1;
  const v = new Float32Array(nx * ny);
  let mn = Infinity, mx = -Infinity;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const h = H(x0 + i * cell, y0 + j * cell); v[j * nx + i] = h;
    if (h < mn) mn = h; if (h > mx) mx = h;
  }
  let bmax = -Infinity;
  for (let i = 0; i < nx; i++) bmax = Math.max(bmax, v[i], v[(ny - 1) * nx + i]);
  for (let j = 0; j < ny; j++) bmax = Math.max(bmax, v[j * nx], v[j * nx + nx - 1]);
  return { x0, y0, nx, ny, d: cell, v, min: mn, max: mx, bmax };
}
// segments per case: pairs of edges, edges T=0 R=1 B=2 L=3 (corners tl=8 tr=4 br=2 bl=1)
const CASES = { 1: [3, 2], 2: [2, 1], 3: [3, 1], 4: [0, 1], 6: [0, 2], 7: [0, 3], 8: [0, 3], 9: [0, 2], 11: [0, 1], 12: [3, 1], 13: [2, 1], 14: [3, 2] };
function contour(g, L) {
  const { nx, ny, v, d, x0, y0 } = g;
  const adj = new Map();
  const link = (a, b) => {
    let x = adj.get(a); if (!x) adj.set(a, (x = [])); x.push(b);
    let y = adj.get(b); if (!y) adj.set(b, (y = [])); y.push(a);
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i;
    const a = v[k], b = v[k + 1], c = v[k + nx + 1], dd = v[k + nx];
    const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (dd > L ? 1 : 0);
    if (idx === 0 || idx === 15) continue;
    const E = [k * 2, (k + 1) * 2 + 1, (k + nx) * 2, k * 2 + 1]; // T R B L edge ids
    if (idx === 5 || idx === 10) {
      const hi = (a + b + c + dd) / 4 > L;
      if ((idx === 5) === hi) { link(E[0], E[3]); link(E[2], E[1]); }
      else { link(E[0], E[1]); link(E[3], E[2]); }
    } else { const p = CASES[idx]; link(E[p[0]], E[p[1]]); }
  }
  const pt = (e, out) => {
    const k = e >> 1, i = k % nx, j = (k / nx) | 0;
    const v1 = v[k], v2 = e & 1 ? v[k + nx] : v[k + 1];
    const t = (L - v1) / (v2 - v1);
    if (e & 1) out.push(x0 + i * d, y0 + (j + t) * d); else out.push(x0 + (i + t) * d, y0 + j * d);
  };
  const seen = new Set(), lines = [];
  const walk = (start) => {
    const pts = []; let prev = -1, cur = start;
    for (;;) {
      seen.add(cur); pt(cur, pts);
      let next = -1;
      for (const n of adj.get(cur)) if (n !== prev && !seen.has(n)) { next = n; break; }
      if (next < 0) break; prev = cur; cur = next;
    }
    return pts;
  };
  for (const [e, nb] of adj) if (nb.length === 1 && !seen.has(e)) lines.push({ pts: walk(e), closed: false });
  for (const [e] of adj) if (!seen.has(e)) lines.push({ pts: walk(e), closed: true });
  return lines.filter((l) => l.pts.length >= 6);
}
function smoothPath(pts, closed) {
  const p = new Path2D(), n = pts.length / 2;
  const X = (i) => pts[2 * i], Y = (i) => pts[2 * i + 1];
  if (closed) {
    p.moveTo((X(n - 1) + X(0)) / 2, (Y(n - 1) + Y(0)) / 2);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.quadraticCurveTo(X(i), Y(i), (X(i) + X(j)) / 2, (Y(i) + Y(j)) / 2); }
    p.closePath();
  } else {
    p.moveTo(X(0), Y(0));
    for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
    p.lineTo(X(n - 1), Y(n - 1));
  }
  return p;
}
function buildSet(g, levels) {
  const out = [];
  for (const L of levels) {
    for (const l of contour(g, L)) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, len = 0;
      for (let i = 0; i < l.pts.length; i += 2) {
        const x = l.pts[i], y = l.pts[i + 1];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (i) len += Math.hypot(x - l.pts[i - 2], y - l.pts[i - 1]);
      }
      out.push({ level: L, pts: l.pts, closed: l.closed, bb: [x0, y0, x1, y1], len, path: smoothPath(l.pts, l.closed) });
    }
  }
  return out;
}
const range = (a, b, step, skip) => { const r = []; for (let L = Math.ceil(a / step) * step; L <= b; L += step) if (!skip || L % skip) r.push(L); return r; };

// LOD0: whole sheet, 20 m, index every 100 m.
const g0 = makeGrid(0, 0, SHEET, SHEET, 5);
const LOD0 = buildSet(g0, range(20, g0.max, 20));
const MAXH = g0.max;
// contour numbers on index contours
const CLABELS = [];
for (const c of LOD0) {
  if (c.level % 100 || c.len < 260) continue;
  const fr = c.len > 900 ? [0.3, 0.75] : [0.4];
  for (const f of fr) {
    let acc = 0, target = c.len * f;
    for (let i = 2; i < c.pts.length - 2; i += 2) {
      acc += Math.hypot(c.pts[i] - c.pts[i - 2], c.pts[i + 1] - c.pts[i - 1]);
      if (acc >= target) {
        const ang = Math.atan2(c.pts[i + 3] - c.pts[i - 1], c.pts[i + 2] - c.pts[i - 2]);
        CLABELS.push({ x: c.pts[i], y: c.pts[i + 1], ang, level: c.level });
        break;
      }
    }
  }
}

// LOD1 (5 m) per section and LOD2 (1 m) per item: built lazily in idle slices.
for (const s of SECTIONS) {
  const v = s.view;
  const pad = s.small ? 20 : 60;
  s.lod1Box = [v.x0 - pad, v.y0 - pad, v.x1 + pad, v.y1 + pad];
  if (s.ridge) s.lod1Box = [s.x - 300, s.y - 400, s.x + 300, s.y + 400];
  if (!s.small && !s.ridge) s.lod1Box = [s.x - 300, s.y - 300, s.x + 300, s.y + 300];
  s.lod1 = null;
  for (const it of s.itemObjs) { const r = it.sig * 4; it.lod2Box = [it.x - r, it.y - r, it.x + r, it.y + r]; it.lod2 = null; }
}
function ensureLod1(s) {
  if (s.lod1) return s.lod1;
  const [x0, y0, x1, y1] = s.lod1Box;
  const g = makeGrid(x0, y0, x1, y1, s.small ? 1.6 : 2.6);
  const floor = Math.max(g.bmax, s.small ? 0 : base(s.x, s.y) + s.a * (s.ridge ? 0.5 : 0.7));
  s.lod1 = buildSet(g, range(floor + 0.01, g.max, 5, 20));
  return s.lod1;
}
// LOD2 contours are not closed inside their box, so they are cut into radial bands
// around the item and fade out towards the edge of the detail survey.
const BAND_ALPHA = [1, 0.5, 0.18];
function ensureLod2(it) {
  if (it.lod2) return it.lod2;
  const [x0, y0, x1, y1] = it.lod2Box;
  const g = makeGrid(x0, y0, x1, y1, 1);
  const r0 = it.sig * 2.1, r1 = it.sig * 3.0, r2 = it.sig * 3.9;
  const band = (x, y) => { const d = Math.hypot(x - it.x, y - it.y); return d < r0 ? 0 : d < r1 ? 1 : d < r2 ? 2 : 3; };
  const out = [];
  for (const L of range(Math.max(g.min, it.h - 70), g.max, 1, 5)) {
    for (const l of contour(g, L)) {
      const P = l.pts, n = P.length / 2;
      let run = [], rb = -1;
      const flush = () => {
        if (rb >= 0 && rb < 3 && run.length >= 4) {
          let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
          for (let i = 0; i < run.length; i += 2) { bx0 = Math.min(bx0, run[i]); bx1 = Math.max(bx1, run[i]); by0 = Math.min(by0, run[i + 1]); by1 = Math.max(by1, run[i + 1]); }
          out.push({ level: L, bb: [bx0, by0, bx1, by1], path: smoothPath(run, false), band: rb });
        }
      };
      const total = l.closed ? n + 1 : n;
      for (let k = 0; k < total; k++) {
        const i = k % n, x = P[2 * i], y = P[2 * i + 1], b = band(x, y);
        if (b !== rb) { if (rb >= 0) { run.push(x, y); flush(); } run = rb >= 0 ? [run[run.length - 4], run[run.length - 3], x, y] : [x, y]; rb = b; }
        else run.push(x, y);
      }
      flush();
    }
  }
  it.lod2 = out;
  return it.lod2;
}
const idleQueue = [...SECTIONS.map((s) => () => ensureLod1(s)), ...ITEMS.map((it) => () => ensureLod2(it))];
function pumpIdle() {
  const t0 = performance.now();
  while (idleQueue.length && performance.now() - t0 < 12) idleQueue.shift()();
  if (idleQueue.length) setTimeout(pumpIdle, 16); else dirty();
}

// ---------------------------------------------------------------- canvas + camera
const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");
let W = 0, Hh = 0, dpr = 1;
const cam = { x: SHEET / 2, y: SHEET / 2, s: 0.5 };
let sSurvey = 0.5;
const mq = matchMedia("(prefers-reduced-motion: reduce)");
let reduced = mq.matches;
mq.addEventListener("change", (e) => { reduced = e.matches; });
const isPhone = () => W <= 640;

function insets(card) {
  const r = { t: 16, r: 16, b: 16, l: 16 };
  if (isPhone()) {
    r.t = document.querySelector(".cartouche").getBoundingClientRect().bottom + 6;
    r.b = Hh - document.querySelector(".bar").getBoundingClientRect().top + 50;
    if (card) r.b = Math.max(r.b, Hh - (Hh - 66 - cardHeight()) + 10);
  } else {
    r.b = 76; r.t = 20;
    if (card) { r.r = 370; r.l = 40; }
  }
  return r;
}
function cardHeight() { const n = document.getElementById("note"); return n.hidden ? 280 : n.offsetHeight; }
function fit(x0, y0, x1, y1, ins) {
  const aw = Math.max(80, W - ins.l - ins.r), ah = Math.max(80, Hh - ins.t - ins.b);
  const s = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  const sx = ins.l + aw / 2, sy = ins.t + ah / 2;
  return { x: (x0 + x1) / 2 - (sx - W / 2) / s, y: (y0 + y1) / 2 - (sy - Hh / 2) / s, s };
}
function surveyCam() { return fit(-30, -30, SHEET + 30, SHEET + 30, insets(false)); }
const zoom = () => cam.s / sSurvey;
function clampCam() {
  const zmin = 0.75, zmax = 34;
  cam.s = Math.min(Math.max(cam.s, sSurvey * zmin), sSurvey * zmax);
  cam.x = Math.min(Math.max(cam.x, -100), SHEET + 100);
  cam.y = Math.min(Math.max(cam.y, -100), SHEET + 100);
}

function resize() {
  W = innerWidth; Hh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hh * dpr);
  const z = zoom();
  sSurvey = surveyCam().s;
  if (!started) Object.assign(cam, surveyCam());
  else if (!anim) { cam.s = sSurvey * z; }
  dirty();
}

// ---------------------------------------------------------------- drawing
let needs = false, started = false, introT = reduced ? 1 : 0, introStart = 0;
let hover = null;
let hits = []; // screen-space label hit rects drawn this frame
function dirty() { if (!needs) { needs = true; requestAnimationFrame(frame); } }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toScreen = (x, y) => [(x - cam.x) * cam.s + W / 2, (y - cam.y) * cam.s + Hh / 2];
const toWorld = (sx, sy) => [(sx - W / 2) / cam.s + cam.x, (sy - Hh / 2) / cam.s + cam.y];
const lod1Alpha = () => smooth(1.5, 2.4, zoom());
const lod2Alpha = () => smooth(6, 9.5, zoom());

function frame(now) {
  needs = false;
  if (anim) stepAnim(now);
  if (introT < 1) { if (!introStart) introStart = now; introT = Math.min(1, (now - introStart) / 2600); dirty(); }
  draw();
}

function viewRect() {
  const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(W, Hh);
  return [x0, y0, x1, y1];
}
const meets = (bb, v) => bb[2] >= v[0] && bb[0] <= v[2] && bb[3] >= v[1] && bb[1] <= v[3];

function strokeSet(set, view, colour, widthPx, alpha, dash) {
  if (alpha <= 0.01) return;
  ctx.strokeStyle = colour; ctx.lineWidth = widthPx / cam.s;
  ctx.setLineDash(dash ? dash.map((d) => d / cam.s) : []);
  const sweep = introT < 1 ? introT * (MAXH + 120) : Infinity;
  for (const c of set) {
    if (!meets(c.bb, view)) continue;
    let a = c.band ? alpha * BAND_ALPHA[c.band] : alpha;
    if (sweep !== Infinity) { a *= smooth(0, 90, sweep - c.level); if (a <= 0.01) continue; }
    ctx.globalAlpha = a; ctx.stroke(c.path);
  }
  ctx.globalAlpha = 1;
}

function draw() {
  const s = cam.s, z = zoom();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, Hh);
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (W / 2 - cam.x * s), dpr * (Hh / 2 - cam.y * s));
  const view = viewRect();
  ctx.lineCap = "round"; ctx.lineJoin = "round";

  // graticule
  const fine = smooth(3.5, 6, z);
  ctx.strokeStyle = COL.forest;
  for (const [step, a] of [[100, 0.13], [25, 0.07 * fine]]) {
    if (a < 0.005) continue;
    ctx.globalAlpha = a; ctx.lineWidth = 0.6 / s; ctx.beginPath();
    for (let x = Math.max(0, Math.ceil(view[0] / step) * step); x <= Math.min(SHEET, view[2]); x += step) {
      if (step === 25 && x % 100 === 0) continue;
      ctx.moveTo(x, Math.max(0, view[1])); ctx.lineTo(x, Math.min(SHEET, view[3]));
    }
    for (let y = Math.max(0, Math.ceil(view[1] / step) * step); y <= Math.min(SHEET, view[3]); y += step) {
      if (step === 25 && y % 100 === 0) continue;
      ctx.moveTo(Math.max(0, view[0]), y); ctx.lineTo(Math.min(SHEET, view[2]), y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // neatline: thin inner rule + heavier outer rule
  ctx.strokeStyle = COL.forest;
  ctx.lineWidth = 0.8 / s; ctx.strokeRect(0, 0, SHEET, SHEET);
  ctx.lineWidth = 2 / s; ctx.strokeRect(-12, -12, SHEET + 24, SHEET + 24);

  // contours
  const a1 = lod1Alpha(), a2 = lod2Alpha();
  const idx = LOD0.filter((c) => c.level % 100 === 0), nrm = LOD0.filter((c) => c.level % 100);
  strokeSet(nrm, view, COL.olive, 0.75, 0.7);
  strokeSet(idx, view, COL.forest, 1.35, 0.8);
  if (a1 > 0) {
    for (const sec of SECTIONS) {
      if (!meets(sec.lod1Box, view)) continue;
      const set = ensureLod1(sec);
      strokeSet(set.filter((c) => c.level % 25), view, COL.olive, 0.5, 0.55 * a1);
      strokeSet(set.filter((c) => c.level % 25 === 0), view, COL.forest, 0.85, 0.6 * a1);
    }
  }
  if (a2 > 0) {
    for (const it of ITEMS) {
      if (!meets(it.lod2Box, view)) continue;
      strokeSet(ensureLod2(it), view, COL.olive, 0.45, 0.5 * a2, [2.5, 2.5]);
    }
  }
  ctx.setLineDash([]);

  // ---- screen-space annotation
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  hits = [];
  const fade = introT < 1 ? smooth(0.55, 1, introT) : 1;
  ctx.globalAlpha = fade;
  drawGridLabels(view, fine);
  drawContourNumbers(z);
  drawSpots(z);
  for (const sec of SECTIONS) drawSection(sec, z, a1);
  for (const sec of SECTIONS) for (const it of sec.itemObjs) drawItem(it, a1, a2);
  drawStation();
  ctx.globalAlpha = 1;
  updateLegend();
}

function setFont(size, weight = 500, spacing = "0px") {
  ctx.font = `${weight} ${size}px "Space Grotesk", system-ui, sans-serif`;
  ctx.letterSpacing = spacing;
}
function haloText(t, x, y, fill, halo = 3.5) {
  ctx.lineWidth = halo; ctx.strokeStyle = COL.parchment; ctx.lineJoin = "round";
  ctx.strokeText(t, x, y); ctx.fillStyle = fill; ctx.fillText(t, x, y);
}
const wrapCache = new Map();
function wrap(text, maxW, font) {
  const key = font + "|" + maxW + "|" + text;
  if (wrapCache.has(key)) return wrapCache.get(key);
  const words = text.split(" "), lines = []; let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  wrapCache.set(key, lines);
  return lines;
}

function drawGridLabels(view, fine) {
  setFont(9, 500, "0.06em");
  ctx.fillStyle = COL.olive; ctx.textBaseline = "middle";
  let step = fine > 0.5 ? 25 : 100;
  while (step * cam.s < 40) step *= 2;
  const pad = 6;
  const [, topY] = toScreen(0, 0), [leftX] = toScreen(0, 0);
  const yLab = Math.max(topY - 20, pad + 2), xLab = Math.max(leftX - 22, pad);
  const top = isPhone() ? Math.max(yLab, document.querySelector(".cartouche").getBoundingClientRect().bottom + 8) : yLab;
  ctx.textAlign = "center";
  for (let x = Math.max(0, Math.ceil(view[0] / step) * step); x <= Math.min(SHEET, view[2]); x += step) {
    const [sx] = toScreen(x, 0);
    haloText(String(x * UNIT_M), sx, top, COL.olive, 3);
  }
  ctx.textAlign = "left";
  for (let y = Math.max(0, Math.ceil(view[1] / step) * step); y <= Math.min(SHEET, view[3]); y += step) {
    const [, sy] = toScreen(0, y);
    if (sy < top + 14) continue;
    haloText(String((SHEET - y) * UNIT_M), xLab, sy, COL.olive, 3);
  }
}

function drawContourNumbers(z) {
  if (z > 7) return;
  setFont(8.5, 500, "0.04em");
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const l of CLABELS) {
    const [sx, sy] = toScreen(l.x, l.y);
    if (sx < 0 || sy < 0 || sx > W || sy > Hh) continue;
    let ang = l.ang; if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
    const t = String(Math.round(l.level));
    const w = ctx.measureText(t).width;
    ctx.fillStyle = COL.parchment; ctx.fillRect(-w / 2 - 2, -5, w + 4, 10);
    ctx.fillStyle = COL.forest; ctx.globalAlpha *= 0.85; ctx.fillText(t, 0, 0.5);
    ctx.restore();
  }
}

function drawSpots(z) {
  setFont(9, 400);
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  for (const p of SPOTS) {
    const [sx, sy] = toScreen(p.x, p.y);
    if (sx < -20 || sy < -20 || sx > W + 20 || sy > Hh + 20) continue;
    ctx.fillStyle = COL.ink;
    ctx.beginPath(); ctx.arc(sx, sy, 1.3, 0, Math.PI * 2); ctx.fill();
    haloText(String(Math.round(p.h)), sx + 4, sy + 0.5, COL.ink, 3);
  }
}

function trig(sx, sy, col, r = 5) {
  ctx.strokeStyle = col; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.87, sy + r * 0.5); ctx.lineTo(sx - r * 0.87, sy + r * 0.5); ctx.closePath();
  ctx.fillStyle = COL.parchment; ctx.fill(); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy + 0.4, 1.2, 0, Math.PI * 2); ctx.fill();
}

function drawSection(sec, z, a1) {
  const focused = nav.sec === sec.id && !sec.small;
  const hot = hover && hover.type === "sec" && hover.sec === sec;
  const col = hot || (nav.sec === sec.id) ? COL.oxblood : COL.forest;
  const [px, py] = toScreen(sec.peak.x, sec.peak.y);
  // summit trig point + spot height (fade the summit label when items take over)
  const itemsOn = sec.itemObjs.length ? a1 : 0;
  const prevA = ctx.globalAlpha;
  const big = !sec.small;
  // label anchor: near summit at survey; above the massif when its items are shown
  let lx = px, ly = py + (big ? 22 : 16);
  if (itemsOn > 0) {
    const [tx, ty] = toScreen((sec.view.x0 + sec.view.x1) / 2, sec.view.y0 + 8);
    lx = lx + (tx - lx) * itemsOn; ly = ly + (ty - ly) * itemsOn;
  }
  if (itemsOn < 1) {
    ctx.globalAlpha = prevA * (1 - itemsOn);
    trig(px, py, col, big ? 5.5 : 4);
  }
  ctx.globalAlpha = prevA;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const size = big ? 13 : 10.5;
  setFont(size, 600, big ? "0.22em" : "0.18em");
  const name = sec.name.toUpperCase();
  haloText(name, lx, ly, col, 4);
  const w = ctx.measureText(name).width;
  let h = size + 4, extra = ly + size * 0.5 + 6;
  if (sec.sub) {
    setFont(9, 500, "0.12em");
    haloText(sec.sub.toUpperCase(), lx, extra + 1, col, 3);
    extra += 12; h += 12;
  }
  if (itemsOn < 1) {
    ctx.globalAlpha = prevA * (1 - itemsOn);
    setFont(9.5, 400, "0.04em");
    haloText(`${Math.round(sec.peak.h)} m`, lx, extra + 2, COL.olive, 3);
    ctx.globalAlpha = prevA; h += 12;
  }
  hits.push({ type: "sec", sec, x0: lx - w / 2 - 10, y0: ly - size, x1: lx + w / 2 + 10, y1: ly - size + h + 14 });
}

function drawItem(it, a1, a2) {
  if (a1 < 0.05) return;
  const [sx, sy] = toScreen(it.x, it.y);
  if (sx < -200 || sy < -80 || sx > W + 200 || sy > Hh + 80) return;
  const prevA = ctx.globalAlpha;
  ctx.globalAlpha = prevA * a1;
  const sel = nav.item === it.id;
  const hot = hover && hover.type === "item" && hover.item === it;
  const col = sel || hot ? COL.oxblood : COL.ink;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
  const post = !!it.date;
  setFont(post ? 11 : 12, 500);
  const lines = wrap(it.name, post ? (isPhone() ? 118 : 138) : (isPhone() ? 84 : 108), ctx.font);
  const lh = post ? 13 : 14;
  const left = it.side === "l";
  const off = sel && cardOpen ? 22 : 8;
  const gx = left ? sx - off : sx + off;
  ctx.textAlign = left ? "right" : "left"; ctx.textBaseline = "middle";
  const total = lines.length * lh + 11;
  let y = sy - total / 2 + lh / 2;
  let maxW = 0;
  for (const ln of lines) { haloText(ln, gx, y, col, 3.5); maxW = Math.max(maxW, ctx.measureText(ln).width); y += lh; }
  setFont(9.5, 400, "0.03em");
  const meta = post ? `${it.date} · ${Math.round(it.h)} m` : `${Math.round(it.h)} m`;
  haloText(meta, gx, y - 1, COL.olive, 3);
  maxW = Math.max(maxW, ctx.measureText(meta).width);
  ctx.globalAlpha = prevA;
  const x0 = left ? gx - maxW - 4 : sx - 12, x1 = left ? sx + 12 : gx + maxW + 4;
  hits.push({ type: "item", item: it, x0, x1, y0: sy - total / 2 - 4, y1: sy + total / 2 + 4 });
}

function drawStation() {
  const t = nav.item ? ITEMS.find((i) => i.id === nav.item) : null;
  if (!t || !cardOpen) return;
  const [sx, sy] = toScreen(t.x, t.y);
  ctx.strokeStyle = COL.oxblood; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(sx, sy, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(sx + dx * 12, sy + dy * 12); ctx.lineTo(sx + dx * 18, sy + dy * 18); }
  ctx.stroke();
}

// ---------------------------------------------------------------- legend
const scaleBar = document.getElementById("scaleBar"), scaleLabel = document.getElementById("scaleLabel"), ciEl = document.getElementById("ci");
let lastScale = "", lastCi = "";
function updateLegend() {
  const target = isPhone() ? 70 : 100;
  const metres = (target / cam.s) * UNIT_M;
  const pow = Math.pow(10, Math.floor(Math.log10(metres)));
  const nice = [1, 2, 5, 10].map((n) => n * pow).filter((n) => n <= metres).pop() || pow;
  const px = (nice / UNIT_M) * cam.s;
  const label = nice >= 1000 ? `${nice / 1000} km` : `${nice} m`;
  const key = label + Math.round(px);
  if (key !== lastScale) { scaleBar.style.width = px + "px"; scaleLabel.textContent = label; lastScale = key; }
  const a1 = lod1Alpha(), a2 = lod2Alpha();
  const ci = "Contour interval 20 m" + (a1 > 0.5 ? " · 5 m" : "") + (a2 > 0.5 ? " · 1 m" : "");
  if (ci !== lastCi) { ciEl.textContent = ci; lastCi = ci; }
}

// ---------------------------------------------------------------- navigation
let nav = { sec: null, item: null };
let cardOpen = false;
let anim = null;
const secById = (id) => SECTIONS.find((s) => s.id === id);
const itemById = (id) => ITEMS.find((i) => i.id === id);

function targetFor(secId, itemId) {
  if (!secId) return surveyCam();
  const sec = secById(secId);
  if (itemId) {
    const it = itemById(itemId);
    const r = it.date ? 34 : 44;
    return fit(it.x - r, it.y - r, it.x + r, it.y + r, insets(true));
  }
  const v = sec.view;
  return fit(v.x0, v.y0, v.x1, v.y1, insets(!!sec.small));
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function glide(to, done) {
  if (reduced) { Object.assign(cam, to); anim = null; dirty(); done && done(); return; }
  const from = { ...cam };
  // if the move is long at a deep zoom, rise up first (a gentle arc over the sheet)
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const minS = Math.min(from.s, to.s);
  const lift = Math.max(0, Math.log((dist * minS) / (Math.min(W, Hh) * 0.9)));
  const ratio = Math.abs(Math.log(to.s / from.s));
  const dur = Math.min(2600, 1100 + 280 * (ratio + lift * 1.5));
  anim = { from, to, t0: performance.now(), dur, lift, done };
  dirty();
}
function stepAnim(now) {
  const { from, to, t0, dur, lift } = anim;
  const t = Math.min(1, (now - t0) / dur), e = ease(t);
  let ls = Math.log(from.s) + (Math.log(to.s) - Math.log(from.s)) * e;
  ls -= lift * Math.sin(Math.PI * e);
  cam.s = Math.exp(ls);
  let w;
  if (Math.abs(Math.log(to.s / from.s)) < 0.05 || lift > 0) w = e;
  else w = (1 / cam.s - 1 / from.s) / (1 / to.s - 1 / from.s);
  w = Math.min(1, Math.max(0, w));
  cam.x = from.x + (to.x - from.x) * w; cam.y = from.y + (to.y - from.y) * w;
  if (t >= 1) { Object.assign(cam, to); const d = anim.done; anim = null; d && d(); }
  else dirty();
}

function goTo(secId, itemId = null) {
  const sec = secId ? secById(secId) : null;
  nav = { sec: secId, item: itemId };
  const wantCard = !!itemId || (sec && sec.small);
  hideCard();
  if (wantCard) fillCard(sec, itemId ? itemById(itemId) : null);
  updateUI();
  const to = targetFor(secId, itemId);
  glide(to, () => { if (wantCard) showCard(); updateUI(); });
  if (wantCard && !reduced) setTimeout(() => { if (anim && nav.sec === secId && nav.item === itemId) showCard(); }, Math.max(0, anim ? anim.dur - 450 : 0));
}

function zoomOut() {
  if (nav.item) return goTo(nav.sec);
  if (nav.sec) return goTo(null);
  if (zoom() > 1.05 || Math.hypot(cam.x - surveyCam().x, cam.y - surveyCam().y) > 20) return goTo(null);
}

// after a free pan/zoom, work out where we are
function syncNavFromCamera() {
  const z = zoom();
  const prev = JSON.stringify(nav);
  if (z < 1.6) nav = { sec: null, item: null };
  else {
    let best = null, bd = Infinity;
    for (const s of SECTIONS) {
      const v = s.view;
      const inside = cam.x >= v.x0 && cam.x <= v.x1 && cam.y >= v.y0 && cam.y <= v.y1;
      const d = Math.hypot(cam.x - (v.x0 + v.x1) / 2, cam.y - (v.y0 + v.y1) / 2);
      if (inside && d < bd) { best = s; bd = d; }
    }
    if (!best) nav = { sec: null, item: null };
    else {
      if (nav.sec !== best.id) nav = { sec: best.id, item: null };
      if (nav.item) {
        const it = itemById(nav.item);
        if (z < 5 || Math.hypot(cam.x - it.x, cam.y - it.y) * cam.s > Math.min(W, Hh) * 0.45) nav.item = null;
      }
      if (best.small && z < 2.5) nav.sec = null;
    }
  }
  if (JSON.stringify(nav) !== prev) { hideCard(); updateUI(); }
}

// ---------------------------------------------------------------- UI
const crumbs = document.getElementById("crumbs"), outBtn = document.getElementById("outBtn");
const indexBtn = document.getElementById("indexBtn"), indexEl = document.getElementById("index");
const note = document.getElementById("note"), noteInner = document.getElementById("noteInner");

function updateUI() {
  const sec = nav.sec ? secById(nav.sec) : null, it = nav.item ? itemById(nav.item) : null;
  const parts = [["Survey", () => goTo(null)]];
  if (sec) parts.push([sec.name, () => goTo(sec.id)]);
  if (it) parts.push([it.name, () => goTo(sec.id, it.id)]);
  crumbs.replaceChildren(...parts.map(([label, fn], i) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.textContent = label; b.title = label;
    if (i === parts.length - 1) b.setAttribute("aria-current", "location"); else b.addEventListener("click", fn);
    li.append(b); return li;
  }));
  document.body.classList.toggle("zoomed", !!sec || zoom() > 1.3);
  outBtn.disabled = !sec && !anim && zoom() < 1.05;
  if (!indexEl.hidden) renderIndex();
}

function renderIndex() {
  const sec = nav.sec ? secById(nav.sec) : null;
  const list = sec && sec.itemObjs.length ? sec.itemObjs : SECTIONS;
  const h = document.createElement("h2");
  h.textContent = sec && sec.itemObjs.length ? `Gazetteer · ${sec.name}` : "Gazetteer · Summits";
  const ul = document.createElement("ul");
  for (const x of list) {
    const li = document.createElement("li"), b = document.createElement("button");
    const name = document.createElement("span"); name.textContent = x.name;
    const meta = document.createElement("small");
    meta.textContent = x.date ? x.date : `${Math.round((x.peak || x).h)} m`;
    b.append(name, meta);
    b.addEventListener("click", () => {
      toggleIndex(false);
      if (x.sec) goTo(x.sec.id, x.id); else goTo(x.id);
    });
    li.append(b); ul.append(li);
  }
  indexEl.replaceChildren(h, ul);
}
function toggleIndex(force) {
  const open = force ?? indexEl.hidden;
  indexEl.hidden = !open; indexBtn.setAttribute("aria-expanded", String(open));
  if (open) renderIndex();
}
indexBtn.addEventListener("click", () => toggleIndex());
outBtn.addEventListener("click", () => { toggleIndex(false); zoomOut(); });

let noteNo = 0;
function fillCard(sec, it) {
  const n = (++noteNo).toString().padStart(2, "0");
  const p = it || sec.peak;
  const grid = `E ${Math.round(p.x * UNIT_M)} · N ${Math.round((SHEET - p.y) * UNIT_M)}`;
  let kind, slot, link;
  if (!it) { kind = "Outlying rise"; slot = SLOTS[sec.id]; link = `Open ${sec.name} →`; }
  else if (sec.id === "projects") { kind = "Sub-peak of the Projects massif"; slot = SLOTS.projects(it.name); link = "Open project →"; }
  else if (sec.id === "writing") { kind = "Knoll on the Writing ridge · What Hath God Wrought"; slot = SLOTS.writing(); link = "Read post →"; }
  else { kind = `Sub-peak of ${sec.name}`; slot = SLOTS[it.id]; link = it.id === "sign" ? "Sign the register →" : `Open ${it.name} →`; }
  const name = it ? it.name : sec.name;
  noteInner.innerHTML = "";
  const top = el("div", "note-top"); top.append(el("span", "", `Field note ${n}`), el("span", "", "Sheet 1"));
  const dl = document.createElement("dl");
  const rows = [["Elev.", `${Math.round(p.h)} m`], ["Grid", grid]];
  if (it && it.date) rows.unshift(["Dated", it.date]);
  for (const [k, v] of rows) dl.append(el("dt", "", k), el("dd", "", v));
  const a = el("a", "go", link); a.href = "#";
  noteInner.append(top, el("h2", "", name), el("p", "kind", kind), el("div", "copy-slot", slot), dl, a);
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function showCard() { if (cardOpen) return; note.hidden = false; requestAnimationFrame(() => note.classList.add("show")); cardOpen = true; document.body.classList.add("card"); dirty(); }
function hideCard() { note.classList.remove("show"); note.hidden = true; cardOpen = false; document.body.classList.remove("card"); dirty(); }

// ---------------------------------------------------------------- input
const pointers = new Map();
let drag = null, pinch = null, settleTimer = 0;
function cancelAnim() { if (anim) { anim = null; } }
function settle() { clearTimeout(settleTimer); settleTimer = setTimeout(() => { syncNavFromCamera(); updateUI(); }, 180); }

function hitTest(sx, sy) {
  // labels first (topmost drawn last), then landforms by distance
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (sx >= h.x0 && sx <= h.x1 && sy >= h.y0 && sy <= h.y1) return h;
  }
  const [wx, wy] = toWorld(sx, sy);
  if (lod1Alpha() > 0.3) {
    let best = null, bd = Infinity;
    for (const it of ITEMS) {
      const d = Math.hypot(wx - it.x, wy - it.y);
      if (d < it.sig * 1.2 && d < bd) { best = it; bd = d; }
    }
    if (best) return { type: "item", item: best };
  }
  for (const sec of SECTIONS) {
    let d;
    if (sec.ridge) {
      const c = Math.cos(sec.ridge.rot), s = Math.sin(sec.ridge.rot);
      const dx = wx - sec.x, dy = wy - sec.y, u = dx * c + dy * s, v = -dx * s + dy * c;
      d = Math.hypot(Math.max(0, Math.abs(u) - 220), v) / 0.55;
    } else d = Math.hypot(wx - sec.peak.x, wy - sec.peak.y) / (sec.small ? 1.3 : 0.75);
    if (d < (sec.sig || 100) * (sec.small ? 1 : 1)) return { type: "sec", sec };
  }
  return null;
}
function onTap(sx, sy) {
  const h = hitTest(sx, sy);
  toggleIndex(false);
  if (!h) return;
  if (h.type === "item") {
    if (lod1Alpha() < 0.3 && nav.sec !== h.item.sec.id) return goTo(h.item.sec.id);
    if (nav.item === h.item.id && cardOpen) return; // already there
    return goTo(h.item.sec.id, h.item.id);
  }
  if (h.type === "sec") {
    if (nav.sec === h.sec.id && !nav.item && zoom() > 1.8 && !h.sec.small) return; // already surveying it
    return goTo(h.sec.id);
  }
}

canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  cancelAnim();
  if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, t: performance.now(), moved: false };
  else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, s: cam.s, wx: 0, wy: 0 };
    [pinch.wx, pinch.wy] = toWorld(pinch.mx, pinch.my);
    if (drag) drag.moved = true;
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId)) {
    if (e.pointerType === "mouse") {
      const h = hitTest(e.clientX, e.clientY);
      const key = h ? (h.item || h.sec).id : null, prev = hover ? (hover.item || hover.sec).id : null;
      if (key !== prev) { hover = h; canvas.classList.toggle("pointing", !!h); dirty(); }
    }
    return;
  }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size >= 2 && pinch) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    cam.s = pinch.s * (d / Math.max(10, pinch.d));
    clampCam();
    cam.x = pinch.wx - (mx - W / 2) / cam.s; cam.y = pinch.wy - (my - Hh / 2) / cam.s;
    clampCam(); dirty(); settle();
  } else if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; canvas.classList.add("dragging"); }
    if (drag.moved) { cam.x = drag.cx - dx / cam.s; cam.y = drag.cy - dy / cam.s; clampCam(); dirty(); settle(); }
  }
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size === 1 && pinch) {
    pinch = null;
    const [p] = [...pointers.values()];
    drag = { x: p.x, y: p.y, cx: cam.x, cy: cam.y, t: performance.now(), moved: true };
  }
  if (pointers.size === 0) {
    if (drag && !drag.moved && e.type === "pointerup" && performance.now() - drag.t < 600) onTap(e.clientX, e.clientY);
    drag = null; pinch = null; canvas.classList.remove("dragging");
  }
}
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);
canvas.addEventListener("pointerleave", () => { if (hover) { hover = null; canvas.classList.remove("pointing"); dirty(); } });
canvas.addEventListener("wheel", (e) => {
  e.preventDefault(); cancelAnim();
  const k = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016));
  const [wx, wy] = toWorld(e.clientX, e.clientY);
  cam.s *= k; clampCam();
  cam.x = wx - (e.clientX - W / 2) / cam.s; cam.y = wy - (e.clientY - Hh / 2) / cam.s;
  clampCam(); dirty(); settle();
}, { passive: false });
addEventListener("keydown", (e) => {
  if (e.key === "Escape" || e.key === "Backspace") { if (!indexEl.hidden) toggleIndex(false); else zoomOut(); }
  if (e.key === "+" || e.key === "=" || e.key === "-") {
    cancelAnim(); cam.s *= e.key === "-" ? 1 / 1.4 : 1.4; clampCam(); dirty(); settle();
  }
});
addEventListener("resize", () => { resize(); if (!anim && (nav.sec || nav.item)) Object.assign(cam, targetFor(nav.sec, nav.item)); });

// ---------------------------------------------------------------- start
resize();
updateUI();
document.fonts.load('500 12px "Space Grotesk"').then(() => document.fonts.load('600 12px "Space Grotesk"')).finally(() => {
  wrapCache.clear(); started = true; dirty();
});
setTimeout(pumpIdle, 400);
// handy for testing: #projects or #projects/mosswick
const hash = location.hash.slice(1);
if (hash) { const [a, b] = hash.split("/"); if (secById(a)) { reduced = true; goTo(a, b || null); reduced = mq.matches; introT = 1; } }
