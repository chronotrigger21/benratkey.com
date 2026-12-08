// r1-25 Stained glass. The window is generated (seeded) for the viewport's shape:
// a wide landscape window on desktop, a pointed lancet on phones.
// Light layer sits BEHIND the glass; the glass SVG is multiply-blended over it,
// so panes brighten where the light is, like real transmitted light.

// ---------- utils
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rand = mulberry32(25);
const R = (a, b) => a + rand() * (b - a);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexToRgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16));
const rgbToHex = (c) => "#" + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); };
const vary = (hex, amt = 0.06) => {
  const c = hexToRgb(hex), k = 1 + R(-amt, amt), w = R(-1, 1) * amt * 30;
  return rgbToHex([c[0] * k + w, c[1] * k, c[2] * k - w]);
};
const f1 = (v) => v.toFixed(1);
const P = (pts) => "M" + pts.map((p) => f1(p[0]) + " " + f1(p[1])).join("L") + "Z";
const circleD = (cx, cy, r) => `M${f1(cx - r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 1 0 ${f1(cx + r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 1 0 ${f1(cx - r)} ${f1(cy)}Z`;
const circlePts = (cx, cy, r, n = 36) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const centroid = (pts) => { let x = 0, y = 0; for (const p of pts) { x += p[0]; y += p[1]; } return [x / pts.length, y / pts.length]; };
const bbox = (pts) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of pts) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
function pip(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function clipHalf(poly, nx, ny, c) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
// clip a polygon to a convex polygon (any orientation)
function clipConvex(poly, conv) {
  const area = signedArea(conv);
  let out = poly;
  for (let i = 0; i < conv.length && out.length >= 3; i++) {
    const a = conv[i], b = conv[(i + 1) % conv.length];
    let nx = b[1] - a[1], ny = -(b[0] - a[0]); // outward for area>0 in y-down? verify by sign
    if (area < 0) { nx = -nx; ny = -ny; }
    out = clipHalf(out, nx, ny, nx * a[0] + ny * a[1]);
  }
  return out;
}
function signedArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function voronoi(pts, box) {
  return pts.map((p, i) => {
    const nb = [];
    for (let j = 0; j < pts.length; j++) if (j !== i) nb.push([(pts[j][0] - p[0]) ** 2 + (pts[j][1] - p[1]) ** 2, j]);
    nb.sort((a, b) => a[0] - b[0]);
    let poly = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
    for (const [, j] of nb.slice(0, 18)) {
      const q = pts[j], nx = q[0] - p[0], ny = q[1] - p[1];
      poly = clipHalf(poly, nx, ny, nx * (p[0] + q[0]) / 2 + ny * (p[1] + q[1]) / 2);
      if (poly.length < 3) break;
    }
    return poly;
  }).filter((c) => c.length >= 3);
}
function jitterPts(box, s, inside, ax = 1) {
  const pts = [];
  for (let y = box[1] + s * 0.3; y < box[3] + s * 0.5; y += s)
    for (let x = box[0] + s * ax * 0.3; x < box[2] + s * ax * 0.5; x += s * ax) {
      const p = [x + R(-0.42, 0.42) * s * ax, y + R(-0.42, 0.42) * s];
      if (inside(p[0], p[1])) pts.push(p);
    }
  return pts;
}

// ---------- content (real names only; prose goes in copy slots)
const PROJECTS = [
  { name: "Memex", tag: "public" }, { name: "Hard 17", tag: "public" }, { name: "Mosswick", tag: "public" },
  { name: "Monoco" }, { name: "Lumiere" }, { name: "Flight award tracker" }, { name: "Personal AI agent" },
  { name: "Time Travel" }, { name: "Unciv controller support" },
];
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
const SECTIONS = [
  { id: "projects", label: ["PROJECTS"], tints: ["#8e9a6e", "#a3ae8a", "#7a8456", "#b2b892"], ring: ["#c9a878", "#6f7446"], emblem: "M0 -1L.87 -.5L.87 .5L0 1L-.87 .5L-.87 -.5ZM0 0L0 1M0 0L.87 -.5M0 0L-.87 -.5" },
  { id: "writing", label: ["WHAT HATH", "GOD WROUGHT"], tints: ["#8f7fb0", "#9d90b8", "#7d6f9c", "#aaa0c2"], ring: ["#c9a878", "#5e5277"], emblem: "M-1 .1L-.45 .1L-.25 -.75L.05 .85L.3 -.25L.45 .1L1 .1" },
  { id: "guestbook", label: ["GUESTBOOK"], tints: ["#c9a878", "#b8956a", "#d4b88d", "#bfa07a"], ring: ["#7a2e28", "#c9a878"], emblem: "M.85 -.95C.15 -.65 -.4 .05 -.75 .95M.85 -.95C.65 -.2 .1 .3 -.45 .35M-.75 .95L-.95 .7" },
  { id: "about", label: ["ABOUT"], tints: ["#a3ae8a", "#b5bc9c", "#909b77", "#c2c6a8"], ring: ["#dcc199", "#6f7446"], emblem: "M-1 0Q0 -.85 1 0Q0 .85 -1 0ZM.32 0A.32 .32 0 1 1 -.32 0A.32 .32 0 1 1 .32 0" },
  { id: "contact", label: ["CONTACT"], tints: ["#a49cb6", "#b3aec0", "#928aa8", "#bcb5c8"], ring: ["#c9a878", "#6c5a8e"], emblem: "M-1 -.62H1V.62H-1ZM-1 -.62L0 .18L1 -.62" },
  { id: "friends", label: ["FRIENDS"], tints: ["#9c9562", "#b0a674", "#86844f", "#bdb383"], ring: ["#e2d5b8", "#6f7446"], emblem: "M.15 0A.55 .55 0 1 1 -.95 0A.55 .55 0 1 1 .15 0M.95 0A.55 .55 0 1 1 -.15 0A.55 .55 0 1 1 .95 0" },
  { id: "colophon", label: ["COLOPHON"], tints: ["#c98f55", "#d6a46c", "#b37a47", "#dcb27e"], ring: ["#7a2e28", "#dcc199"], emblem: "M0 -1L.75 0L0 1L-.75 0ZM-.75 0H.75M0 -1V1" },
];
// positions: x,y relative to landscape field; r relative to field height (land) or width (port)
const POS = {
  land: {
    sun: [0.5, 0.34, 0.13], banner: [0.5, 0.075, 0.22, 0.075], hz: 0.6, island: [0.5, 0.17, 0.09],
    projects: [0.17, 0.42, 0.18], writing: [0.83, 0.42, 0.18], about: [0.33, 0.155, 0.1], contact: [0.67, 0.155, 0.1],
    guestbook: [0.31, 0.79, 0.11], friends: [0.69, 0.79, 0.11], colophon: [0.5, 0.895, 0.085],
  },
  port: {
    sun: [0.5, 0.125, 0.13], banner: [0.5, 0.235, 0.62, 0.05], hz: 0.55, island: [0.47, 0.3, 0.05],
    projects: [0.27, 0.40, 0.22], writing: [0.73, 0.47, 0.22], about: [0.17, 0.665, 0.13], guestbook: [0.47, 0.675, 0.13],
    contact: [0.8, 0.735, 0.13], friends: [0.27, 0.895, 0.13], colophon: [0.73, 0.895, 0.13],
  },
};

// ---------- state
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const params = new URLSearchParams(location.search);
const st = {
  W: 0, H: 0, Hf: 0, portrait: false, regions: [], hits: {}, groups: {},
  L: [0, 0], nudge: [0, 0], nudgeT: [0, 0], tilt: [0, 0],
  focus: null, hourOverride: params.has("hour") ? Number(params.get("hour")) : null,
  floorDirty: true, lastFloor: 0, lastFloorL: [0, 0], litGroup: null, Rl: 0, Rb: 0,
};

const $ = (s) => document.querySelector(s);
const win = $("#win"), scene = $("#scene"), floor = $("#floor");

// ---------- geometry build
function offsetPoly(V, d) {
  const n = V.length, area = signedArea(V), out = [];
  const norm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; let nx = -dy / L, ny = dx / L; if (area < 0) { nx = -nx; ny = -ny; } return [nx, ny]; };
  for (let i = 0; i < n; i++) {
    const p = V[(i - 1 + n) % n], c = V[i], q = V[(i + 1) % n];
    const n1 = norm(p, c), n2 = norm(c, q);
    let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
    const len = Math.min(d / Math.max(0.2, mx * n1[0] + my * n1[1]), 3 * d);
    out.push([c[0] + mx * len, c[1] + my * len]);
  }
  return out;
}
function cornerFlags(V) {
  const n = V.length;
  return V.map((c, i) => {
    const p = V[(i - 1 + n) % n], q = V[(i + 1) % n];
    const a1 = Math.atan2(c[1] - p[1], c[0] - p[0]), a2 = Math.atan2(q[1] - c[1], q[0] - c[0]);
    let d = Math.abs(a2 - a1); if (d > Math.PI) d = 2 * Math.PI - d;
    return d > 0.35;
  });
}
function bandCells(V, Wv, seg) {
  const corners = cornerFlags(V), F = [];
  for (let i = 0; i < V.length; i++) {
    const a = V[i], b = V[(i + 1) % V.length], ai = Wv[i], bi = Wv[(i + 1) % V.length];
    const n = Math.max(1, Math.ceil(dist(a, b) / 6));
    for (let k = 0; k < n; k++) F.push({ o: lerp2(a, b, k / n), i: lerp2(ai, bi, k / n), corner: k === 0 && corners[i] });
  }
  const cells = [];
  let start = 0, acc = 0, target = seg * R(0.7, 1.3);
  for (let j = 1; j <= F.length; j++) {
    const idx = j % F.length;
    acc += dist(F[j - 1].o, F[idx].o);
    if (acc >= target || F[idx].corner || j === F.length) {
      const pts = [];
      for (let k = start; k <= j; k++) pts.push(F[k % F.length].o);
      for (let k = j; k >= start; k--) pts.push(F[k % F.length].i);
      cells.push({ pts, corner: F[start].corner });
      start = j; acc = 0; target = seg * R(0.7, 1.3);
    }
  }
  return cells;
}
function arcPoly(cx, cy, r1, r2, a0, a1) {
  const n = Math.max(1, Math.ceil(((a1 - a0) * r2) / 38)), pts = [];
  for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; pts.push([cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)]); }
  for (let k = n; k >= 0; k--) { const a = a0 + ((a1 - a0) * k) / n; pts.push([cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)]); }
  return pts;
}
function wedgePoly(cx, cy, r, a0, a1) {
  const n = Math.max(2, Math.ceil(((a1 - a0) * r) / 20)), pts = [[cx, cy]];
  for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return pts;
}

