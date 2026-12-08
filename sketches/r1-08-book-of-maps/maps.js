// Map plates for the atlas. Everything is generated as SVG markup strings, seeded so it never changes.
// Coordinate system of every plate: viewBox 0 0 600 780, map frame 30..570 x 30..750, a 6x8 grid of 90px squares.

export const FRAME = { x0: 30, y0: 30, x1: 570, y1: 750, cell: 90 };
export const COLS = "ABCDEF";

export function gridRef(x, y) {
  const c = Math.min(5, Math.max(0, Math.floor((x - FRAME.x0) / FRAME.cell)));
  const r = Math.min(7, Math.max(0, Math.floor((y - FRAME.y0) / FRAME.cell)));
  return { col: COLS[c], row: r + 1, ci: c, ri: r, ref: COLS[c] + (r + 1) };
}

// ---------- small math helpers
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeNoise(seed) {
  const r = mulberry32(seed);
  const vals = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) vals[i] = r();
  const hash = (i, j) => {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) & 1023;
  };
  const sm = (t) => t * t * (3 - 2 * t);
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
    const a = vals[hash(xi, yi)], b = vals[hash(xi + 1, yi)], c = vals[hash(xi, yi + 1)], d = vals[hash(xi + 1, yi + 1)];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, y, oct = 4) => {
    let s = 0, amp = 0.5, f = 1, norm = 0;
    for (let o = 0; o < oct; o++) { s += amp * n(x * f + o * 17.3, y * f - o * 9.1); norm += amp; amp *= 0.5; f *= 2.03; }
    return s / norm;
  };
}
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (x, y, cx, cy, a, r) => a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
function distToPoly(x, y, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
    if (d < best) best = d;
  }
  return best;
}
function catmull(pts, per = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const f1 = (n) => n.toFixed(1);
const polyD = (pts, close) => "M" + pts.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + (close ? "Z" : "");

// ---------- marching squares (closed loops; the sampled field has a very low border)
function isoLoops(F, nx, ny, level) {
  const pts = new Map(), adj = new Map();
  const pt = (h, i, j) => {
    const k = ((j * nx + i) << 1) | (h ? 0 : 1);
    if (!pts.has(k)) {
      const a = F[j * nx + i], b = h ? F[j * nx + i + 1] : F[(j + 1) * nx + i];
      const t = (level - a) / (b - a);
      pts.set(k, h ? [i + t, j] : [i, j + t]);
    }
    return k;
  };
  const link = (a, b) => {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b); adj.get(b).push(a);
  };
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = F[j * nx + i], b = F[j * nx + i + 1], c = F[(j + 1) * nx + i + 1], d = F[(j + 1) * nx + i];
      const code = (a >= level ? 8 : 0) | (b >= level ? 4 : 0) | (c >= level ? 2 : 0) | (d >= level ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const T = () => pt(true, i, j), B = () => pt(true, i, j + 1), L = () => pt(false, i, j), R = () => pt(false, i + 1, j);
      switch (code) {
        case 1: case 14: link(L(), B()); break;
        case 2: case 13: link(B(), R()); break;
        case 3: case 12: link(L(), R()); break;
        case 4: case 11: link(T(), R()); break;
        case 6: case 9: link(T(), B()); break;
        case 7: case 8: link(L(), T()); break;
        case 5: case 10: {
          const hi = (a + b + c + d) / 4 >= level;
          if ((code === 5) === hi) { link(L(), T()); link(R(), B()); }
          else { link(T(), R()); link(L(), B()); }
        }
      }
    }
  }
  const loops = [], seen = new Set();
  for (const k of adj.keys()) {
    if (seen.has(k)) continue;
    const loop = [];
    let prev = null, cur = k;
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur);
      loop.push(pts.get(cur));
      const nb = adj.get(cur);
      const nxt = nb[0] !== prev ? nb[0] : nb[1];
      prev = cur; cur = nxt;
    }
    if (loop.length > 3) loops.push(loop);
  }
  return loops;
}
function chaikin(p) {
  const o = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    o.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
  }
  return o;
}
function sampleField(fn, x0, y0, x1, y1, step) {
  const nx = Math.ceil((x1 - x0) / step) + 3, ny = Math.ceil((y1 - y0) / step) + 3;
  const F = new Float32Array(nx * ny), vals = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1;
    const v = edge ? -9 : fn(x0 + (i - 1) * step, y0 + (j - 1) * step);
    F[j * nx + i] = v;
    if (!edge) vals.push(v);
  }
  vals.sort((a, b) => a - b);
  return {
    F, nx, ny,
    q: (t) => vals[Math.floor(t * (vals.length - 1))],
    path(level, smooth = 2) {
      return isoLoops(F, nx, ny, level).map((l) => {
        let p = l.map(([gx, gy]) => [x0 + (gx - 1) * step, y0 + (gy - 1) * step]);
        for (let s = 0; s < smooth; s++) p = chaikin(p);
        return polyD(p, true);
      }).join("");
    },
  };
}

