// Papercraft renderer: turns geometry.js data into SVG markup.
// Painter's order per island: tier by tier (cast shadow on the tier below -> side walls with a
// coloured top-sheet band and lamination lines -> top face with a light cut edge -> prop
// shadows -> props), then props that sit in front of higher tiers, then wires and lamp glows.
import { proj, VIEW, dot, newell, centroid, hull, shadowOf, path3, path2 } from './iso.js';
import { faceFill, mix, MATS, WATER } from './palette.js';

let js = 7;
const jit = () => { js = (js * 16807) % 2147483647; return (js / 2147483647 - 0.5) * 0.09; };
const f1 = (v) => v.toFixed(1);

export function meshFaces(mesh) {
  const mc = centroid(mesh.faces.flatMap((f) => f.p));
  const out = [];
  for (const f of mesh.faces) {
    let n = newell(f.p);
    const c = centroid(f.p);
    if (mesh.thin) { if (dot(n, VIEW) < 0) n = n.map((v) => -v); }
    else {
      if (dot(n, [c[0] - mc[0], c[1] - mc[1], c[2] - mc[2]]) < 0) n = n.map((v) => -v);
      if (dot(n, VIEW) <= 0.01) continue;
    }
    out.push({ f, n, depth: c[0] + c[1] + c[2] });
  }
  return out.sort((a, b) => a.depth - b.depth);
}

export function meshSVG(mesh, jitter = true) {
  return meshFaces(mesh).map(({ f, n }) => {
    const fill = faceFill(f.mat, n, jitter ? jit() : 0);
    return `<path d="${path3(f.p)}" fill="${fill}" stroke="${fill}"${f.cls ? ` class="${f.cls}"` : ''}/>`;
  }).join('');
}

const propSVG = (p) => p.meshes.map(meshSVG).join('');
const propVerts = (p) => p.meshes.flatMap((m) => m.faces.flatMap((f) => f.p));

