// The papercraft vignette. One Stage = sky + isometric SVG scene + weather + UI cards.
// Geometry is built once in world space; apply(look) re-shades every facet, recasts every
// shadow from the light direction, and sets CSS variables the UI cards read.
import { hex, mix, mul, css, clamp } from "./ambience.js";

const NS = "http://www.w3.org/2000/svg";
const C30 = Math.cos(Math.PI / 6);
const S = 38, ZS = S * 0.85;
const P = (x, y, z) => [(x - y) * C30 * S, (x + y) * 0.5 * S - z * ZS];
const pts = (a) => a.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
const d2 = (a) => "M" + a.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") + "Z";
let UID = 0;

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function blob(cx, cy, r, seed, n = 24) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + 0.07 * Math.sin(3 * a + seed) + 0.045 * Math.sin(5 * a + seed * 2.3));
    out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return out;
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function hull(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// seeded random
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

const COL = {
  water: "#9fb1a3", waterHi: "#c3cfbf", slabSide: "#a68456", slabSide2: "#b8966a",
  t1: "#a9b38c", t2: "#929d70", t3: "#7f8b5c", kraft: "#c9a878", kraftL: "#dcc199", kraftD: "#a68456",
  wall: "#efe6d2", roof: "#7a2e28", door: "#2f3b26", glass: "#4e5446", lampOn: "#f2a654",
  path: "#e6d9bb", trunk: "#7a5a3a", leaf: ["#5f6b3c", "#6f7446", "#85915e", "#9aa577"],
  ink: "#2a2a22", boat: "#f3ecda", boatS: "#e2d5b8", smoke: "#ece5d6",
};

const TEMPLATE = `
<div class="sky"></div>
<div class="stars"></div>
<div class="sun"><i></i></div>
<div class="moon"></div>
<div class="clouds"></div>
<div class="scene-wrap"><svg class="scene" viewBox="-328 -290 656 500" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg></div>
<div class="grade"></div>
<svg class="weather" preserveAspectRatio="none" aria-hidden="true"></svg>
<div class="ui">
  <header class="card title-card">
    <div class="kicker">benratkey.com</div>
    <h1>Ben Ratkey</h1>
    <div class="copy-slot">One line: who you are</div>
    <div class="amb-line"><span class="amb-dot"></span><span class="amb-label">…</span></div>
  </header>
  <nav class="tabs" aria-label="Site">
    <button class="tab" data-sec="projects">Projects</button>
    <button class="tab" data-sec="writing">Writing</button>
    <button class="tab" data-sec="guestbook">Guestbook</button>
    <button class="tab" data-sec="about">About</button>
  </nav>
</div>`;

export class Stage {
  constructor(host, { animated = true } = {}) {
    this.host = host;
    this.animated = animated;
    this.uid = "st" + ++UID;
    host.classList.add("stage");
    host.innerHTML = TEMPLATE;
    this.q = (s) => host.querySelector(s);
    this.faces = []; this.casters = []; this.receivers = []; this.windowEls = []; this.glassEls = [];
    this.t = 0;
    this.buildSky();
    this.buildScene();
    this.buildWeather();
    this.resize();
  }

  // ---------- sky (HTML) ----------
  buildSky() {
    const stars = this.q(".stars"), r = rng(7);
    for (let i = 0; i < 34; i++) {
      const s = document.createElement("i");
      s.style.left = (r() * 100).toFixed(1) + "%";
      s.style.top = (r() * 55).toFixed(1) + "%";
      s.style.setProperty("--s", (0.5 + r() * 0.8).toFixed(2));
      stars.appendChild(s);
    }
    const clouds = this.q(".clouds");
    const cloudSvg = (w) => `<svg viewBox="0 0 200 70" width="${w}" aria-hidden="true">
      <path class="cs" transform="translate(3,4)" d="M8,66 C2,52 18,40 34,44 C38,24 64,16 80,30 C92,8 132,8 140,32 C156,22 180,30 178,48 C192,50 196,62 192,66 Z"/>
      <path class="cf" d="M8,66 C2,52 18,40 34,44 C38,24 64,16 80,30 C92,8 132,8 140,32 C156,22 180,30 178,48 C192,50 196,62 192,66 Z"/></svg>`;
    this.cloudEls = [
      [8, 14, 150, 0.9], [62, 8, 110, 0.6], [80, 26, 90, 0.75],
    ].map(([x, y, w, sp]) => {
      const d = document.createElement("div");
      d.className = "cloud";
      d.style.left = x + "%"; d.style.top = y + "%";
      d.innerHTML = cloudSvg(w);
      d._sp = sp; d._x = x;
      clouds.appendChild(d);
      return d;
    });
    // overcast deck: layered paper bands across the top
    const deck = document.createElement("div");
    deck.className = "deck";
    const wave = (y0, amp, k, ph) => {
      let s = `M0,0 L1200,0 L1200,${y0}`;
      for (let x = 1200; x >= 0; x -= 20) s += ` L${x},${(y0 + amp * Math.sin(x / k + ph) + amp * 0.5 * Math.sin(x / (k * 0.43) + ph * 2)).toFixed(1)}`;
      return s + " Z";
    };
    deck.innerHTML = `<svg viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
      <path class="d3" d="${wave(170, 12, 70, 1)}"/><path class="d2" d="${wave(120, 14, 55, 2.4)}"/><path class="d1" d="${wave(70, 10, 40, 4)}"/></svg>`;
    clouds.appendChild(deck);
  }

  // ---------- scene (SVG) ----------
  face(elm, base, n, rim = false) {
    elm.setAttribute("stroke-linejoin", "round");
    this.faces.push({ el: elm, base: hex(base), n, rim });
    return elm;
  }
  poly(parent, p3, base, n, rim) {
    return this.face(el("polygon", { points: pts(p3.map((p) => P(...p))) }, parent), base, n, rim);
  }
  prism(parent, poly, z0, z1, top, side, side2) {
    const g = el("g", {}, parent);
    const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]);
    const sides = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      let nx = b[1] - a[1], ny = -(b[0] - a[0]);
      const l = Math.hypot(nx, ny); nx /= l; ny /= l;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if ((m[0] - c[0]) * nx + (m[1] - c[1]) * ny < 0) { nx = -nx; ny = -ny; }
      if (nx + ny > -0.05) sides.push({ a, b, n: [nx, ny, 0], d: m[0] + m[1], i });
    }
    sides.sort((p, q) => p.d - q.d);
    for (const s of sides) {
      this.poly(g, [[...s.a, z1], [...s.b, z1], [...s.b, z0], [...s.a, z0]], side2 && s.i % 2 ? side2 : side, s.n);
    }
    const topEl = this.poly(g, poly.map((p) => [...p, z1]), top, [0, 0, 1], true);
    return {
      g, topEl, z0, z1,
      topScreen: poly.map((p) => P(p[0], p[1], z1)),
      pts3: [...poly.map((p) => [...p, z0]), ...poly.map((p) => [...p, z1])],
    };
  }
  receiver(parent, z, topScreen) {
    const cid = `${this.uid}-c${this.receivers.length}`;
    const cp = el("clipPath", { id: cid }, this.defs);
    el("polygon", { points: pts(topScreen) }, cp);
    const outer = el("g", { "clip-path": `url(#${cid})` }, parent);
    const g = el("g", { filter: `url(#${this.uid}-blur)` }, outer);
    const r = { z, g, paths: [] };
    this.receivers.push(r);
    return r;
  }
  ribbon(line, w) {
    const L = [], R = [];
    for (let i = 0; i < line.length; i++) {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
      const ww = w * (0.8 + 0.25 * Math.sin(i * 1.7));
      L.push([line[i][0] - dy * ww, line[i][1] + dx * ww]);
      R.push([line[i][0] + dy * ww, line[i][1] - dx * ww]);
    }
    return L.concat(R.reverse());
  }

  buildScene() {
    const svg = this.q(".scene"), u = this.uid;
    this.svg = svg;
    const defs = (this.defs = el("defs", {}, svg));
    const f = el("filter", { id: u + "-blur", x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs);
    this.blurEl = el("feGaussianBlur", { stdDeviation: 1 }, f);
    const fv = el("filter", { id: u + "-vblur", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    this.vblurEl = el("feGaussianBlur", { stdDeviation: 12 }, fv);
    const rg = el("radialGradient", { id: u + "-glow" }, defs);
    el("stop", { offset: "0%", "stop-color": "#ffd08a", "stop-opacity": 0.95 }, rg);
    el("stop", { offset: "40%", "stop-color": "#e8963c", "stop-opacity": 0.38 }, rg);
    el("stop", { offset: "100%", "stop-color": "#e8963c", "stop-opacity": 0 }, rg);
    const glow = `url(#${u}-glow)`;

    // fog band in the far back
    this.fogBands = [];
    const fogBand = (parent, y0, h, seed, speed, alpha) => {
      const per = 600, r = rng(seed);
      const ph = [r() * 6, r() * 6, r() * 6];
      const edge = (x, amp, k) => amp * (Math.sin((2 * Math.PI * x) / per + ph[k]) * 0.6 + Math.sin((2 * Math.PI * 3 * x) / per + ph[k + 1]) * 0.3 + Math.sin((2 * Math.PI * 7 * x) / per) * 0.1);
      let top = [], bot = [];
      for (let x = -1500; x <= 1500; x += 15) { top.push([x, y0 + edge(x, 10, 0)]); bot.push([x, y0 + h + edge(x, 7, 1)]); }
      const g = el("g", {}, parent);
      const p = el("path", { d: d2(top.concat(bot.reverse())), class: "fogband" }, g);
      this.fogBands.push({ g, p, speed, alpha, per });
    };
    fogBand(svg, -150, 70, 3, 5, 0.5);

    // void shadow (soft, under the floating diorama)
    this.voidG = el("g", { filter: `url(#${u}-vblur)` }, svg);
    this.voidPath = el("path", {}, this.voidG);

    // base slab: water on cardboard
    const slab = this.prism(svg, blob(0, 0, 6.0, 0.6, 40), -0.8, 0, COL.water, COL.slabSide, COL.slabSide2);
    this.slab = slab;
    this.casters.push({ z: -0.8, pts3: slab.pts3, slab: true });
    // ripples + rain rings on water
    this.ripples = [];
    for (const [x, y] of [[-4.3, 2.8], [4.4, -1.3], [-1.6, 4.7], [-4.9, -1.2], [3.6, 2.1], [0.9, 5.1]]) {
      const [sx, sy] = P(x, y, 0);
      this.ripples.push({ e: el("ellipse", { cx: sx, cy: sy, rx: 13, ry: 2.6, class: "ripple" }, svg), sx });
    }
    this.rings = [];
    const rr = rng(21);
    for (let i = 0; i < 9; i++) {
      let x, y;
      do { x = (rr() - 0.5) * 11; y = (rr() - 0.5) * 11; } while (Math.hypot(x, y) > 5.4 || Math.hypot(x + 0.4, y + 0.4) < 4.4);
      const [sx, sy] = P(x, y, 0);
      this.rings.push({ e: el("ellipse", { cx: sx, cy: sy, rx: 1, ry: 0.5, class: "ring" }, svg), ph: rr() });
    }
    this.recWater = this.receiver(svg, 0, slab.topScreen);
    fogBand(svg, -40, 60, 5, -7, 0.55);

    // hill: three card tiers
    const t1p = blob(-0.4, -0.4, 4.1, 1.3), t2p = blob(-1.0, -1.1, 2.9, 2.1), t3p = blob(-1.5, -1.6, 1.9, 3.7);
    const pathLine = [[-1.5, -0.95], [-1.25, -0.25], [-0.6, 0.45], [0.35, 1.15], [1.25, 1.95], [2.05, 2.6], [2.15, 3.2]];
    const ribbon = this.ribbon(pathLine, 0.24);
    const tiers = [
      [t1p, 0, 0.55, COL.t1, COL.kraft, COL.kraftL],
      [t2p, 0.55, 1.1, COL.t2, COL.kraftL, COL.kraft],
      [t3p, 1.1, 1.6, COL.t3, COL.kraft, COL.kraftD],
    ];
    this.tierRecs = [];
    tiers.forEach(([poly, z0, z1, top, s1, s2], i) => {
      const t = this.prism(svg, poly, z0, z1, top, s1, s2);
      this.casters.push({ z: z0, pts3: t.pts3 });
      const rec = this.receiver(svg, z1, t.topScreen);
      // path on this tier, clipped to its top
      const cid = `${u}-pc${i}`;
      const cp = el("clipPath", { id: cid }, defs);
      el("polygon", { points: pts(t.topScreen) }, cp);
      const pg = el("g", { "clip-path": `url(#${cid})` }, svg);
      this.poly(pg, ribbon.map((p) => [...p, z1 + 0.004]), COL.path, [0, 0, 1], true);
      this.tierRecs.push(rec);
      if (i === 0) {
        // lamp light pool on the lower terrace
        const [lx, ly] = P(2.7, 2.0, 0.55);
        this.pool = el("ellipse", { cx: lx, cy: ly, rx: 70, ry: 36, fill: glow, class: "glow" }, pg);
        fogBand(svg, 15, 55, 9, 9, 0.45);
      }
    });

    // props, drawn back to front
    const props = [
      { d: -3.1, f: () => this.cottage(svg) },
      { d: -1.8, f: () => this.tree(svg, -2.4, 0.6, 1.1, 1) },
      { d: -1.4, f: () => this.tree(svg, -3.25, 1.85, 0.55, 0.6) },
      { d: 3.2, f: () => this.tree(svg, 1.6, -2.4, 1.1, 0.75) },
      { d: 4.7, f: () => this.lamp(svg, 2.7, 2.0, 0.55) },
      { d: 5.0, f: () => this.dock(svg) },
      { d: 7.2, f: () => this.boat(svg) },
    ].sort((a, b) => a.d - b.d);
    props.forEach((p) => p.f());

    // smoke
    this.smoke = [];
    const [cx, cy] = P(-1.72, -1.52, 3.45);
    this.smokeG = el("g", { class: "smoke" }, svg);
    for (let i = 0; i < 6; i++) this.smoke.push({ e: el("circle", { cx, cy, r: 4 }, this.smokeG), i, cx, cy });

    // glows (screen blend)
    this.winGlows = this.windowCenters.map(([x, y]) => el("circle", { cx: x, cy: y, r: 26, fill: glow, class: "glow" }, svg));
    const [hx, hy] = P(2.7, 2.0, 2.4);
    this.lampGlow = el("circle", { cx: hx, cy: hy, r: 64, fill: glow, class: "glow" }, svg);

    // foreground fog
    fogBand(svg, 110, 85, 13, 12, 0.6);
    this.rainRect = el("rect", { x: -1600, y: -900, width: 3200, height: 1800, class: "veil" }, svg);
  }

  cottage(svg) {
    const g = el("g", {}, svg);
    const x0 = -2.1, x1 = -0.95, y0 = -2.05, y1 = -1.1, zb = 1.6, zt = 2.45, ym = (y0 + y1) / 2, zr = 3.15, o = 0.14;
    const box = this.prism(g, rect(x0, y0, x1, y1), zb, zt, COL.wall, COL.wall);
    this.casters.push({ z: zb, pts3: [...box.pts3, [x0 - o, ym, zr], [x1 + o, ym, zr]] });
    // door + windows on the south (+y) face and the east (+x) face
    this.windowCenters = [];
    const q = (pp, c, n) => this.poly(g, pp, c, n);
    q([[x0 + 0.62, y1 + 0.01, zb], [x0 + 0.88, y1 + 0.01, zb], [x0 + 0.88, y1 + 0.01, zb + 0.56], [x0 + 0.62, y1 + 0.01, zb + 0.56]], COL.door, [0, 1, 0]);
    const win = (pp, n) => {
      const e = this.poly(g, pp, COL.glass, n);
      this.windowEls.push(e);
      const c = pp.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
      const [sx, sy] = P(...c);
      el("line", { x1: sx, y1: sy - 6, x2: sx, y2: sy + 6, class: "mull" }, g);
      this.windowCenters.push([sx, sy]);
    };
    win([[x0 + 0.16, y1 + 0.01, zb + 0.3], [x0 + 0.46, y1 + 0.01, zb + 0.3], [x0 + 0.46, y1 + 0.01, zb + 0.6], [x0 + 0.16, y1 + 0.01, zb + 0.6]], [0, 1, 0]);
    win([[x1 + 0.01, y1 - 0.2, zb + 0.3], [x1 + 0.01, y1 - 0.55, zb + 0.3], [x1 + 0.01, y1 - 0.55, zb + 0.62], [x1 + 0.01, y1 - 0.2, zb + 0.62]], [1, 0, 0]);
    // gable end + roof
    const a = Math.atan2(zr - zt, ym - y0);
    this.poly(g, [[x0 - o, y0 - o, zt - 0.05], [x1 + o, y0 - o, zt - 0.05], [x1 + o, ym, zr], [x0 - o, ym, zr]], COL.roof, [0, -Math.sin(a), Math.cos(a)]);
    this.poly(g, [[x1, y0, zt], [x1, y1, zt], [x1, ym, zr]], COL.wall, [1, 0, 0]);
    // chimney straddling the ridge
    this.prism(g, rect(-1.85, -1.68, -1.6, -1.42), 2.6, 3.42, COL.kraftD, COL.kraftD, COL.kraft);
    this.poly(g, [[x0 - o, y1 + o, zt - 0.05], [x1 + o, y1 + o, zt - 0.05], [x1 + o, ym, zr], [x0 - o, ym, zr]], COL.roof, [0, Math.sin(a), Math.cos(a)], true);
    // roof card thickness along the eave
    this.poly(g, [[x0 - o, y1 + o, zt - 0.05], [x1 + o, y1 + o, zt - 0.05], [x1 + o, y1 + o, zt - 0.12], [x0 - o, y1 + o, zt - 0.12]], "#5e221d", [0, 1, 0]);
    this.poly(g, [[x1 + o, y1 + o, zt - 0.05], [x1 + o, ym, zr], [x1 + o, ym, zr - 0.07], [x1 + o, y1 + o, zt - 0.12]], "#5e221d", [1, 0, 0]);
  }

  tree(svg, x, y, zb, s) {
    const g = el("g", {}, svg);
    const tw = 0.1 * s + 0.03;
    const all = [];
    const trunk = this.prism(g, rect(x - tw, y - tw, x + tw, y + tw), zb, zb + 0.7 * s, COL.trunk, COL.trunk);
    all.push(...trunk.pts3);
    const layers = [[1.0, 0.55, 0.34], [0.78, 0.86, 0.32], [0.55, 1.16, 0.3], [0.3, 1.44, 0.26]];
    layers.forEach(([r, z, h], i) => {
      const p = blob(x, y, r * s, i * 1.9 + x, 14);
      const L = this.prism(g, p, zb + z * s, zb + (z + h) * s, COL.leaf[Math.min(3, i)], COL.leaf[Math.max(0, i - 1)]);
      all.push(...L.pts3);
    });
    this.casters.push({ z: zb, pts3: all });
  }

  lamp(svg, x, y, zb) {
    const g = el("g", {}, svg);
    const w = 0.06;
    const post = this.prism(g, rect(x - w, y - w, x + w, y + w), zb, zb + 1.7, COL.ink, COL.ink);
    const hw = 0.15, z0 = zb + 1.7, z1 = zb + 2.02;
    // glass head
    const head = [[x + hw, y - hw], [x + hw, y + hw], [x - hw, y + hw]];
    this.glassEls.push(this.poly(g, [[x - hw, y + hw, z0], [x + hw, y + hw, z0], [x + hw, y + hw, z1], [x - hw, y + hw, z1]], COL.glass, [0, 1, 0]));
    this.glassEls.push(this.poly(g, [[x + hw, y + hw, z0], [x + hw, y - hw, z0], [x + hw, y - hw, z1], [x + hw, y + hw, z1]], COL.glass, [1, 0, 0]));
    // cap
    const apex = [x, y, z1 + 0.2], c = 0.21;
    this.poly(g, [[x - c, y + c, z1], [x + c, y + c, z1], apex], COL.ink, [0, 0.7, 0.7]);
    this.poly(g, [[x + c, y + c, z1], [x + c, y - c, z1], apex], COL.ink, [0.7, 0, 0.7]);
    this.casters.push({ z: zb, pts3: [...post.pts3, [x - c, y - c, z1], [x + c, y + c, z1], [x - c, y + c, z1], [x + c, y - c, z1], apex] });
    void head;
  }

  dock(svg) {
    const g = el("g", {}, svg);
    const x0 = 1.82, x1 = 2.48, y0 = 2.55, y1 = 4.85;
    const d = this.prism(g, rect(x0, y0, x1, y1), 0.06, 0.2, COL.kraftL, COL.kraftD);
    for (let y = y0 + 0.3; y < y1; y += 0.3) {
      const a = P(x0, y, 0.2), b = P(x1, y, 0.2);
      el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "plank" }, g);
    }
    for (const [px, py] of [[x0, y1 - 0.05], [x1 - 0.1, y1 - 0.05], [x1 - 0.1, y0 + 1.1]]) {
      this.prism(g, rect(px, py - 0.1, px + 0.1, py), 0, 0.42, COL.kraftD, COL.kraftD, COL.trunk);
    }
    this.casters.push({ z: 0.06, pts3: d.pts3 });
  }

  boat(svg) {
    const g = el("g", { class: "boat" }, svg);
    this.boatG = g;
    const x = 3.35, y = 3.7;
    // a folded-paper boat: hull halves + a triangular sail
    this.poly(g, [[x - 0.5, y - 0.15, 0.25], [x + 0.5, y - 0.15, 0.25], [x + 0.3, y, 0.02], [x - 0.3, y, 0.02]], COL.boatS, [0, -0.6, 0.8]);
    this.poly(g, [[x - 0.5, y + 0.15, 0.25], [x + 0.5, y + 0.15, 0.25], [x + 0.3, y, 0.02], [x - 0.3, y, 0.02]], COL.boat, [0, 0.6, 0.8], true);
    this.poly(g, [[x - 0.3, y, 0.25], [x + 0.3, y, 0.25], [x, y, 0.85]], COL.boat, [0, 1, 0.1], true);
    this.casters.push({ z: 0.02, pts3: [[x - 0.5, y - 0.15, 0.25], [x + 0.5, y + 0.15, 0.25], [x, y, 0.85], [x + 0.3, y, 0.02], [x - 0.3, y, 0.02]] });
  }

  // ---------- weather overlay (full stage SVG) ----------
  buildWeather() {
    const w = this.q(".weather");
    this.wsvg = w;
    this.rainG = el("g", { class: "rain" }, w);
    const r = rng(42);
    this.drops = [];
    for (let i = 0; i < 26; i++) {
      this.drops.push({ e: el("line", { class: "streak", x1: 0, y1: 0, x2: 0, y2: 48 + r() * 40 }, this.rainG), x: r(), y: r(), v: 0.55 + r() * 0.2, streak: true });
    }
    for (let i = 0; i < 80; i++) {
      const l = 9 + r() * 8;
      this.drops.push({ e: el("polygon", { class: "sliver", points: `0,0 1.6,${l * 0.35} 0.9,${l} -0.7,${l * 0.6}` }, this.rainG), x: r(), y: r(), v: 0.28 + r() * 0.16, rot: (r() - 0.5) * 14 });
    }
  }

  resize() {
    this.W = this.wsvg.clientWidth || 960;
    this.H = this.wsvg.clientHeight || 600;
    this.wsvg.setAttribute("viewBox", `0 0 ${this.W} ${this.H}`);
    this.placeDrops(this.t);
  }

  placeDrops(t) {
    const W = this.W, H = this.H, slant = 0.22;
    for (const d of this.drops) {
      const travel = H + 120;
      const yy = ((d.y * travel + t * d.v * 300) % travel) - 80;
      const xx = ((d.x * (W + 200) - yy * slant) % (W + 200) + (W + 200)) % (W + 200) - 100;
      const rot = d.streak ? 12.4 : 12.4 + d.rot + Math.sin(t * 2 + d.x * 9) * 6;
      d.e.setAttribute("transform", `translate(${xx.toFixed(1)},${yy.toFixed(1)}) rotate(${rot.toFixed(1)})`);
    }
  }

  // ---------- apply a look ----------
  apply(look) {
    this.look = look;
    const { L, dir, amb } = look.light;
    const st = this.host.style;
    st.setProperty("--sky-top", css(look.sky.top));
    st.setProperty("--sky-bot", css(look.sky.bot));
    st.setProperty("--tint", css(look.tint));
    st.setProperty("--paper", css(look.ui.paper));
    st.setProperty("--sh-x", look.ui.shx.toFixed(1) + "px");
    st.setProperty("--sh-y", look.ui.shy.toFixed(1) + "px");
    st.setProperty("--sh-blur", look.ui.blur.toFixed(1) + "px");
    st.setProperty("--sh-col", css(look.ui.shColor, look.ui.alpha));
    st.setProperty("--cloud", css(look.cloud));
    st.setProperty("--cloud-sh", css(mul(look.cloud, 0.8), 0.5));
    st.setProperty("--stars", look.stars.toFixed(3));
    st.setProperty("--lamp-glow", (look.windows * (1 - look.day * 0.6)).toFixed(3));
    st.setProperty("--clouds-small", ((1 - look.oc) * 0.9 * (1 - look.fog * 0.7)).toFixed(3));
    st.setProperty("--deck", Math.max(look.oc * 0.95, look.fog * 0.5).toFixed(3));
    const sun = this.q(".sun"), moon = this.q(".moon");
    sun.style.left = look.sun.x + "%"; sun.style.top = look.sun.y + "%";
    sun.style.opacity = look.sun.opacity.toFixed(3);
    sun.style.setProperty("--sun", css(look.sun.color));
    moon.style.left = look.moon.x + "%"; moon.style.top = look.moon.y + "%";
    moon.style.opacity = look.moon.opacity.toFixed(3);

    const cream = [1, 0.97, 0.9];
    const rimMix = 0.2 + 0.14 * (1 - look.day);
    const shade = (base, n) => {
      const d = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      return base.map((v, i) => v * (amb[i] + dir[i] * d));
    };
    for (const f of this.faces) {
      const c = shade(f.base, f.n);
      f.c = c;
      f.el.setAttribute("fill", css(c));
      f.el.setAttribute("stroke", css(f.rim ? mix(c, cream, rimMix) : c));
      f.el.setAttribute("stroke-width", f.rim ? "1.1" : "0.6");
    }
    const lampC = hex(COL.lampOn);
    const lit = (e, k) => {
      const f = this.faces.find((x) => x.el === e);
      const c = mix(f.c, lampC, k);
      e.setAttribute("fill", css(c)); e.setAttribute("stroke", css(c));
    };
    this.windowEls.forEach((e) => lit(e, look.windows));
    this.glassEls.forEach((e) => lit(e, look.lamp));
    this.winGlows.forEach((g) => g.setAttribute("opacity", (look.windows * (0.95 - look.day * 0.45)).toFixed(3)));
    this.lampGlow.setAttribute("opacity", (look.lamp * (1 - look.day * 0.55)).toFixed(3));
    this.pool.setAttribute("opacity", (look.lamp * (0.85 - look.day * 0.6)).toFixed(3));

    // shadows
    const sw = look.shadow.w;
    const shCss = css(look.shadow.color);
    this.blurEl.setAttribute("stdDeviation", look.shadow.blur.toFixed(2));
    const proj = (p, zr) => P(p[0] + sw[0] * (p[2] - zr), p[1] + sw[1] * (p[2] - zr), zr);
    for (const r of [this.recWater, ...this.tierRecs]) {
      r.g.setAttribute("opacity", look.shadow.opacity.toFixed(3));
      let k = 0;
      for (const c of this.casters) {
        if (c.slab || c.z < r.z - 1e-6) continue;
        let p = r.paths[k];
        if (!p) { p = r.paths[k] = el("path", {}, r.g); }
        p.setAttribute("d", d2(hull(c.pts3.map((q) => proj(q, r.z)))));
        p.setAttribute("fill", shCss);
        k++;
      }
    }
    // void shadow under the whole diorama
    // (kept short: a long shadow across the empty sky reads as a stain, not a shadow)
    const zv = -1.2, vl = Math.hypot(sw[0], sw[1]), vk = vl > 0.7 ? 0.7 / vl : 1;
    this.voidPath.setAttribute("d", d2(hull(this.slab.pts3.map((q) => P(q[0] + sw[0] * vk * (q[2] - zv), q[1] + sw[1] * vk * (q[2] - zv), zv)))));
    this.voidPath.setAttribute("fill", shCss);
    this.voidG.setAttribute("opacity", (look.shadow.opacity * 0.6 + 0.08).toFixed(3));
    this.vblurEl.setAttribute("stdDeviation", (9 + look.shadow.blur * 2).toFixed(1));

    // fog, smoke, rain colors
    const fogC = mix(look.sky.bot, [0.95, 0.93, 0.88], 0.35 + 0.35 * look.day);
    for (const b of this.fogBands) {
      b.p.setAttribute("fill", css(fogC));
      b.p.setAttribute("stroke", css(mix(fogC, [1, 1, 1], 0.4)));
      b.g.setAttribute("opacity", clamp(look.fog * b.alpha + look.rain * 0.08 + look.oc * 0.04).toFixed(3));
    }
    this.rainRect.setAttribute("fill", css(fogC));
    this.rainRect.setAttribute("opacity", (look.rain * 0.12 + look.fog * 0.1).toFixed(3));
    this.smokeG.setAttribute("fill", css(mul(hex(COL.smoke), mix(amb, [1, 1, 1], 0.25))));
    const rainC = mix([0.36, 0.4, 0.37], [0.97, 0.95, 0.89], 0.35 + 0.5 * look.day);
    this.rainG.setAttribute("fill", css(rainC));
    this.rainG.setAttribute("stroke", css(rainC));
    this.rainG.setAttribute("opacity", (look.rain * (this.animated ? 0.85 : 0.45)).toFixed(3));
    this.rainG.style.display = look.rain < 0.01 ? "none" : "";
    this.ripples.forEach((r) => r.e.setAttribute("fill", css(mix(shade(hex(COL.waterHi), [0, 0, 1]), [1, 1, 1], 0.1))));
    this.rings.forEach((r) => r.e.setAttribute("stroke", css(shade(hex(COL.waterHi), [0, 0, 1]))));
    if (!this.animated) this.tick(0);
  }

  // ---------- ambient motion ----------
  tick(dt) {
    this.t += dt;
    const t = this.animated ? this.t : 3.3;
    const look = this.look;
    if (!look) return;
    // smoke puffs: paper circles drifting up
    for (const s of this.smoke) {
      const p = (t * 0.09 + s.i / 6) % 1;
      s.e.setAttribute("cx", (s.cx + p * 26 + Math.sin(t * 0.6 + s.i) * 3).toFixed(1));
      s.e.setAttribute("cy", (s.cy - 6 - p * 80).toFixed(1));
      s.e.setAttribute("r", (3 + p * 9).toFixed(1));
      s.e.setAttribute("opacity", ((1 - p) * Math.min(1, p * 6) * 0.8).toFixed(3));
    }
    this.ripples.forEach((r, i) => r.e.setAttribute("cx", (r.sx + Math.sin(t * 0.35 + i * 1.3) * 6).toFixed(1)));
    this.rings.forEach((r) => {
      const p = (t * 0.55 + r.ph) % 1;
      r.e.setAttribute("rx", (2 + p * 11).toFixed(1));
      r.e.setAttribute("ry", (1 + p * 5.5).toFixed(1));
      r.e.setAttribute("opacity", ((1 - p) * look.rain * 0.9).toFixed(3));
    });
    this.boatG.setAttribute("transform", `translate(${(Math.sin(t * 0.21) * 4).toFixed(1)},${(Math.sin(t * 0.9) * 1.6).toFixed(1)})`);
    for (const b of this.fogBands) {
      const x = ((t * b.speed) % b.per + b.per) % b.per;
      b.g.setAttribute("transform", `translate(${(x - b.per / 2).toFixed(1)},${(Math.sin(t * 0.1 + b.speed) * 3).toFixed(1)})`);
    }
    this.cloudEls.forEach((c, i) => {
      c.style.transform = `translateX(${(Math.sin(t * 0.015 * c._sp + i * 2) * 40).toFixed(1)}px)`;
    });
    if (look.rain > 0.01) this.placeDrops(t);
  }
}