// ---------- shared plate furniture
function frameDefs(id) {
  const { x0, y0, x1, y1 } = FRAME;
  return `<clipPath id="clip-${id}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath>`;
}
function frameAndGrid(id) {
  const { x0, y0, x1, y1, cell } = FRAME;
  let s = `<g class="gridlines">`;
  for (let x = x0 + cell; x < x1; x += cell) s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}"/>`;
  for (let y = y0 + cell; y < y1; y += cell) s += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}"/>`;
  s += `</g><rect class="cellhl" x="0" y="0" width="${cell}" height="${cell}"/>`;
  // graduated border: alternating bars between the outer and inner neatline
  s += `<g class="border">`;
  const seg = 15;
  for (let x = x0, k = 0; x < x1; x += seg, k++) if (k % 2 === 0) {
    s += `<rect x="${x}" y="${y0 - 4}" width="${Math.min(seg, x1 - x)}" height="4"/><rect x="${x}" y="${y1}" width="${Math.min(seg, x1 - x)}" height="4"/>`;
  }
  for (let y = y0, k = 0; y < y1; y += seg, k++) if (k % 2 === 0) {
    s += `<rect x="${x0 - 4}" y="${y}" width="4" height="${Math.min(seg, y1 - y)}"/><rect x="${x1}" y="${y}" width="4" height="${Math.min(seg, y1 - y)}"/>`;
  }
  s += `</g><rect class="neat-in" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/>`;
  s += `<rect class="neat-out" x="${x0 - 4}" y="${y0 - 4}" width="${x1 - x0 + 8}" height="${y1 - y0 + 8}"/>`;
  // grid labels in the margins
  for (let c = 0; c < 6; c++) {
    const x = x0 + cell * (c + 0.5);
    for (const y of [15, 765]) s += `<g class="gl" data-col="${COLS[c]}"><circle cx="${x}" cy="${y}" r="8"/><text x="${x}" y="${y + 3.6}">${COLS[c]}</text></g>`;
  }
  for (let r = 0; r < 8; r++) {
    const y = y0 + cell * (r + 0.5);
    for (const x of [15, 585]) s += `<g class="gl" data-row="${r + 1}"><circle cx="${x}" cy="${y}" r="8"/><text x="${x}" y="${y + 3.6}">${r + 1}</text></g>`;
  }
  return s;
}
function cartouche(x, y, numeral, title, sub) {
  const w = Math.max(190, title.length * 9.6 + 34);
  return `<g class="cartouche" transform="translate(${x},${y})">
    <rect class="c-out" width="${w}" height="66" rx="2"/><rect class="c-in" x="4" y="4" width="${w - 8}" height="58"/>
    <text class="c-num" x="${w / 2}" y="22">PLATE ${numeral}</text>
    <text class="c-title" x="${w / 2}" y="42">${title}</text>
    <text class="c-sub" x="${w / 2}" y="55">${sub}</text></g>`;
}
function scaleBar(x, y, unit, n = 4, segW = 30) {
  let s = `<g class="scalebar" transform="translate(${x},${y})">`;
  for (let i = 0; i < n; i++) s += `<rect x="${i * segW}" y="0" width="${segW}" height="5" class="${i % 2 ? "sb-w" : "sb-b"}"/>`;
  for (let i = 0; i <= n; i++) s += `<text x="${i * segW}" y="-4">${i}</text>`;
  s += `<text class="sb-unit" x="${(n * segW) / 2}" y="17">${unit}</text></g>`;
  return s;
}
function northArrow(x, y) {
  return `<g class="north" transform="translate(${x},${y})"><path d="M0,-22 L7,8 L0,3 Z" class="na-d"/><path d="M0,-22 L-7,8 L0,3 Z" class="na-l"/><text x="0" y="-27">N</text></g>`;
}
function legend(x, y, title, rows) {
  const h = 26 + rows.length * 17;
  let s = `<g class="legend" transform="translate(${x},${y})"><rect class="lg-bg" width="156" height="${h}"/><text class="lg-t" x="10" y="16">${title}</text>`;
  rows.forEach(([sym, label], i) => { s += `<g transform="translate(18,${32 + i * 17})">${sym}</g><text x="34" y="${36 + i * 17}">${label}</text>`; });
  return s + `</g>`;
}
function edgeNote(x, y, text, plate, anchor = "start") {
  const w = text.length * 5.6 + 16;
  const rx = anchor === "end" ? x - w : x;
  return `<g class="edgenote" data-goto="${plate}" tabindex="0" role="link"><rect x="${rx}" y="${y - 11}" width="${w}" height="16" rx="8"/><text x="${rx + w / 2}" y="${y + 0.5}">${text}</text></g>`;
}

