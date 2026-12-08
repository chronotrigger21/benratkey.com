// Dev-mode renderer: the same geometry.js data as render-paper.js, drawn as line-drawn
// isometric wireframes on near-black. Every face edge is one <path class="e"> with
// pathLength="1", so CSS can "draw it on" (stroke-dashoffset 1 -> 0) when the edges ignite.
//
// Two looks, switchable live with the X key:
//   hidden : painter's order, each face filled with the void colour -> true hidden-line.
//   xray   : no occlusion, back faces too -> see-through wireframe.
// Colours live in style.css (per class, via --c) so selection/hover can recolour a whole island.
import { proj, VIEW, dot, newell, centroid, path3, path2 } from './iso.js';
import { meshFaces } from './render-paper.js';

const f1 = (v) => v.toFixed(1);

function allFaces(mesh) {
  return mesh.faces
    .map((f) => { const c = centroid(f.p); return { f, n: newell(f.p), depth: c[0] + c[1] + c[2] }; })
    .sort((a, b) => a.depth - b.depth);
}

const edge = (d, cls) => `<path class="e ${cls}" d="${d}" pathLength="1"/>`;

/** One mesh as wire paths. cls picks the line colour family (t terrain, p prop, k landmark). */
export function meshWire(mesh, cls, xray) {
  const list = xray ? allFaces(mesh) : meshFaces(mesh);
  return list.map(({ f }) => {
    const mat = f.mat === 'lamp' ? ' lamp' : '';
    const extra = f.cls === 'blink' ? ' blink' : f.cls === 'flicker' ? ' flicker' : '';
    return edge(path3(f.p), cls + mat + extra);
  }).join('');
}

const propVerts = (p) => p.meshes.flatMap((m) => m.faces.flatMap((f) => f.p));

export function renderIslandWire(isl, xray = false) {
  let body = '';
  let faces = 0;
  const count = (s) => { faces += (s.match(/class="e /g) || []).length; return s; };
  const propWire = (p) => count(p.meshes.map((m) => meshWire(m, p.label ? 'k' : 'p', xray)).join(''));
  const deferred = [];
  let dots = '';

  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    const sides = [];
    t.poly.forEach((a, i) => {
      const b = t.poly[(i + 1) % t.poly.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      const n = [dy / l, -dx / l, 0];
      const front = n[0] + n[1] > 0.02;
      if (front || xray) sides.push({ a, b, front, d: a[0] + a[1] + b[0] + b[1] });
    });
    sides.sort((p, q) => (p.front - q.front) || (p.d - q.d));
    if (xray) body += count(edge(path2(t.poly, t.z0), 't back'));
    for (const { a, b, front } of sides) {
      body += count(edge(path3([[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop], [a[0], a[1], ztop]]), front ? 't side' : 't back'));
    }
    body += count(edge(path2(t.poly, ztop), 't top'));
    // vertex "nodes" on each tier's top ring: zero-length round-capped segments = constant-size dots
    for (const [x, y] of t.poly) { const [X, Y] = proj(x, y, ztop); dots += `M${f1(X)} ${f1(Y)}h0`; }

    const mine = isl.props.filter((p) => p.tier === k && !p.water);
    const next = isl.tiers[k + 1];
    const nextMaxY = next ? Math.max(...next.poly.map(([x, y]) => proj(x, y, next.z0)[1])) : Infinity;
    mine.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
    for (const p of mine) {
      if (p.type === 'tuft') { const [X, Y] = proj(...p.base); dots += `M${f1(X)} ${f1(Y)}h0`; continue; }
      if (proj(...p.base)[1] > nextMaxY) deferred.push(p);
      else body += propWire(p);
    }
  });
  deferred.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
  for (const p of deferred) body += propWire(p);
  for (const p of isl.props.filter((p) => p.water)) body += propWire(p);

  for (const [a, b] of isl.wires) {
    const A = proj(...a), B = proj(...b);
    const sag = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.12 + 2;
    body += `<path class="e p cable" pathLength="1" d="M${f1(A[0])} ${f1(A[1])}Q${f1((A[0] + B[0]) / 2)} ${f1((A[1] + B[1]) / 2 + sag)} ${f1(B[0])} ${f1(B[1])}"/>`;
  }
  body += `<path class="nodes" d="${dots}"/>`;
  for (const p of isl.props) {
    for (const l of p.lamps || []) { const [X, Y] = proj(...l); body += `<circle class="wglow" cx="${f1(X)}" cy="${f1(Y)}" r="${p.beam ? 12 : 7}" fill="url(#wglow)"/>`; }
    if (p.beam) body += `<path class="beam wbeam" data-x="${p.beam[0]}" data-y="${p.beam[1]}" data-z="${p.beam[2]}"/>`;
  }
  return { body, faces };
}

/** Defs for dev mode: line glow, lamp glow, and the clip the transition cuts the sea with. */
export function wireDefs() {
  return `
    <filter id="lineGlow" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b"/>
      <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1.6 0" result="bb"/>
      <feMerge><feMergeNode in="bb"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <radialGradient id="wglow"><stop offset="0" stop-color="#ffb867" stop-opacity=".9"/><stop offset=".35" stop-color="#e8963c" stop-opacity=".3"/><stop offset="1" stop-color="#e8963c" stop-opacity="0"/></radialGradient>
    <clipPath id="seaClip" clipPathUnits="userSpaceOnUse"><path id="seaClipPath" clip-rule="evenodd" d=""/></clipPath>
  `;
}

/** The floor is an isometric grid drawn as a CSS background tile (cheap: it only repaints when
 *  the camera moves, not every frame like the SVG). One tile = 5 x 5 cells of spacing g. */
export const GRID = { g: 40 };
GRID.w = 2 * GRID.g * 0.8660254 * 5; // tile width in world units
GRID.h = GRID.g * 5;                  // tile height
export function gridTile(hot = false) {
  const w = GRID.w / 5, h = GRID.h / 5, W = GRID.w, H = GRID.h;
  let minor = '';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) minor += `M${i * w} ${j * h}L${(i + 1) * w} ${(j + 1) * h}M${(i + 1) * w} ${j * h}L${i * w} ${(j + 1) * h}`;
  const [mc, mo, Mc, Mo] = hot ? ['#efe6cf', 0.4, '#ee9a42', 0.75] : ['#a4b48e', 0.09, '#a4b48e', 0.2];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<path d="${minor}" stroke="${mc}" stroke-opacity="${mo}" stroke-width="0.7" fill="none"/>` +
    `<path d="M0 0L${W} ${H}M${W} 0L0 ${H}" stroke="${Mc}" stroke-opacity="${Mo}" stroke-width="${hot ? 1.3 : 0.9}" fill="none"/>` +
    (hot ? '' : `<path d="M${W / 2 - 3} ${H / 2}h6M${W / 2} ${H / 2 - 3}v6" stroke="#efe6cf" stroke-opacity=".35" stroke-width=".9"/>`) +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
