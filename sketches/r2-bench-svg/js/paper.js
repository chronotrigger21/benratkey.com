// Paper renderer for r2-bench-svg: r1-03's render-paper.js painter's order, with every live effect
// removed so each island is one static paint chunk:
//   - blurred shadows are not drawn here: each becomes a "bake job" (bake.js renders it once into a
//     bitmap). Shadows that r1-03 clipped to a tier top become ONE path per tier, the tier's top
//     polygon filled with a pattern of the baked bitmap, so the clip edge stays vector-crisp without
//     a clip-path;
//   - translucent things use fill-opacity / stroke-opacity, never `opacity`;
//   - animated faces (.blink / .flicker) stay in place in their base colour, and an overlay copy
//     carries the animation (an opacity loop on its own tiny layer, see main.js);
//   - lamp glows and the lighthouse beam are returned as data, built as HTML layers by main.js.
import { proj, VIEW, dot, newell, centroid, hull, shadowOf, path3, path2 } from './iso.js';
import { faceFill, mix, WATER } from './palette.js';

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

/** Paths for a mesh; animated faces are also pushed to `anim` for the overlay. */
export function meshSVG(mesh, jitter = true, anim = null) {
  return meshFaces(mesh).map(({ f, n }) => {
    const fill = faceFill(f.mat, n, jitter ? jit() : 0);
    const d = path3(f.p);
    if (anim && (f.cls === 'blink' || f.cls === 'flicker')) anim.push({ d, cls: f.cls });
    return `<path d="${d}" fill="${fill}" stroke="${fill}"/>`;
  }).join('');
}

const propVerts = (p) => p.meshes.flatMap((m) => m.faces.flatMap((f) => f.p));
const proj2 = (pts, z) => pts.map(([x, y]) => proj(x, y, z));

/**
 * One island. Returns
 *   body      the paper SVG markup (painter's order), with `<path fill="url(#ID)">` slots for the
 *             baked tier shadows; `defsFor(urls)` builds the matching <pattern>s once bitmaps exist
 *   water     foam rings (vector) for the sea layer
 *   jobs      bake jobs: { id, shapes:[{pts, color, sigma}], cover? } in projected coordinates
 *   lamps, beam, anim, bbox, labelAt, landmarks, hullPts (for hit testing)
 */