// ---------- map symbols
export function symbol(type, x = 0, y = 0) {
  const t = `transform="translate(${f1(x)},${f1(y)})"`;
  switch (type) {
    case "town": return `<g ${t} class="sym"><rect x="-5" y="-5" width="10" height="10" class="s-dark"/><rect x="-2" y="-2" width="4" height="4" class="s-light"/></g>`;
    case "village": return `<g ${t} class="sym"><circle r="4.5" class="s-light"/><circle r="2" class="s-dark"/></g>`;
    case "peak": return `<g ${t} class="sym"><path d="M0,-7 L7,5 L-7,5 Z" class="s-dark"/></g>`;
    case "beacon": return `<g ${t} class="sym"><path d="M0,-8 L2,-2 L8,0 L2,2 L0,8 L-2,2 L-8,0 L-2,-2 Z" class="s-dark"/><circle r="1.8" class="s-light"/></g>`;
    case "ruins": return `<g ${t} class="sym"><rect x="-7" y="-1" width="3" height="7" class="s-dark"/><rect x="-1.5" y="-5" width="3" height="11" class="s-dark"/><rect x="4" y="1" width="3" height="5" class="s-dark"/><rect x="-8" y="5" width="16" height="2" class="s-dark"/></g>`;
    case "fort": return `<g ${t} class="sym"><path d="M0,-8 L3,-3 L8,-3 L5,1 L7,7 L0,4 L-7,7 L-5,1 L-8,-3 L-3,-3 Z" class="s-light"/><circle r="2.2" class="s-dark"/></g>`;
    case "tower": return `<g ${t} class="sym"><circle r="5.5" class="s-light"/><circle r="2.2" class="s-dark"/><path d="M0,-9V-6M0,6V9M-9,0H-6M6,0H9" class="s-line"/></g>`;
    case "airfield": return `<g ${t} class="sym"><circle r="6.5" class="s-light"/><path d="M-5,-3.5 L5,3.5 M-5,3.5 L5,-3.5" class="s-line" style="stroke-width:1.6"/></g>`;
    case "island": return `<g ${t} class="sym"><circle r="3" class="s-dark"/></g>`;
    case "bank": return `<g ${t} class="sym"><circle r="6" class="s-dot"/><circle r="1.6" class="s-dark"/></g>`;
    case "light": return `<g ${t} class="sym"><path d="M0,0 L-10,-16 A19,19 0 0 1 10,-16 Z" class="s-flare"/><circle r="3.5" class="s-dark"/><circle r="1.4" class="s-light"/></g>`;
    case "rock": return `<g ${t} class="sym"><path d="M-5,0H5M0,-5V5M-3.5,-3.5L3.5,3.5M-3.5,3.5L3.5,-3.5" class="s-line" style="stroke-width:1.3"/></g>`;
    case "pd": return `<g ${t} class="sym"><circle r="5" class="s-dot"/><circle r="2" class="s-dark"/></g>`;
    case "hall": case "house": case "post": case "terrace": case "press":
      return `<g ${t} class="sym"><circle r="4" class="s-ox"/><circle r="1.5" class="s-light"/></g>`;
  }
  return "";
}

