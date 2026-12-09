// Dev-mode renderer for r2-bench-svg: r1-03's render-wire.js (hidden-line look only), but
//   - colours and widths are presentation attributes, so the same markup can be drawn into a
//     canvas once to bake the island's glow bitmap (no live filter). CSS still overrides them for
//     selection/hover and sets the zoom-dependent stroke width (--sw) in the page;
//   - no pathLength / dash draw-on: the sweep reveals each island through a mask instead;
//   - every island also gets a "hot" copy: all its edges as ONE stroked path, shown only during the
//     flip through a thin ring mask behind the wavefront (the white-hot ignite).
import { proj, VIEW, dot, newell, centroid, path3, path2 } from './iso.js';
import { meshFaces } from './paper.js';

const f1 = (v) => v.toFixed(1);
export const WCOL = {
  t: '#a4b48e', p: '#c9c3ad', k: '#efe6cf', deco: '#6d7862', cable: '#8f9a80', lamp: '#ee9a42',
  void2: '#0b100c', top: '#0d140f', cream: '#efe6cf',
};
const W = { t: 0.9, p: 0.75, k: 0.9, cable: 0.7 };

export function renderIslandWire(isl) {
  const deco = isl.deco;
  let body = '', hot = '', dots = '', blink = '';
  let faces = 0;
  const edge = (d, fam, { top = false, lamp = false, cls = '' } = {}) => {
    faces++;
    hot += d;
    const c = lamp ? WCOL.lamp : deco ? WCOL.deco : WCOL[fam];
    const fill = lamp ? WCOL.lamp : top ? WCOL.top : WCOL.void2;
    const fo = lamp ? 1 : 0.95;
    if (cls === 'blink') blink += d;
    return `<path class="e ${fam}${top ? ' top' : ''}${lamp ? ' lamp' : ''}" d="${d}" stroke="${c}" stroke-width="${W[fam]}" fill="${fill}" fill-opacity="${fo}"/>`;
  };
  const meshWire = (mesh, fam) => meshFaces(mesh).map(({ f }) => edge(path3(f.p), fam, { lamp: f.mat === 'lamp', cls: f.cls })).join('');
  const propWire = (p) => p.meshes.map((m) => meshWire(m, p.label ? 'k' : 'p')).join('');
  const deferred = [];

  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    const sides = [];
    t.poly.forEach((a, i) => {
      const b = t.poly[(i + 1) % t.poly.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      const n = [dy / l, -dx / l, 0];
      if (n[0] + n[1] > 0.02) sides.push({ a, b, d: a[0] + a[1] + b[0] + b[1] });
    });
    sides.sort((p, q) => p.d - q.d);
    for (const { a, b } of sides) body += edge(path3([[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop], [a[0], a[1], ztop]]), 't');
    body += edge(path2(t.poly, ztop), 't', { top: true });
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
    const d = `M${f1(A[0])} ${f1(A[1])}Q${f1((A[0] + B[0]) / 2)} ${f1((A[1] + B[1]) / 2 + sag)} ${f1(B[0])} ${f1(B[1])}`;
    hot += d; // r1-03 doesn't count the cables as faces
    body += `<path class="e p cable" d="${d}" stroke="${WCOL.cable}" stroke-width="${W.cable}" fill="none"/>`;
  }
  body += `<path class="nodes" d="${dots}" stroke="${WCOL.cream}" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
  for (const p of isl.props) {
    for (const l of p.lamps || []) { const [X, Y] = proj(...l); body += `<circle cx="${f1(X)}" cy="${f1(Y)}" r="${p.beam ? 12 : 7}" fill="url(#wglow)"/>`; }
  }
  return { body, hot, blink, faces };
}

/** The wireframe boat (rebuilt only when its heading bucket changes). */
export function boatWire(meshes) {
  return meshes.map((m) => meshFaces(m).map(({ f }) => `<path class="e k" d="${path3(f.p)}" stroke="${WCOL.k}" stroke-width=".9" fill="${WCOL.void2}" fill-opacity=".95"/>`).join('')).join('');
}

export const WGLOW = `<radialGradient id="wglow"><stop offset="0" stop-color="#ffb867" stop-opacity=".77"/><stop offset=".35" stop-color="#e8963c" stop-opacity=".26"/><stop offset="1" stop-color="#e8963c" stop-opacity="0"/></radialGradient>`;

/** Grid floor tile (same as r1-03). */
export const GRID = { g: 40 };
GRID.w = 2 * GRID.g * 0.8660254 * 5;
GRID.h = GRID.g * 5;
export function gridTile(hot = false) {
  const w = GRID.w / 5, h = GRID.h / 5, Wd = GRID.w, H = GRID.h;
  let minor = '';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) minor += `M${i * w} ${j * h}L${(i + 1) * w} ${(j + 1) * h}M${(i + 1) * w} ${j * h}L${i * w} ${(j + 1) * h}`;
  const [mc, mo, Mc, Mo] = hot ? ['#efe6cf', 0.4, '#ee9a42', 0.75] : ['#a4b48e', 0.09, '#a4b48e', 0.2];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${H}" viewBox="0 0 ${Wd} ${H}">` +
    `<path d="${minor}" stroke="${mc}" stroke-opacity="${mo}" stroke-width="0.7" fill="none"/>` +
    `<path d="M0 0L${Wd} ${H}M${Wd} 0L0 ${H}" stroke="${Mc}" stroke-opacity="${Mo}" stroke-width="${hot ? 1.3 : 0.9}" fill="none"/>` +
    (hot ? '' : `<path d="M${Wd / 2 - 3} ${H / 2}h6M${Wd / 2} ${H / 2 - 3}v6" stroke="#efe6cf" stroke-opacity=".35" stroke-width=".9"/>`) +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