export function renderIsland(isl) {
  let body = '', water = '';
  const id = isl.id;
  const jobs = [];
  const anim = [];
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  const all = [];
  const grow = (x, y, z) => { const [X, Y] = proj(x, y, z); all.push([X, Y]); bb[0] = Math.min(bb[0], X); bb[1] = Math.min(bb[1], Y); bb[2] = Math.max(bb[2], X); bb[3] = Math.max(bb[3], Y); };

  // --- on the water: foam rings (vector) + the island's soft drop shadow (baked) ---
  const t0 = isl.tiers[0], c0 = t0.center;
  const ring = (k) => t0.poly.map(([x, y]) => [c0[0] + (x - c0[0]) * k, c0[1] + (y - c0[1]) * k]);
  water += `<path d="${path2(ring(1 + 16 / isl.r))}" fill="${WATER.light}" fill-opacity=".5"/>`;
  water += `<path d="${path2(ring(1 + 6 / isl.r))}" fill="${WATER.foam}" fill-opacity=".75"/>`;
  const sp = [];
  isl.tiers.forEach((t) => t.poly.forEach((p) => { sp.push(p); sp.push(shadowOf([p[0], p[1], t.z0 + t.h], 0)); }));
  const wShapes = [{ pts: proj2(hull(sp), 0), color: [36, 51, 46, 0.42], sigma: 7 }];
  for (const p of isl.props.filter((p) => p.water)) {
    wShapes.push({ pts: proj2(hull(propVerts(p).map((v) => shadowOf(v, 0))), 0), color: [36, 51, 46, 0.28], sigma: 1.3 });
  }
  jobs.push({ id: `w-${id}`, shapes: wShapes, kind: 'water' });

  // shadows landing on each tier's top: [prop shadows on k] + [cast shadow of tier k+1]
  const landing = isl.tiers.map(() => []);
  isl.tiers.forEach((t, k) => {
    if (k === 0) return;
    const ztop = t.z0 + t.h;
    const s = [];
    t.poly.forEach((p) => { s.push(p); s.push(shadowOf([p[0], p[1], ztop], t.z0)); });
    landing[k - 1].push({ pts: proj2(hull(s), t.z0), color: [42, 31, 16, 0.38], sigma: 2.6 });
  });

  const deferred = [];
  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    t.poly.forEach(([x, y]) => { grow(x, y, ztop); grow(x, y, t.z0); });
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
    const topD = path2(t.poly, ztop);
    body += `<path d="${topD}" fill="${top}" stroke="${mix(top, '#fffaf0', 0.5)}" class="cut"/>`;

    const mine = isl.props.filter((p) => p.tier === k && !p.water);
    for (const p of mine) {
      const v = propVerts(p);
      v.forEach((q) => grow(...q));
      landing[k].push({ pts: proj2(hull(v.map((q) => shadowOf(q, p.base[2]))), p.base[2]), color: [42, 31, 16, 0.34], sigma: 1.3 });
    }
    if (landing[k].length) {
      // one path = the tier top, filled with the baked shadows (the pattern is the clip)
      const jid = `s-${id}-${k}`;
      jobs.push({ id: jid, shapes: landing[k], cover: proj2(t.poly, ztop), kind: 'tier' });
      body += `<path d="${topD}" fill="url(#${jid})"/>`;
    }
    const next = isl.tiers[k + 1];
    const nextMaxY = next ? Math.max(...next.poly.map(([x, y]) => proj(x, y, next.z0)[1])) : Infinity;
    mine.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
    for (const p of mine) {
      if (proj(...p.base)[1] > nextMaxY) deferred.push(p);
      else body += p.meshes.map((m) => meshSVG(m, true, anim)).join('');
    }
  });
  deferred.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
  for (const p of deferred) body += p.meshes.map((m) => meshSVG(m, true, anim)).join('');
  for (const p of isl.props.filter((p) => p.water)) { body += p.meshes.map((m) => meshSVG(m, true, anim)).join(''); propVerts(p).forEach((q) => grow(...q)); }

  for (const [a, b] of isl.wires) {
    const A = proj(...a), B = proj(...b);
    const sag = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.12 + 2;
    body += `<path class="wire" d="M${f1(A[0])} ${f1(A[1])}Q${f1((A[0] + B[0]) / 2)} ${f1((A[1] + B[1]) / 2 + sag)} ${f1(B[0])} ${f1(B[1])}"/>`;
  }
  const lamps = [];
  let beam = null;
  for (const p of isl.props) {
    for (const l of p.lamps || []) lamps.push({ at: proj(...l), r: p.beam ? 16 : 9, wr: p.beam ? 12 : 7 });
    if (p.beam) beam = { at: proj(...p.beam) };
  }

  const [lx] = proj(...c0);
  const labelY = Math.max(...t0.poly.map(([x, y]) => proj(x, y, 0)[1])) + 16;
  const landmarks = isl.props.filter((p) => p.label).map((p) => {
    const v = propVerts(p);
    const ztop = Math.max(...v.map((q) => q[2]));
    return { label: p.label, at: proj(p.base[0], p.base[1], ztop + 2) };
  });
  return { body, water, jobs, anim, lamps, beam, bbox: bb, hullPts: hull(all), labelAt: [lx, labelY], landmarks };
}

/** The pattern defs for the baked tier shadows (once their bitmaps exist). */
export function patternDefs(jobs, baked) {
  return jobs.filter((j) => j.kind === 'tier' && baked[j.id]).map((j) => {
    const b = baked[j.id];
    return `<pattern id="${j.id}" patternUnits="userSpaceOnUse" x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}"><image href="${b.url}" width="${f1(b.w)}" height="${f1(b.h)}" preserveAspectRatio="none"/></pattern>`;
  }).join('');
}

/** The paper-wave tiles as CSS background images (one tile each, moved by a compositor animation). */
export function waveTile(which) {
  const sliver = (x, y, w, h) => `M${x} ${y}q${w / 2} ${-h} ${w} 0q${-w / 2} ${-h * 0.4} ${-w} 0Z`;
  const [W, H, list, fill] = which === 'A'
    ? [240, 140, [[20, 30, 46, 5], [130, 82, 38, 4.5], [176, 22, 30, 4], [58, 112, 52, 5.5]], WATER.light]
    : [330, 190, [[40, 60, 28, 3.5], [200, 146, 34, 4], [262, 40, 22, 3], [120, 170, 18, 2.6]], WATER.lighter];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    list.map(([x, y, w, h]) => `<path d="${sliver(x + 0.8, y + 1.7, w, h)}" fill="${WATER.edge}" fill-opacity=".7"/><path d="${sliver(x, y, w, h)}" fill="${fill}"/>`).join('') + `</svg>`;
  return { url: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, W, H };
}