function build() {
  rand = mulberry32(25);
  const vw = innerWidth, vh = innerHeight;
  const portrait = vw / vh < 0.85;
  const W = vw, H = Math.round(vh * (portrait ? 0.875 : 0.84));
  Object.assign(st, { W, H, Hf: vh - H, portrait });
  const u = Math.min(W, H);
  const lw = portrait ? 3.3 : clamp(u / 140, 3.6, 6.5);
  const b = portrait ? 13 : clamp(u * 0.034, 18, 34);
  st.lw = lw;

  // outer outline (clockwise on screen)
  let outer;
  if (!portrait) outer = [[0, 0], [W, 0], [W, H], [0, H]];
  else {
    const m = 8, y0 = 8, s = W - 2 * m, rho = 0.74 * s, h = Math.sqrt(rho * rho - (rho - s / 2) ** 2), ys = y0 + h;
    const cL = [m + rho, ys], aApex = Math.atan2(-h, s / 2 - rho);
    const arc = [];
    const N = 22;
    for (let k = 1; k < N; k++) { const a = -Math.PI + ((aApex + Math.PI) * k) / N; arc.push([cL[0] + rho * Math.cos(a), cL[1] + rho * Math.sin(a)]); }
    const apex = [W / 2, ys - h];
    outer = [[m, H], [m, ys], ...arc, apex, ...arc.slice().reverse().map((p) => [W - p[0], p[1]]), [W - m, ys], [W - m, H]];
  }
  const inner = offsetPoly(outer, b);
  st.outer = outer;
  const fb = bbox(inner);
  const qh = portrait ? clamp(H * 0.2, 140, 180) : clamp(H * 0.13, 70, 112);
  const Fx0 = fb[0], Fx1 = fb[2], Fy0 = fb[1], Fy1 = fb[3] - qh, Fw = Fx1 - Fx0, Fh = Fy1 - Fy0;
  const X = (t) => Fx0 + t * Fw, Y = (t) => Fy0 + t * Fh;
  const pos = portrait ? POS.port : POS.land;
  const rr = (v) => (portrait ? v * Fw : v * Fh);

  const regions = [];
  const add = (rg) => { regions.push(rg); return rg; };

  // --- sky: rays around the sun roundel
  const [sxr, syr, srr] = pos.sun;
  const sx = X(sxr), sy = Y(syr), sr = rr(srr);
  {
    const N = portrait ? 18 : 26, step = (2 * Math.PI) / N, off = R(0, step);
    const angs = Array.from({ length: N }, (_, j) => off + j * step + R(-0.2, 0.2) * step);
    const rmax = Math.max(...outer.map((p) => dist(p, [sx, sy]))) + 20;
    const stops = ["#e8c58c", "#ead9b6", "#dcd6be", "#c6c2c4", "#ada5be", "#9a90b0"];
    const cells = [];
    for (let j = 0; j < N; j++) {
      const a0 = angs[j], a1 = j + 1 < N ? angs[j + 1] : angs[0] + 2 * Math.PI;
      let r = sr * 0.98;
      while (r < rmax) {
        const r2 = r * R(1.26, 1.5) + R(10, 22);
        let pts = clipConvex(arcPoly(sx, sy, r, r2, a0, a1), inner);
        if (pts.length >= 3) {
          const t = clamp(((r + r2) / 2 - sr) / (Math.min(rmax, Math.max(W, H) * 0.75) - sr), 0, 1);
          let c = stops[clamp(Math.round(t * (stops.length - 1) + R(-0.8, 0.8)), 0, stops.length - 1)];
          if (rand() < 0.08) c = "#b3ba9c";
          cells.push({ pts, fill: vary(c, 0.05) });
        }
        r = r2;
      }
    }
    add({ id: "sky", clipPts: inner, cells, outline: null });
  }

  // --- far hills
  const hz = Y(pos.hz);
  {
    const ph = R(0, 6);
    const f = (x) => Y(pos.hz - 0.1) + Math.sin((x - Fx0) / Fw * 5.2 + ph) * Fh * 0.04 + Math.sin((x - Fx0) / Fw * 11 + 2) * Fh * 0.015;
    const pts = [];
    for (let x = Fx0 - 4; x <= Fx1 + 4; x += 10) pts.push([x, f(x)]);
    pts.push([Fx1 + 4, hz + 8], [Fx0 - 4, hz + 8]);
    add(voronoiRegion("farhills", pts, portrait ? 34 : 44, ["#8f8ea2", "#9d9cab", "#a3a693", "#8a8f80", "#9a95a6"], 1.7));
  }
  // --- water: leaded horizontal strips
  {
    const cells = [], y1 = Fy1 + 4;
    let y = hz;
    while (y < y1) {
      const hgt = R(9, 16) * (1 + ((y - hz) / (y1 - hz)) * 0.9) * (portrait ? 0.85 : 1);
      const sk = R(-7, 7);
      let x = Fx0 - 30;
      while (x < Fx1 + 10) {
        const w = R(50, 170) * (portrait ? 0.7 : 1);
        const c = rand() < 0.1 ? "#d9d1b8" : pick(["#9aa5a0", "#8f97a3", "#a6aa9c", "#8d88a6", "#98a092"]);
        cells.push({ pts: [[x, y], [x + w, y], [x + w + sk, y + hgt], [x + sk, y + hgt]], fill: vary(c, 0.05) });
        x += w;
      }
      y += hgt;
    }
    add({ id: "water", clipPts: [[Fx0, hz], [Fx1, hz], [Fx1, Fy1 + 4], [Fx0, Fy1 + 4]], cells, outline: null });
  }
  // --- island with one tree
  {
    const [ixr, iwr, ihr] = pos.island;
    const ix = X(ixr), iw = Fw * iwr, ih = Fh * ihr, by = hz + Fh * 0.03;
    const pts = [];
    for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push([ix - iw / 2 + t * iw, by - ih * Math.sin(Math.PI * t) ** 0.7 * (1 + 0.1 * Math.sin(9 * t))]); }
    pts.push([ix + iw * 0.3, by + Fh * 0.012], [ix - iw * 0.3, by + Fh * 0.012]);
    add(voronoiRegion("island", pts, Math.max(14, iw / 5), ["#a68456", "#b89466", "#8f7d4f", "#9a8a5a"], 1));
    // a cypress: a pointed leaf shape in three leaded pieces, on a short trunk
    const th = ih * 1.5, tw = ih * 0.36, tx = ix + iw * 0.2, tb = by - ih * 0.55, tt = tb - th;
    const trunk = [[tx - tw * 0.12, tb - th * 0.1], [tx + tw * 0.12, tb - th * 0.1], [tx + tw * 0.12, tb + ih * 0.2], [tx - tw * 0.12, tb + ih * 0.2]];
    add({ id: "trunk", clipPts: trunk, cells: [{ pts: trunk, fill: "#6d5634" }], outline: null });
    const side = (sg) => { const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([tx + sg * tw * Math.sin(Math.PI * t ** 0.8) , tt + t * th]); } return pts; };
    const L = side(-1), Rr = side(1), leaf = [...L, ...Rr.slice().reverse()];
    const midY = tt + th * 0.62;
    add({ id: "tree", clipPts: leaf, outline: P(leaf), ow: 1.1, cells: [
      { pts: [[tx, tt], [tx + tw * 1.2, tt + th * 0.5], [tx, midY]], fill: vary("#56633f") },
      { pts: [[tx, tt], [tx, midY], [tx - tw * 1.2, tt + th * 0.5]], fill: vary("#3f4c31") },
      { pts: [[tx - tw * 1.2, tt + th * 0.5], [tx, midY], [tx + tw * 1.2, tt + th * 0.5], [tx + tw * 1.2, tt + th * 1.1], [tx - tw * 1.2, tt + th * 1.1]], fill: vary("#46553a") },
    ] });
  }
  // --- near hills, rising at both edges
  {
    const span = portrait ? 0.62 : 0.5;
    const fl = (x) => { const t = clamp((x - Fx0) / (Fw * span), 0, 1); return Y(portrait ? 0.6 : 0.66) + (Y(1.06) - Y(0.66)) * t ** 1.6 + Math.sin(t * 7) * 4; };
    const pl = [];
    for (let x = Fx0 - 4; x <= Fx0 + Fw * span; x += 10) pl.push([x, fl(x)]);
    pl.push([Fx0 + Fw * span, Fy1 + 6], [Fx0 - 4, Fy1 + 6]);
    const nearC = ["#6f7446", "#7d7f4d", "#5f6a3c", "#88875a", "#4c5a35", "#6a7748"];
    const left = voronoiRegion("hillL", pl, portrait ? 30 : 40, nearC, 1.4);
    left.cells.forEach((c) => { if (rand() < 0.07) c.fill = vary("#a3ae8a"); });
    add(left);
    const span2 = portrait ? 0.6 : 0.46;
    const fr = (x) => { const t = clamp((Fx1 - x) / (Fw * span2), 0, 1); return Y(portrait ? 0.64 : 0.72) + (Y(1.06) - Y(0.72)) * t ** 1.4 + Math.sin(t * 9 + 1) * 4; };
    const pr = [];
    for (let x = Fx1 - Fw * span2; x <= Fx1 + 4; x += 10) pr.push([x, fr(x)]);
    pr.push([Fx1 + 4, Fy1 + 6], [Fx1 - Fw * span2, Fy1 + 6]);
    const right = voronoiRegion("hillR", pr, portrait ? 30 : 40, ["#5d6a3e", "#6f7446", "#4f5d37", "#7b7a4a", "#3f4c31"], 1.4);
    right.cells.forEach((c) => { if (rand() < 0.05) c.fill = vary("#7a2e28", 0.04); }); // a little oxblood
    add(right);
  }

  // --- sun roundel
  {
    const ring = [], n = portrait ? 12 : 18;
    for (let k = 0; k < n; k++) ring.push({ pts: arcPoly(sx, sy, sr * 0.78, sr * 1.01, (k / n) * 2 * Math.PI, ((k + 1) / n) * 2 * Math.PI), fill: vary(k % 2 ? "#d39a55" : "#e6c189", 0.04) });
    add({ id: "sunring", clipPts: circlePts(sx, sy, sr), cells: ring, outline: circleD(sx, sy, sr), ow: 1.8, group: "sun" });
    const wd = [];
    for (let k = 0; k < 8; k++) wd.push({ pts: wedgePoly(sx, sy, sr * 0.8, (k / 8) * 2 * Math.PI, ((k + 1) / 8) * 2 * Math.PI), fill: vary(pick(["#ecc98c", "#e2b674", "#efd39e"]), 0.04) });
    add({ id: "sunwedge", clipPts: circlePts(sx, sy, sr * 0.78), cells: wd, outline: circleD(sx, sy, sr * 0.78), ow: 1.1, group: "sun" });
    add({ id: "suncore", clipPts: circlePts(sx, sy, sr * 0.3), cells: [{ pts: circlePts(sx, sy, sr * 0.3), fill: "#f3dfb0" }], outline: circleD(sx, sy, sr * 0.3), ow: 1, group: "sun" });
    st.hits.sun = { cx: sx, cy: sy, r: sr, kind: "sun" };
  }

  // --- name banner
  {
    const [bxr, byr, bwr, bhr] = pos.banner;
    const bw = Fw * bwr, bh = Fh * bhr, bx = X(bxr), by = Y(byr), x0 = bx - bw / 2, x1 = bx + bw / 2, y0 = by - bh / 2;
    const tl = [[x0 + 2, y0 + bh * 0.3], [x0 - bh * 0.8, y0 + bh * 0.3], [x0 - bh * 0.45, y0 + bh * 0.8], [x0 - bh * 0.8, y0 + bh * 1.3], [x0 + 2, y0 + bh * 1.3]];
    const tr = tl.map((p) => [2 * bx - p[0], p[1]]).reverse();
    add({ id: "tailL", clipPts: tl, cells: [{ pts: tl, fill: "#a68456" }], outline: P(tl), ow: 1 });
    add({ id: "tailR", clipPts: tr, cells: [{ pts: tr, fill: "#a68456" }], outline: P(tr), ow: 1 });
    const cut1 = x0 + bw * 0.12, cut2 = x1 - bw * 0.12;
    const rect = [[x0, y0], [x1, y0], [x1, y0 + bh], [x0, y0 + bh]];
    add({ id: "banner", clipPts: rect, outline: P(rect), ow: 1.4, cells: [
      { pts: [[x0, y0], [cut1, y0], [cut1, y0 + bh], [x0, y0 + bh]], fill: "#dcc9a2" },
      { pts: [[cut1, y0], [cut2, y0], [cut2, y0 + bh], [cut1, y0 + bh]], fill: "#ece3cc" },
      { pts: [[cut2, y0], [x1, y0], [x1, y0 + bh], [cut2, y0 + bh]], fill: "#dcc9a2" },
    ] });
    st.banner = { bx, by, bw, bh };
  }

  // --- medallions
  for (const sec of SECTIONS) {
    const [mxr, myr, mrr] = pos[sec.id];
    const cx = X(mxr), cy = Y(myr), r = rr(mrr), ri = r * 0.84;
    const fs = clamp(r * 0.13, 9.5, 15);
    const bandH = sec.label.length * fs * 1.35 + fs * 0.95;
    const ring = [], n = r > 70 ? 16 : 12;
    for (let k = 0; k < n; k++) ring.push({ pts: arcPoly(cx, cy, ri, r * 1.01, (k / n) * 2 * Math.PI + 0.1, ((k + 1) / n) * 2 * Math.PI + 0.1), fill: vary(sec.ring[k % 2], 0.05) });
    add({ id: "ring-" + sec.id, clipPts: circlePts(cx, cy, r), cells: ring, outline: circleD(cx, cy, r), ow: 1.9, group: sec.id });
    const wd = [], nt = r > 70 ? 6 : 4, nb = r > 70 ? 5 : 3;
    for (let k = 0; k < nt; k++) wd.push({ pts: wedgePoly(cx, cy, ri * 1.02, Math.PI + (k / nt) * Math.PI, Math.PI + ((k + 1) / nt) * Math.PI), fill: vary(sec.tints[k % sec.tints.length], 0.06) });
    for (let k = 0; k < nb; k++) wd.push({ pts: wedgePoly(cx, cy, ri * 1.02, (k / nb) * Math.PI, ((k + 1) / nb) * Math.PI), fill: vary(sec.tints[(k + 2) % sec.tints.length], 0.06) });
    add({ id: "disc-" + sec.id, clipPts: circlePts(cx, cy, ri), cells: wd, outline: circleD(cx, cy, ri), ow: 1.1, group: sec.id });
    const band = [[cx - ri, cy - bandH / 2], [cx + ri, cy - bandH / 2], [cx + ri, cy + bandH / 2], [cx - ri, cy + bandH / 2]];
    add({ id: "band-" + sec.id, clipPts: circlePts(cx, cy, ri), cells: [{ pts: band, fill: vary("#ece3cc", 0.02) }], outline: null, bandLines: true, group: sec.id });
    st.hits[sec.id] = { cx, cy, r, ri, fs, bandH, sec, kind: "section" };
  }

  // --- quarry lattice of projects
  {
    const rows = portrait ? 3 : 1, cols = portrait ? 3 : 9;
    const qx0 = Fx0, qx1 = Fx1, qy0 = Fy1, qy1 = fb[3];
    const dw = (qx1 - qx0) / cols, dh = (qy1 - qy0) / rows;
    const fills = [], diamonds = [];
    for (let rI = 0; rI < rows; rI++) {
      const y0 = qy0 + rI * dh, yc = y0 + dh / 2;
      for (let c = 0; c <= cols; c++) {
        const col = (c + rI) % 2 ? "#7d8456" : "#a3ae8a";
        fills.push({ pts: [[qx0 + (c - 0.5) * dw, y0], [qx0 + (c + 0.5) * dw, y0], [qx0 + c * dw, yc]], fill: vary(col, 0.05) });
        fills.push({ pts: [[qx0 + (c - 0.5) * dw, y0 + dh], [qx0 + (c + 0.5) * dw, y0 + dh], [qx0 + c * dw, yc]], fill: vary(col === "#7d8456" ? "#a3ae8a" : "#7d8456", 0.05) });
      }
      for (let c = 0; c < cols; c++) {
        const i = rI * cols + c, cx = qx0 + (c + 0.5) * dw;
        const pts = [[cx, y0], [cx + dw / 2, yc], [cx, y0 + dh], [cx - dw / 2, yc]];
        diamonds.push({ pts, fill: vary(i % 2 ? "#e6dcc2" : "#dccfb0", 0.03), group: "q" + i });
        st.hits["q" + i] = { cx, cy: yc, r: Math.min(dw, dh) / 2, dw, dh, pts, project: PROJECTS[i], kind: "project", index: i };
      }
    }
    const rect = [[qx0, qy0], [qx1, qy0], [qx1, qy1], [qx0, qy1]];
    add({ id: "qfill", clipPts: rect, cells: fills, outline: P(rect), ow: 1.3 });
    add({ id: "quarries", clipPts: rect, cells: diamonds, outline: null });
  }

  // --- border band
  {
    const cells = bandCells(outer, inner, b * (portrait ? 2.4 : 2.8));
    const cyc = ["#6f7446", "#a3ae8a", "#c9a878", "#8f7fb0", "#a3ae8a", "#dcc199"];
    add({ id: "border", clipPts: outer, cells: cells.map((c, i) => ({ pts: c.pts, fill: vary(c.corner ? "#7a2e28" : cyc[i % cyc.length], 0.05) })), outline: P(inner), ow: 1.3 });
  }

  st.regions = regions;
  render(inner, b);
}