export function renderIsland(isl, defs) {
  let body = '', water = '';
  const id = isl.id;
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  const grow = (x, y, z) => { const [X, Y] = proj(x, y, z); bb[0] = Math.min(bb[0], X); bb[1] = Math.min(bb[1], Y); bb[2] = Math.max(bb[2], X); bb[3] = Math.max(bb[3], Y); };

  // --- on the water: foam rings and the island's soft drop shadow ---
  const t0 = isl.tiers[0], c0 = t0.center;
  const ring = (k) => t0.poly.map(([x, y]) => [c0[0] + (x - c0[0]) * k, c0[1] + (y - c0[1]) * k]);
  water += `<path d="${path2(ring(1 + 16 / isl.r))}" fill="${WATER.light}" opacity=".5"/>`;
  water += `<path d="${path2(ring(1 + 6 / isl.r))}" fill="${WATER.foam}" opacity=".75"/>`;
  const sp = [];
  isl.tiers.forEach((t) => t.poly.forEach((p) => { sp.push(p); sp.push(shadowOf([p[0], p[1], t.z0 + t.h], 0)); }));
  water += `<path d="${path2(hull(sp))}" fill="${WATER.shadow}" opacity=".42" filter="url(#blurL)"/>`;
  for (const p of isl.props.filter((p) => p.water)) {
    water += `<path d="${path2(hull(propVerts(p).map((v) => shadowOf(v, 0))))}" fill="${WATER.shadow}" opacity=".28" filter="url(#blurS)"/>`;
  }

  // --- the card layers ---
  const deferred = [];
  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    t.poly.forEach(([x, y]) => { grow(x, y, ztop); grow(x, y, t.z0); });
    defs.push(`<clipPath id="c-${id}-${k}"><path d="${path2(t.poly, ztop)}"/></clipPath>`);
    if (k > 0) {
      const s = [];
      t.poly.forEach((p) => { s.push(p); s.push(shadowOf([p[0], p[1], ztop], t.z0)); });
      body += `<path d="${path2(hull(s), t.z0)}" fill="#2a1f10" opacity=".38" filter="url(#blurM)" clip-path="url(#c-${id}-${k - 1})"/>`;
    }
    const sides = [];
    t.poly.forEach((a, i) => {
      const b = t.poly[(i + 1) % t.poly.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      const n = [dy / l, -dx / l, 0];
      if (n[0] + n[1] > 0.02) sides.push({ a, b, n, d: a[0] + a[1] + b[0] + b[1] });
    });
    sides.sort((p, q) => p.d - q.d);
    const band = Math.min(1.5, t.h * 0.2);
    let lam = '';
    for (const s of sides) {
      const { a, b, n } = s;
      const fill = faceFill(t.side, n, jit());
      body += `<path d="${path3([[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop - band], [a[0], a[1], ztop - band]])}" fill="${fill}" stroke="${fill}"/>`;
      const bf = faceFill(t.top, n, 0);
      body += `<path d="${path3([[a[0], a[1], ztop - band], [b[0], b[1], ztop - band], [b[0], b[1], ztop], [a[0], a[1], ztop]])}" fill="${bf}" stroke="${bf}"/>`;
      for (let zz = t.z0 + 2.4; zz < ztop - band - 0.8; zz += 2.4) {
        const [X1, Y1] = proj(a[0], a[1], zz), [X2, Y2] = proj(b[0], b[1], zz);
        lam += `M${f1(X1)} ${f1(Y1)}L${f1(X2)} ${f1(Y2)}`;
      }
    }
    if (lam) body += `<path d="${lam}" class="lam"/>`;
    const top = faceFill(t.top, [0, 0, 1], jit());
    body += `<path d="${path2(t.poly, ztop)}" fill="${top}" stroke="${mix(top, '#fffaf0', 0.5)}" class="cut"/>`;

    // props standing on this tier
    const mine = isl.props.filter((p) => p.tier === k && !p.water);
    for (const p of mine) {
      const v = propVerts(p);
      v.forEach((q) => grow(...q));
      body += `<path d="${path2(hull(v.map((q) => shadowOf(q, p.base[2]))), p.base[2])}" fill="#2a1f10" opacity=".34" filter="url(#blurS)" clip-path="url(#c-${id}-${k})"/>`;
    }
    const next = isl.tiers[k + 1];
    const nextMaxY = next ? Math.max(...next.poly.map(([x, y]) => proj(x, y, next.z0)[1])) : Infinity;
    mine.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
    for (const p of mine) {
      if (proj(...p.base)[1] > nextMaxY) deferred.push(p);
      else body += propSVG(p);
    }
  });
  deferred.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
  for (const p of deferred) body += propSVG(p);
  for (const p of isl.props.filter((p) => p.water)) { body += propSVG(p); propVerts(p).forEach((q) => grow(...q)); }

  // telegraph wires (the Writing island's line runs off into the sea)
  for (const [a, b] of isl.wires) {
    const A = proj(...a), B = proj(...b);
    const sag = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.12 + 2;
    body += `<path class="wire" d="M${f1(A[0])} ${f1(A[1])}Q${f1((A[0] + B[0]) / 2)} ${f1((A[1] + B[1]) / 2 + sag)} ${f1(B[0])} ${f1(B[1])}"/>`;
  }
  // lamp glows + lighthouse beam
  for (const p of isl.props) {
    for (const l of p.lamps || []) { const [X, Y] = proj(...l); body += `<circle class="glow" cx="${f1(X)}" cy="${f1(Y)}" r="${p.beam ? 16 : 9}" fill="url(#glow)"/>`; }
    if (p.beam) body += `<path class="beam" data-x="${p.beam[0]}" data-y="${p.beam[1]}" data-z="${p.beam[2]}" fill="#fff6dc"/>`;
  }

  const [lx] = proj(...c0);
  const labelY = Math.max(...t0.poly.map(([x, y]) => proj(x, y, 0)[1])) + 16;
  const landmarks = isl.props.filter((p) => p.label).map((p) => {
    const v = propVerts(p);
    const ztop = Math.max(...v.map((q) => q[2]));
    return { label: p.label, at: proj(p.base[0], p.base[1], ztop + 2) };
  });
  return { body, water, bbox: bb, labelAt: [lx, labelY], landmarks };
}

/** Shared <defs>: blur filters, glow gradients and the drifting paper-wave patterns. */
export function paperDefs() {
  const sliver = (x, y, w, h) => `M${x} ${y}q${w / 2} ${-h} ${w} 0q${-w / 2} ${-h * 0.4} ${-w} 0Z`;
  const layer = (id, wdt, hgt, list, fill) =>
    `<pattern id="${id}" width="${wdt}" height="${hgt}" patternUnits="userSpaceOnUse">` +
    list.map(([x, y, w, h]) => `<path d="${sliver(x + 0.8, y + 1.7, w, h)}" fill="${WATER.edge}" opacity=".7"/><path d="${sliver(x, y, w, h)}" fill="${fill}"/>`).join('') +
    `</pattern>`;
  return `
    <filter id="blurS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.3"/></filter>
    <filter id="blurM" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter>
    <filter id="blurL" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd08a" stop-opacity=".75"/><stop offset=".4" stop-color="#f0a24a" stop-opacity=".25"/><stop offset="1" stop-color="#f0a24a" stop-opacity="0"/></radialGradient>
    <linearGradient id="beamGrad" gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".55"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>
    <radialGradient id="vignette" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="${WATER.shadow}" stop-opacity="0"/><stop offset="1" stop-color="${WATER.shadow}" stop-opacity=".35"/></radialGradient>
    ${layer('waveA', 240, 140, [[20, 30, 46, 5], [130, 82, 38, 4.5], [176, 22, 30, 4], [58, 112, 52, 5.5]], WATER.light)}
    ${layer('waveB', 330, 190, [[40, 60, 28, 3.5], [200, 146, 34, 4], [262, 40, 22, 3], [120, 170, 18, 2.6]], WATER.lighter)}
  `;
}