function placeGroup(p) {
  const [dx, dy, anchor] = p.lab;
  const lines = p.name.split("\n");
  const cls = p.big ? "pl big" : "pl";
  let txt = `<text class="${cls}" x="${f1(p.x + dx)}" y="${f1(p.y + dy)}" text-anchor="${anchor}">`;
  lines.forEach((l, i) => { txt += `<tspan x="${f1(p.x + dx)}" dy="${i ? "1.15em" : 0}">${l}</tspan>`; });
  if (p.sub) txt += `<tspan class="pl-sub" x="${f1(p.x + dx)}" dy="1.2em">${p.sub}</tspan>`;
  txt += `</text>`;
  return `<g class="place" data-id="${p.id}" tabindex="0" role="button" aria-label="${p.name.replace("\n", " ")}">
    <circle class="hit" cx="${f1(p.x)}" cy="${f1(p.y)}" r="16"/>
    <circle class="ring" cx="${f1(p.x)}" cy="${f1(p.y)}" r="13"/><circle class="ring2" cx="${f1(p.x)}" cy="${f1(p.y)}" r="11"/>
    ${symbol(p.type, p.x, p.y)}${txt}</g>`;
}
function wrapSvg(id, inner) {
  return `<svg class="plate-svg" viewBox="0 0 600 780" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

// ---------- Plate I: land relief (hypsometric tints + hachures)
const RIVER1 = [[215, 255], [262, 345], [292, 430], [338, 515], [400, 590], [470, 655], [525, 700], [600, 760]];
export function plateRelief(plate) {
  const n = makeNoise(11);
  const P = Object.fromEntries(plate.places.map((p) => [p.id, p]));
  const river = catmull(RIVER1, 6);
  const fn = (x, y) => {
    let h = 0.28 + 0.5 * n(x / 165, y / 165, 5);
    h += 0.16 * (1 - (x + y) / 1300);
    h += bump(x, y, P.hard17.x, P.hard17.y, 0.42, 80);
    h += bump(x, y, P.unciv.x, P.unciv.y, 0.2, 85) + bump(x, y, 120, 120, 0.2, 90);
    h += bump(x, y, P.lumiere.x, P.lumiere.y, 0.22, 60);
    h += bump(x, y, P.memex.x, P.memex.y, 0.08, 90);
    h += bump(x, y, P.timetravel.x, P.timetravel.y, 0.16, 55);
    h += bump(x, y, P.agent.x, P.agent.y, 0.14, 50);
    h -= 0.13 * Math.exp(-((distToPoly(x, y, river) / 34) ** 2));
    h -= 0.55 * smoothstep(690, 850, 0.6 * x + 0.8 * y);
    return h;
  };
  const fld = sampleField(fn, FRAME.x0, FRAME.y0, FRAME.x1, FRAME.y1, 5);
  const sea = fld.q(0.08), top = fld.q(0.995);
  const tints = ["#c3c9a2", "#b3bb8f", "#a9b083", "#bcb383", "#cdb88c", "#c4a679", "#b89670", "#d8c7a6", "#ece1c8"];
  let s = `<defs>${frameDefs("p1")}</defs><rect width="600" height="780" class="paper"/>`;
  s += `<g clip-path="url(#clip-p1)"><rect x="0" y="0" width="600" height="780" fill="#b7c5bd"/>`;
  // water lining offshore
  for (let k = 1; k <= 5; k++) s += `<path d="${fld.path(sea - k * 0.018)}" class="waterline" style="opacity:${0.55 - k * 0.08}"/>`;
  const levels = tints.map((_, i) => sea + ((top - sea) * i) / tints.length);
  levels.forEach((lv, i) => { s += `<path d="${fld.path(lv)}" fill="${tints[i]}" fill-rule="evenodd"/>`; });
  levels.slice(1).forEach((lv, i) => { s += `<path d="${fld.path(lv)}" class="contour${i % 2 ? " idx" : ""}"/>`; });
  s += `<path d="${fld.path(sea)}" class="coast"/>`;
  // hachures: short strokes down the fall line, darker on slopes facing away from a north-west light
  const R = mulberry32(5), eps = 2, buckets = [[], [], [], []], slopes = [];
  const marks = [];
  for (let y = FRAME.y0 + 3; y < FRAME.y1; y += 4.6) for (let x = FRAME.x0 + 3; x < FRAME.x1; x += 4.6) {
    const px = x + (R() - 0.5) * 3, py = y + (R() - 0.5) * 3;
    const h = fn(px, py);
    if (h < sea + 0.01) continue;
    const gx = (fn(px + eps, py) - fn(px - eps, py)) / (2 * eps), gy = (fn(px, py + eps) - fn(px, py - eps)) / (2 * eps);
    const m = Math.hypot(gx, gy);
    slopes.push(m); marks.push([px, py, gx, gy, m]);
  }
  slopes.sort((a, b) => a - b);
  const thr = slopes[Math.floor(slopes.length * 0.42)], hi = slopes[Math.floor(slopes.length * 0.95)];
  for (const [px, py, gx, gy, m] of marks) {
    if (m < thr) continue;
    const dx = -gx / m, dy = -gy / m; // downhill
    const len = 1.8 + 5.5 * Math.min(1, (m - thr) / (hi - thr));
    const lit = (dx * 0.7071 + dy * 0.7071 + 1) / 2; // 1 = faces SE, away from light
    const b = Math.min(3, Math.floor(lit * 4));
    buckets[b].push(`M${f1(px)},${f1(py)}l${f1(dx * len)},${f1(dy * len)}`);
  }
  buckets.forEach((b, i) => { s += `<path d="${b.join("")}" class="hachure" style="opacity:${0.22 + i * 0.17}"/>`; });
  // river
  s += `<path d="${polyD(river)}" class="river-1"/><path d="${polyD(river)}" class="river-2"/>`;
  s += `<text class="region" x="380" y="252" transform="rotate(-6 380 252)">THE HIGH COUNTRY</text>`;
  s += `<text class="water-label" x="505" y="742" transform="rotate(-37 505 742)">TO THE SEA</text>`;
  s += `</g>`;
  s += frameAndGrid("p1");
  s += plate.places.map(placeGroup).join("");
  s += cartouche(250, 44, "I", "THE PROJECTS", "Relief by hachures · tints by height");
  s += legend(44, 594, "KEY", [
    [symbol("town"), "Town"], [symbol("village"), "Village"], [symbol("peak"), "Summit"], [symbol("fort"), "Fort"],
    [symbol("ruins"), "Ruins"], [symbol("tower"), "Tower · beacon"], [symbol("airfield"), "Airfield"],
  ]);
  s += scaleBar(226, 728, "LEAGUES");
  s += northArrow(540, 90);
  s += edgeNote(562, 612, "Plate II  →", 2, "end");
  s += edgeNote(562, 690, "The Town · Plate III ↘", 3, "end");
  return wrapSvg("p1", s);
}

// ---------- Plate II: bathymetric sea chart
export function plateSea(plate) {
  const n = makeNoise(23);
  const fn = (x, y) => {
    let h = 0.14 + 0.32 * n(x / 150, y / 150, 5);
    h += 0.6 * smoothstep(105, 35, x + 26 * Math.sin(y / 60) + 14 * Math.sin(y / 23));
    h -= 0.1 * smoothstep(200, 560, x);
    for (const p of plate.places) h += bump(x, y, p.x, p.y, p.amp, p.r);
    h += bump(x, y, 470, 195, 0.12, 60); // shoal joining the round-up isles
    return h;
  };
  const fld = sampleField(fn, FRAME.x0, FRAME.y0, FRAME.x1, FRAME.y1, 4);
  const sea = 0.5, deep = fld.q(0.01);
  const depthTints = ["#9fb2a6", "#abbdb0", "#b8c7b9", "#c6d2c2", "#d4dccb", "#e1e5d4"];
  let s = `<defs>${frameDefs("p2")}<pattern id="stip" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".55" fill="#6f6a4c"/><circle cx="5" cy="4.8" r=".45" fill="#6f6a4c"/></pattern></defs>`;
  s += `<rect width="600" height="780" class="paper"/><g clip-path="url(#clip-p2)"><rect width="600" height="780" fill="#93a89c"/>`;
  const dl = depthTints.map((_, i) => deep + ((sea - deep) * (i + 1)) / (depthTints.length + 1));
  dl.forEach((lv, i) => { s += `<path d="${fld.path(lv)}" fill="${depthTints[i]}" fill-rule="evenodd"/>`; });
  dl.forEach((lv, i) => { s += `<path d="${fld.path(lv)}" class="depth${i === dl.length - 1 ? " dotted" : ""}"/>`; });
  // rhumb lines from the compass rose
  const rose = [300, 392];
  let rh = "";
  for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; rh += `M${rose[0]},${rose[1]}l${f1(Math.cos(a) * 900)},${f1(Math.sin(a) * 900)}`; }
  s += `<path d="${rh}" class="rhumb"/>`;
  // land
  s += `<path d="${fld.path(sea)}" fill="#e6d9bb" fill-rule="evenodd"/><path d="${fld.path(sea)}" fill="url(#stip)" fill-rule="evenodd"/>`;
  s += `<path d="${fld.path(sea - 0.012)}" class="foreshore"/><path d="${fld.path(sea)}" class="coast"/>`;
  s += `<path d="${fld.path(sea + 0.12)}" class="landform"/>`;
  // soundings in fathoms
  const R = mulberry32(9);
  const avoid = plate.places.map((p) => [p.x + p.lab[0] + (p.lab[2] === "end" ? -55 : p.lab[2] === "middle" ? 0 : 55), p.y + p.lab[1]]);
  let snd = "";
  for (let y = 52; y < 740; y += 30) for (let x = 46 + ((y / 30) % 2) * 15; x < 560; x += 30) {
    const px = x + (R() - 0.5) * 14, py = y + (R() - 0.5) * 12;
    const h = fn(px, py);
    if (h > sea - 0.015) continue;
    if (Math.hypot(px - rose[0], py - rose[1]) < 66) continue;
    if (avoid.some(([ax, ay]) => Math.abs(px - ax) < 70 && Math.abs(py - ay) < 14)) continue;
    if (plate.places.some((p) => Math.hypot(px - p.x, py - p.y) < 20)) continue;
    if (px < 260 && py < 120) continue; // cartouche
    if (px > 400 && py > 590) continue; // legend
    const fm = Math.round(2 + 46 * Math.pow((sea - h) / (sea - deep), 1.2));
    snd += `<text x="${f1(px)}" y="${f1(py)}">${fm}</text>`;
  }
  s += `<g class="soundings">${snd}</g>`;
  // compass rose
  let ticks = "";
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2, r1 = 52, r2 = k % 6 === 0 ? 45 : 49;
    ticks += `M${f1(Math.cos(a) * r1)},${f1(Math.sin(a) * r1)}L${f1(Math.cos(a) * r2)},${f1(Math.sin(a) * r2)}`;
  }
  let star = "";
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 - Math.PI / 2, L = k % 2 ? 26 : 42, w = k % 2 ? 5 : 7;
    const tip = [Math.cos(a) * L, Math.sin(a) * L];
    const l = [Math.cos(a - Math.PI / 2) * w, Math.sin(a - Math.PI / 2) * w], r = [Math.cos(a + Math.PI / 2) * w, Math.sin(a + Math.PI / 2) * w];
    star += `<path d="M0,0L${f1(l[0])},${f1(l[1])}L${f1(tip[0])},${f1(tip[1])}Z" class="r-l"/><path d="M0,0L${f1(r[0])},${f1(r[1])}L${f1(tip[0])},${f1(tip[1])}Z" class="r-d"/>`;
  }
  s += `<g class="rose" transform="translate(${rose[0]},${rose[1]})"><circle r="52" class="r-ring"/><circle r="45" class="r-ring"/><path d="${ticks}" class="r-tick"/>${star}<text y="-57">N</text></g>`;
  s += `<text class="water-label" x="330" y="516">WHAT HATH GOD WROUGHT</text>`;
  s += `<text class="water-label sm" x="70" y="250" transform="rotate(-86 70 250)">MAINLAND</text>`;
  s += `</g>`;
  s += frameAndGrid("p2");
  s += plate.places.map(placeGroup).join("");
  s += cartouche(54, 44, "II", "WHAT HATH GOD WROUGHT", "A chart of the posts · soundings in fathoms");
  s += legend(400, 576, "KEY", [
    [symbol("island"), "Island"], [symbol("bank"), "Bank (shoal)"], [symbol("light"), "Light"],
    [symbol("rock"), "Rock awash"], [symbol("pd"), "Position doubtful"], [`<text x="0" y="3" class="lg-snd">17</text>`, "Sounding (fathoms)"],
  ]);
  s += scaleBar(400, 728, "NAUTICAL MILES");
  s += edgeNote(40, 214, "←  Plate I", 1);
  s += edgeNote(40, 548, "←  The Town · Plate III", 3);
  return wrapSvg("p2", s);
}

// ---------- Plate III: town plan
export function plateTown(plate) {
  const R = mulberry32(77);
  const NX = 11, NY = 15, SX = 60, SY = 56;
  const L = [];
  for (let i = 0; i < NX; i++) { L[i] = []; for (let j = 0; j < NY; j++) L[i][j] = [i * SX - 6 + (R() - 0.5) * 18, j * SY - 4 + (R() - 0.5) * 16]; }
  const river = catmull([[-20, 330], [120, 352], [240, 430], [350, 470], [460, 442], [620, 500]], 10);
  const cellOf = (key) => { const [i, j] = key.split(",").map(Number); return [L[i][j], L[i + 1][j], L[i + 1][j + 1], L[i][j + 1]]; };
  const cen = (q) => [q.reduce((a, p) => a + p[0], 0) / q.length, q.reduce((a, p) => a + p[1], 0) / q.length];
  const inset = (q, d) => { const c = cen(q); return q.map(([x, y]) => { const l = Math.hypot(x - c[0], y - c[1]); return [x + ((c[0] - x) * d) / l, y + ((c[1] - y) * d) / l]; }); };
  const SQUARE = "5,4", PARK = ["2,2", "2,3", "1,3"];
  const named = {};
  plate.places.forEach((p) => { if (p.cell) named[p.cell] = p; });
  const blocks = [], gardens = [], parks = [], notable = [];
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY - 1; j++) {
    const key = `${i},${j}`, q = cellOf(key), c = cen(q);
    if (key === SQUARE) continue;
    const md = Math.min(...[...q, c].map(([x, y]) => distToPoly(x, y, river)));
    if (md < 30) continue;
    if (PARK.includes(key)) { parks.push(inset(q, 6)); continue; }
    const b = inset(q, 7);
    if (named[key]) { blocks.push(b); notable.push(inset(q, 15)); continue; }
    (R() < 0.13 ? gardens : blocks).push(b);
  }
  // place positions from their cells
  plate.places.forEach((p) => { if (p.cell) { const c = cen(cellOf(p.cell)); p.x = c[0]; p.y = c[1]; } });
  const sq = cellOf(SQUARE), sqc = cen(sq);
  const hall = plate.places.find((p) => p.id === "guestbook");
  hall.x = sqc[0]; hall.y = sqc[1] - 8;

  let s = `<defs>${frameDefs("p3")}<pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="#3a3328" stroke-width=".7" opacity=".55"/></pattern>`;
  const streetLine = (pts) => polyD(catmull(pts, 4));
  const high = L[5], projectsRd = L.slice(0, 6).map((col) => col[4]), harbour = L.slice(6).map((col) => col[7]), mill = L.map((col) => col[10]);
  s += `<path id="st-high" d="${streetLine(high)}"/><path id="st-proj" d="${streetLine(projectsRd)}"/><path id="st-harb" d="${streetLine([L[5][7], ...harbour])}"/><path id="st-mill" d="${streetLine(mill)}"/><path id="st-river" d="${polyD(river)}"/>`;
  s += `</defs><rect width="600" height="780" class="paper"/><g clip-path="url(#clip-p3)"><rect width="600" height="780" fill="#ebe1c9"/>`;
  // river with engraved water lines
  const rd = polyD(river);
  s += `<path d="${rd}" class="rv rv-bank"/><path d="${rd}" class="rv rv-water"/><path d="${rd}" class="rv rv-l1"/><path d="${rd}" class="rv rv-l2"/><path d="${rd}" class="rv rv-l3"/>`;
  const all = (arr) => arr.map((q) => polyD(q, true)).join("");
  s += `<path d="${all(parks)}" class="park"/>`;
  let trees = "";
  for (const q of parks) {
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    for (let k = 0; k < 26; k++) {
      const x = Math.min(...xs) + 6 + R() * (Math.max(...xs) - Math.min(...xs) - 12), y = Math.min(...ys) + 6 + R() * (Math.max(...ys) - Math.min(...ys) - 12);
      trees += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2.6 + R() * 2.2)}"/>`;
    }
  }
  s += `<g class="trees">${trees}</g>`;
  s += `<path d="${all(gardens)}" class="garden"/>`;
  s += `<path d="${all(blocks)}" class="block-f"/><path d="${all(blocks)}" fill="url(#hatch)"/><path d="${all(blocks)}" class="block-s"/>`;
  s += `<path d="${all(notable)}" class="notable"/>`;
  // market square + town hall
  s += `<path d="${polyD(inset(sq, 6), true)}" class="square"/><rect x="${f1(sqc[0] - 16)}" y="${f1(sqc[1] - 22)}" width="32" height="14" class="notable"/>`;
  // main streets (casing drawn over everything: where they cross the river they read as bridges)
  for (const id of ["st-high", "st-proj", "st-harb", "st-mill"]) s += `<use href="#${id}" class="st-case"/><use href="#${id}" class="st-fill"/>`;
  s += `<text class="st-name"><textPath href="#st-high" startOffset="13%">HIGH STREET</textPath></text>`;
  s += `<text class="st-name"><textPath href="#st-high" startOffset="74%">HIGH STREET</textPath></text>`;
  s += `<text class="st-name"><textPath href="#st-proj" startOffset="24%">PROJECTS ROAD</textPath></text>`;
  s += `<text class="st-name"><textPath href="#st-harb" startOffset="30%">HARBOUR STREET</textPath></text>`;
  s += `<text class="st-name"><textPath href="#st-mill" startOffset="58%">MILL LANE</textPath></text>`;
  s += `<text class="water-label sm"><textPath href="#st-river" startOffset="16%">THE MILL RACE</textPath></text>`;
  s += `<text class="area-label" x="${f1(sqc[0])}" y="${f1(sqc[1] + 14)}">MARKET SQ.</text>`;
  s += `<text class="area-label" x="150" y="150">THE COMMON</text>`;
  s += `</g>`;
  s += frameAndGrid("p3");
  s += plate.places.map(placeGroup).join("");
  s += cartouche(54, 44, "III", "THE TOWN", "Plan of the town · on a larger scale");
  s += legend(400, 594, "KEY", [
    [`<rect x="-7" y="-5" width="14" height="10" fill="url(#hatch)" class="block-s"/>`, "Buildings"],
    [`<rect x="-7" y="-5" width="14" height="10" class="notable"/>`, "Places of note"],
    [`<rect x="-7" y="-5" width="14" height="10" class="garden"/>`, "Gardens"],
    [`<rect x="-7" y="-5" width="14" height="10" class="park"/>`, "Common land"],
    [`<rect x="-7" y="-4" width="14" height="8" fill="#b7c5bd" stroke="#3a4a42" stroke-width=".6"/>`, "Water"],
  ]);
  s += scaleBar(400, 728, "CHAINS", 4, 30);
  s += northArrow(548, 318);
  s += edgeNote(40, 300, "←  Plate I", 1);
  s += edgeNote(562, 476, "Plate II  →", 2, "end");
  return wrapSvg("p3", s);
}