function voronoiRegion(id, poly, spacing, colors, ax) {
  const bb = bbox(poly);
  let pts = jitterPts(bb, spacing, (x, y) => pip(x, y, poly), ax);
  if (pts.length < 2) pts = [centroid(poly), [centroid(poly)[0] + 3, centroid(poly)[1] + 2]];
  const cells = voronoi(pts, [bb[0] - 8, bb[1] - 8, bb[2] + 8, bb[3] + 8]).map((c) => ({ pts: c, fill: vary(pick(colors), 0.06) }));
  return { id, clipPts: poly, cells, outline: P(poly), ow: 1.25, joints: true };
}

// ---------- render
function jointsD(cells, r) {
  const m = new Map();
  for (const c of cells) for (const p of c.pts) { const k = Math.round(p[0] / 2) + "," + Math.round(p[1] / 2); const e = m.get(k); if (e) e.n++; else m.set(k, { p, n: 1 }); }
  let d = "";
  for (const { p, n } of m.values()) if (n >= 3) d += `M${f1(p[0] - r)} ${f1(p[1])}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
  return d;
}

function render(inner, b) {
  const { W, H, lw, regions } = st;
  const bevOff = -lw * 0.24;
  let defs = "", body = "";
  defs += `<clipPath id="cp-win"><path d="${P(st.outer)}"/></clipPath>`;
  let openGroup = null;
  for (const rg of regions) {
    defs += `<clipPath id="cp-${rg.id}"><path d="${P(rg.clipPts)}"/></clipPath>`;
    if (rg.group !== openGroup) {
      if (openGroup) body += "</g>";
      if (rg.group) body += `<g class="grp" data-g="${rg.group}">`;
      openGroup = rg.group || null;
    }
    let s = `<g clip-path="url(#cp-${rg.id})">`;
    for (const c of rg.cells) s += `<path d="${P(c.pts)}" fill="${c.fill}"/>`;
    const ld = rg.cells.map((c) => P(c.pts)).join("");
    const w = rg.bandLines ? lw * 1.1 : lw;
    s += `<path class="lead" d="${ld}" stroke-width="${f1(w)}"/>`;
    s += `<path class="bev" d="${ld}" stroke-width="${f1(lw * 0.3)}" transform="translate(${f1(bevOff)} ${f1(bevOff)})"/>`;
    if (rg.joints) s += `<path class="joint" d="${jointsD(rg.cells, lw * 0.62)}"/>`;
    s += "</g>";
    if (rg.outline) {
      const ow = lw * (rg.ow || 1.3);
      s += `<path class="lead" d="${rg.outline}" stroke-width="${f1(ow)}"/><path class="bev" d="${rg.outline}" stroke-width="${f1(lw * 0.32)}" transform="translate(${f1(bevOff)} ${f1(bevOff)})"/>`;
    }
    body += s;
  }
  if (openGroup) body += "</g>";
  body += `<path class="lead" d="${P(st.outer)}" stroke-width="${f1(lw * 2.6)}"/>`;
  $("#glassWrap").innerHTML = `<svg id="glass" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><g clip-path="url(#cp-win)">${body}</g></svg>`;

  // top layer: wall, frame, grisaille paint, hit targets
  let top = `<defs>
    <filter id="paintf" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.3"/></filter>
    <filter id="mattef" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="1.8"/></filter>
    <linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2d25"/><stop offset="1" stop-color="#23241e"/></linearGradient>
    <clipPath id="sunclip"><path d="${circleD(st.hits.sun.cx, st.hits.sun.cy, st.hits.sun.r * 0.78)}"/></clipPath>
  </defs>`;
  if (st.portrait) top += `<path d="M0 0H${W}V${H}H0Z${P(st.outer)}" fill-rule="evenodd" fill="url(#wallg)"/>`;
  top += `<path d="${P(st.outer)}" fill="none" stroke="#151912" stroke-width="${f1(lw * 1.6)}"/><path d="${P(st.outer)}" fill="none" stroke="rgba(236,227,204,0.14)" stroke-width="1" transform="translate(-1.5 -1.5)"/>`;
  // night crescent over the sun
  const sh = st.hits.sun;
  top += `<g id="moon" clip-path="url(#sunclip)" style="display:none"><circle cx="${f1(sh.cx + sh.r * 0.34)}" cy="${f1(sh.cy - sh.r * 0.18)}" r="${f1(sh.r * 0.72)}" fill="rgba(30,34,30,0.62)"/></g>`;
  // painted labels
  const paint = (x, y, txt, fs, cls = "paint") =>
    `<text class="matte" x="${f1(x)}" y="${f1(y)}" font-size="${f1(fs)}" stroke-width="${f1(fs * 0.5)}" filter="url(#mattef)">${txt}</text><text class="${cls}" x="${f1(x)}" y="${f1(y)}" font-size="${f1(fs)}" filter="url(#paintf)">${txt}</text>`;
  const bn = st.banner;
  top += paint(bn.bx, bn.by + 1, "BEN RATKEY", clamp(bn.bh * 0.42, 10, 20));
  for (const sec of SECTIONS) {
    const h = st.hits[sec.id];
    const lh = h.fs * 1.35, y0 = h.cy - ((sec.label.length - 1) * lh) / 2;
    sec.label.forEach((ln, i) => { top += paint(h.cx, y0 + i * lh + 0.5, ln, h.fs); });
    const capTop = h.ri - h.bandH / 2, es = Math.min(capTop * 0.3, h.ri * 0.26), ey = h.cy - h.bandH / 2 - capTop * 0.5;
    top += `<g filter="url(#paintf)"><path class="emblem" d="${sec.emblem}" transform="translate(${f1(h.cx)} ${f1(ey)}) scale(${f1(es)})" stroke-width="${(2.3 / es).toFixed(3)}"/></g>`;
  }
  for (let i = 0; i < PROJECTS.length; i++) {
    const h = st.hits["q" + i];
    const lines = wrap(PROJECTS[i].name, st.portrait ? 12 : 13);
    const fs = clamp(Math.min(h.dw * 0.085, h.dh * 0.19), 8.5, 12.5), lh = fs * 1.15;
    lines.forEach((ln, k) => { top += `<text class="qtext" x="${f1(h.cx)}" y="${f1(h.cy + (k - (lines.length - 1) / 2) * lh)}" font-size="${f1(fs)}" filter="url(#paintf)">${ln}</text>`; });
  }
  // hits
  for (const [id, h] of Object.entries(st.hits)) {
    const label = h.kind === "project" ? h.project.name : h.kind === "sun" ? "The light" : h.sec.label.join(" ");
    const shape = h.kind === "project" ? `<path class="hitshape" d="${P(h.pts)}"/>` : `<circle class="hitshape" cx="${f1(h.cx)}" cy="${f1(h.cy)}" r="${f1(h.r)}"/>`;
    top += `<a href="#${id}" data-id="${id}" aria-label="${label}">${shape}</a>`;
  }
  $("#topWrap").innerHTML = `<svg id="top" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${top}</svg>`;

  // glows
  let gl = "";
  for (const [id, h] of Object.entries(st.hits)) {
    const gr = h.r * (h.kind === "project" ? 1.4 : 1.7);
    gl += `<div class="glow" data-g="${id}" style="left:${f1(h.cx - gr)}px;top:${f1(h.cy - gr)}px;width:${f1(gr * 2)}px;height:${f1(gr * 2)}px"></div>`;
  }
  $("#glows").innerHTML = gl;

  // sizes
  win.style.width = W + "px";
  win.style.height = H + "px";
  floor.style.top = H + "px";
  floor.style.height = st.Hf + "px";
  st.Rl = Math.max(W, H) * 1.15;
  st.Rb = Math.max(W, H) * 0.42;
  const spot = $(".spot"), spot2 = $(".spot2");
  spot.style.width = spot.style.height = st.Rl * 2 + "px";
  spot2.style.width = spot2.style.height = st.Rb * 2 + "px";

  bakeTexture();
  setupFloorCanvas();
  wireHits();
  updateHourColors();
  st.L = naturalLight(performance.now());
  applyLight();
  st.floorDirty = true;
  drawFloor();
}

function wrap(name, max) {
  const words = name.split(" "), lines = [];
  let cur = "";
  for (const w of words) { if (cur && (cur + " " + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; }
  if (cur) lines.push(cur);
  return lines;
}

// ---------- glass texture: seeds, streaks, uneven thickness (baked once)
function bakeTexture() {
  const cv = $("#tex"), { W, H } = st;
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, W, H);
  const r2 = mulberry32(77), RR = (a, b) => a + r2() * (b - a);
  // uneven thickness: soft blobs
  for (let i = 0; i < (W * H) / 9000; i++) {
    const x = RR(0, W), y = RR(0, H), rad = RR(30, 160), light = r2() < 0.5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, light ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.13)"); g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // faint streaks (drawn glass)
  ctx.lineCap = "round";
  for (let i = 0; i < (W * H) / 2400; i++) {
    const x = RR(0, W), y = RR(0, H), len = RR(30, 220), a = RR(-0.25, 0.25) + (r2() < 0.3 ? Math.PI / 2 : 0);
    ctx.strokeStyle = r2() < 0.55 ? `rgba(255,255,255,${RR(0.05, 0.13)})` : `rgba(0,0,0,${RR(0.04, 0.1)})`;
    ctx.lineWidth = RR(0.5, 2.2);
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len / 2 + RR(-6, 6), y + Math.sin(a) * len / 2 + RR(-6, 6), x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  // seeds / bubbles with uneven density
  const p1 = RR(0, 6), p2 = RR(0, 6);
  const dens = (x, y) => Math.max(0, Math.sin(x * 0.007 + p1) * Math.sin(y * 0.009 + p2) + Math.sin((x + y) * 0.013)) ** 2 * 0.5;
  const N = (W * H) / 70;
  for (let i = 0; i < N; i++) {
    const x = RR(0, W), y = RR(0, H);
    if (r2() > dens(x, y) + 0.04) continue;
    const r = RR(0.5, 2.4), e = RR(1, 2.4), rot = RR(-0.4, 0.4);
    ctx.beginPath(); ctx.ellipse(x, y, r * e, r, rot, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(20,20,20,0.22)"; ctx.fill();
    ctx.lineWidth = 0.6; ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - r * 0.4, y - r * 0.4, Math.max(0.35, r * 0.3), 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fill();
  }
  // fine grain
  const img = ctx.getImageData(0, 0, cv.width, cv.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r2() - 0.5) * 22; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

// ---------- light
const KEYS = [ // hour, light colour, ambient (multiplier behind glass), bloom alpha
  [0, "#a39ac6", "#2d2b36", 0.16], [5, "#ad9fc2", "#34313b", 0.18], [6.5, "#f3bd86", "#4a4135", 0.3],
  [9, "#fff0d6", "#5d584a", 0.38], [13, "#fff8ea", "#65604f", 0.4], [17, "#ffdba4", "#5c4f3c", 0.38],
  [19, "#eda877", "#43383a", 0.3], [20.5, "#ab9fc4", "#2f2c35", 0.18], [24, "#a39ac6", "#2d2b36", 0.16],
];
function hourNow() {
  if (st.hourOverride != null && !Number.isNaN(st.hourOverride)) return ((st.hourOverride % 24) + 24) % 24;
  const d = new Date(); return d.getHours() + d.getMinutes() / 60;
}
function updateHourColors() {
  const h = hourNow();
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const [h0, c0, a0, b0] = KEYS[i], [h1, c1, a1, b1] = KEYS[i + 1];
  const t = clamp((h - h0) / (h1 - h0), 0, 1);
  const lc = mix(c0, c1, t), amb = mix(a0, a1, t), ba = b0 + (b1 - b0) * t;
  const s = win.style;
  s.setProperty("--lc", lc); s.setProperty("--amb", amb); s.setProperty("--lm", mix(lc, amb, 0.42));
  const [r, g, bl] = hexToRgb(lc); s.setProperty("--lb", `rgba(${r},${g},${bl},${ba.toFixed(2)})`);
  st.lightColor = lc; st.intensity = 0.45 + ba * 1.3;
  const night = h < 5.8 || h > 20.2;
  const moon = document.getElementById("moon"); if (moon) moon.style.display = night ? "" : "none";
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  $("#clock").textContent = `light · ${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${hh < 12 ? "am" : "pm"}${st.hourOverride != null ? " (set)" : ""}`;
}
function lightPath(h) {
  const { W, H } = st;
  if (h >= 6 && h <= 20) { const t = (h - 6) / 14; return [W * (0.12 + 0.76 * t), H * (0.56 - 0.42 * Math.sin(Math.PI * t))]; }
  const t = ((h - 20 + 24) % 24) / 10; return [W * (0.86 - 0.72 * t), H * (0.52 - 0.3 * Math.sin(Math.PI * t))];
}
function naturalLight(now) {
  const p = lightPath(hourNow());
  if (reduced) return p;
  const t = now / 1000;
  return [p[0] + st.W * 0.06 * Math.sin(t / 53) + st.nudge[0] + st.tilt[0], p[1] + st.H * 0.05 * Math.sin(t / 71 + 1) + st.nudge[1] + st.tilt[1]];
}
function applyLight() {
  const [x, y] = st.L;
  $(".spot").style.transform = `translate3d(${(x - st.Rl).toFixed(1)}px,${(y - st.Rl).toFixed(1)}px,0)`;
  $(".spot2").style.transform = `translate3d(${(x - st.Rb).toFixed(1)}px,${(y - st.Rb).toFixed(1)}px,0)`;
}

// ---------- floor: blurred projection of the panes
let fctx, fscale = 0.5;
function setupFloorCanvas() {
  const cv = $("#pools");
  cv.width = Math.max(1, Math.round(st.W * fscale)); cv.height = Math.max(1, Math.round(st.Hf * fscale));
  fctx = cv.getContext("2d");
}
function drawFloor() {
  if (!fctx || st.Hf < 10) return;
  const { W, H, Hf } = st, [Lx, Ly] = st.L;
  const ctx = fctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(fscale, 0, 0, fscale, 0, 0);
  const k = 0.75 + 0.5 * (Ly / H);
  const proj = (x, y) => {
    const dep = 1 - y / H;
    return [W / 2 + (x - W / 2) * (1.02 + 0.5 * dep) - (Lx - W / 2) * dep * 0.32, Hf * (0.06 + 1.1 * dep * k)];
  };
  const far = Math.max(W, H) * 0.55;
  const lit = st.litGroup;
  const path = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = proj(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); };
  for (const rg of st.regions) {
    ctx.save();
    path(rg.clipPts); ctx.clip();
    for (const c of rg.cells) {
      const ce = centroid(c.pts);
      let bgt = Math.exp(-((dist(ce, st.L) / far) ** 2));
      if (lit && (rg.group === lit || c.group === lit)) bgt = Math.max(bgt, 0.95);
      ctx.globalAlpha = clamp(st.intensity * (0.12 + 0.88 * bgt) * 0.95, 0, 1);
      ctx.fillStyle = c.fill;
      path(c.pts); ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 0.55; ctx.strokeStyle = "#000"; ctx.lineWidth = 2;
  for (const rg of st.regions) { if (rg.id === "sky" || rg.id === "border") { for (const c of rg.cells) { path(c.pts); ctx.stroke(); } } }
  ctx.globalAlpha = 1;
}

// ---------- interaction
const card = $("#card");
function glowsFor(id) {
  const ids = [id];
  if (id === "projects") PROJECTS.forEach((_, i) => ids.push("q" + i));
  return ids;
}
function setGlow(ids, cls, on) {
  document.querySelectorAll(".glow").forEach((g) => { if (ids.includes(g.dataset.g)) g.classList.toggle(cls, on); else if (cls === "on" && on) g.classList.remove("on"); });
}
function wireHits() {
  document.querySelectorAll("#top a").forEach((a) => {
    const id = a.dataset.id;
    a.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); focusOn(id); });
    a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") setGlow([id], "hover", true); });
    a.addEventListener("pointerleave", () => setGlow([id], "hover", false));
  });
}
function focusOn(id) {
  const h = st.hits[id]; if (!h) return;
  st.focus = { id, cx: h.cx, cy: h.cy };
  st.litGroup = h.kind === "project" ? "q" + h.index : id;
  setGlow(glowsFor(id), "on", true);
  // camera glide
  const vw = innerWidth, vh = innerHeight, phone = vw <= 700;
  const right = h.cx < st.W / 2;
  const s = phone ? (h.kind === "project" ? 1.45 : 1.22) : (h.kind === "project" ? 1.5 : 1.18);
  const tX = phone ? vw / 2 : (right ? vw * 0.3 : vw * 0.7), tY = phone ? vh * 0.27 : vh * 0.46;
  const tx = clamp(tX - s * h.cx, vw - s * st.W, 0), ty = clamp(tY - s * h.cy, vh - s * (st.H + st.Hf), 0);
  scene.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s})`;
  fillCard(id, h);
  card.classList.toggle("right", right); card.classList.toggle("left", !right);
  if (card.hidden) {
    card.hidden = false;
    if (!reduced) { card.classList.add("enter"); requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove("enter"))); }
  }
  if (reduced) { st.L = [h.cx, h.cy]; applyLight(); }
  st.floorDirty = true;
  if (reduced) drawFloor();
}
function closeFocus() {
  if (!st.focus) return;
  st.focus = null; st.litGroup = null;
  setGlow([], "on", true);
  scene.style.transform = "";
  card.hidden = true;
  if (reduced) { st.L = naturalLight(0); applyLight(); }
  st.floorDirty = true;
  if (reduced) drawFloor();
}
card.querySelector(".close").addEventListener("click", closeFocus);
scene.addEventListener("click", (e) => { if (!e.target.closest("#top a")) closeFocus(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") closeFocus(); });

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function fillCard(id, h) {
  const K = $("#cardKicker"), T = $("#cardTitle"), B = $("#cardBody");
  let kicker = "", title = "", body = "";
  const slot = (t) => `<div class="copy-slot">${t}</div>`;
  if (h.kind === "project") {
    kicker = "Project · quarry " + (h.index + 1) + " of 9"; title = h.project.name;
    body = slot("One line: what it is") + (h.project.tag ? `<p class="small">Status: ${h.project.tag}</p>` : "") + `<a class="btn" href="#">Open project →</a> <button class="btn" type="button" data-go="projects" style="background:none;color:var(--forest)">All projects</button>`;
  } else if (h.kind === "sun") {
    kicker = "The light"; title = "Light behind the glass";
    const hv = hourNow();
    body = `<p class="small">The light follows the clock, drifting slowly. Scrub it to see the window at other hours.</p>
      <input type="range" id="hourR" min="0" max="23.9" step="0.1" value="${hv.toFixed(1)}" aria-label="Hour of day">
      <p class="small" id="hourL"></p><button class="btn" type="button" id="hourReset">Back to the clock</button>`;
  } else {
    const sec = h.sec; title = sec.label.join(" ").replace("WHAT HATH GOD WROUGHT", "What Hath God Wrought");
    title = title.charAt(0) + title.slice(1).toLowerCase();
    if (sec.id === "writing") title = "What Hath God Wrought";
    if (sec.id === "projects") {
      kicker = "Portfolio";
      body = slot("One line: what you make") + "<ul>" + PROJECTS.map((p, i) => `<li><button type="button" data-go="q${i}">${p.name}${p.tag ? `<span class="tag">${p.tag}</span>` : ""}</button></li>`).join("") + "</ul>";
    } else if (sec.id === "writing") {
      kicker = "Writing · the blog";
      body = slot("One line: what this blog is") + "<ul>" + POSTS.map(([t, d]) => `<li><a href="#">${t}<span class="meta">${d}</span></a></li>`).join("") + "</ul>";
    } else if (sec.id === "guestbook") {
      kicker = "Sign the glass";
      const names = JSON.parse(localStorage.getItem("r1-25-guestbook") || "[]");
      body = slot("An invitation to sign") + `<form id="gb"><input type="text" id="gbName" maxlength="40" placeholder="Your name" aria-label="Your name"><button class="btn" type="submit">Etch it</button></form>` +
        `<div class="small">Etched so far</div><div class="etched">${names.length ? names.map((n) => `<span>${esc(n)}</span>`).join("") : `<span style="opacity:.6">No one yet</span>`}</div>`;
    } else if (sec.id === "about") {
      kicker = "Who's behind the glass"; body = slot("A few lines: who you are") + slot("Optional: where you are, what you're into");
    } else if (sec.id === "contact") {
      kicker = "Get in touch";
      body = slot("How you'd like to be reached") + `<ul><li><a href="#">Email<span class="meta">address here</span></a></li><li><a href="#">GitHub<span class="meta">chronotrigger21</span></a></li></ul>`;
    } else if (sec.id === "friends") {
      kicker = "Neighbors on the web"; body = slot("Who's on the list, and why") + `<div class="chips"><span>a friend's site</span><span>a friend's site</span><span>a friend's site</span></div>`;
    } else if (sec.id === "colophon") {
      kicker = "How it's made";
      body = slot("How and why you built it") + `<ul><li><a href="#">Set in Space Grotesk<span class="meta">type</span></a></li><li><a href="#">Built with Claude Code<span class="meta">tools</span></a></li><li><a href="#">2023 Courier New site<span class="meta">archive</span></a></li><li><a href="#">Ghost blog<span class="meta">archive</span></a></li><li><a href="#">r1-25 Stained glass<span class="meta">this sketch</span></a></li></ul>`;
    }
  }
  K.textContent = kicker; T.textContent = title; B.innerHTML = body;
  B.querySelectorAll("[data-go]").forEach((el) => el.addEventListener("click", () => focusOn(el.dataset.go)));
  const gb = B.querySelector("#gb");
  if (gb) gb.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = B.querySelector("#gbName").value.trim(); if (!v) return;
    const names = JSON.parse(localStorage.getItem("r1-25-guestbook") || "[]"); names.push(v);
    localStorage.setItem("r1-25-guestbook", JSON.stringify(names.slice(-30)));
    fillCard(id, h);
  });
  const hr = B.querySelector("#hourR");
  if (hr) {
    const lab = B.querySelector("#hourL");
    const show = () => { lab.textContent = $("#clock").textContent.replace("light · ", "Showing "); };
    hr.addEventListener("input", () => { st.hourOverride = Number(hr.value); updateHourColors(); show(); st.floorDirty = true; if (reduced) drawFloor(); });
    B.querySelector("#hourReset").addEventListener("click", () => { st.hourOverride = null; updateHourColors(); hr.value = hourNow().toFixed(1); show(); st.floorDirty = true; if (reduced) drawFloor(); });
    show();
  }
}

// pointer nudge (desktop) and tilt (phone)
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || reduced) return;
  st.nudgeT = [(e.clientX / innerWidth - 0.5) * st.W * 0.3, (e.clientY / innerHeight - 0.5) * st.H * 0.22];
});
addEventListener("deviceorientation", (e) => {
  if (reduced || e.gamma == null) return;
  st.tilt = [clamp(e.gamma / 35, -1, 1) * st.W * 0.18, clamp((e.beta - 45) / 40, -1, 1) * st.H * 0.08];
});