// ---------- Key map (contents page): the whole realm, with plate extents
export function keyMap(rects) {
  const n = makeNoise(5);
  const fn = (x, y) => {
    let h = 0.22 + 0.42 * n(x / 110, y / 110, 5);
    h += 0.5 * smoothstep(390, 250, x + 32 * Math.sin(y / 46) + 18 * Math.sin(y / 17));
    h += bump(x, y, 130, 110, 0.32, 100) + bump(x, y, 210, 70, 0.16, 70);
    for (const [ix, iy, a, r] of [[452, 112, 0.42, 20], [492, 160, 0.38, 15], [438, 172, 0.4, 16], [482, 262, 0.42, 26], [395, 310, 0.34, 10], [520, 320, 0.3, 11]]) h += bump(x, y, ix, iy, a, r);
    h -= 0.1 * Math.exp(-((distToPoly(x, y, [[120, 150], [200, 230], [300, 300]]) / 18) ** 2));
    return h;
  };
  const fld = sampleField(fn, 0, 0, 600, 420, 5);
  const sea = fld.q(0.5), top = fld.q(0.995), deep = fld.q(0.01);
  const tints = ["#c3c9a2", "#adb688", "#c4b585", "#c9a878", "#e2d3b2"];
  let s = `<g id="keymap-art"><rect width="600" height="420" fill="#a7b8ac"/>`;
  [0.3, 0.6, 0.85].forEach((t, i) => { s += `<path d="${fld.path(deep + (sea - deep) * t, 1)}" fill="${["#b5c4b7", "#c3cfc0", "#d1dacb"][i]}" fill-rule="evenodd"/>`; });
  tints.forEach((c, i) => { s += `<path d="${fld.path(sea + ((top - sea) * i) / tints.length, 1)}" fill="${c}" fill-rule="evenodd"/>`; });
  s += `<path d="${fld.path(sea, 1)}" class="coast"/>`;
  s += `<path d="${polyD(catmull([[120, 150], [200, 230], [300, 300]], 6))}" class="river-1" style="stroke-width:2"/>`;
  s += `<rect x="1" y="1" width="598" height="418" fill="none" stroke="#2a2a22" stroke-width="2"/></g>`;
  return s;
}