// ---------- loop
let last = performance.now(), lastMinute = -1;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const kn = 1 - Math.exp(-dt / 0.9);
  st.nudge[0] += (st.nudgeT[0] - st.nudge[0]) * kn; st.nudge[1] += (st.nudgeT[1] - st.nudge[1]) * kn;
  const T = st.focus ? [st.focus.cx + Math.sin(now / 4000) * 6, st.focus.cy + Math.cos(now / 5200) * 5] : naturalLight(now);
  const k = 1 - Math.exp(-dt / (st.focus ? 0.45 : 1.1));
  st.L[0] += (T[0] - st.L[0]) * k; st.L[1] += (T[1] - st.L[1]) * k;
  applyLight();
  if (now - st.lastFloor > 70 && (st.floorDirty || dist(st.L, st.lastFloorL) > 0.6)) {
    drawFloor(); st.lastFloor = now; st.lastFloorL = [...st.L]; st.floorDirty = false;
  }
  const m = new Date().getMinutes();
  if (m !== lastMinute) { lastMinute = m; updateHourColors(); }
  requestAnimationFrame(frame);
}

// ---------- boot
let lastSize = [0, 0], rt;
function maybeRebuild() {
  const w = innerWidth, h = innerHeight;
  if (w === lastSize[0] && Math.abs(h - lastSize[1]) < 140) return;
  lastSize = [w, h];
  closeFocus();
  build();
}
addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(maybeRebuild, 200); });
document.fonts.ready.then(() => {}).finally(() => {
  maybeRebuild();
  if (!reduced) requestAnimationFrame(frame);
  else setInterval(() => { updateHourColors(); }, 60000);
});
