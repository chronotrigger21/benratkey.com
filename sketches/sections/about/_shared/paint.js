// The study's painter: kit meshes (room space, see furniture.js) drawn on a plain 2D canvas with the
// world's face colours (palette.js faceFill), projection (iso.js) and face order (build.js meshFaces),
// turned to any angle, like the knick-knack bench's turntable but for a whole room. Paper by day, a
// lamplit grade at night, Night moss outlines in dev mode.
//
//   const room = createPainter(canvas)
//   room.set(staticScene)            // the room: rebuilt only when something in it changes
//   room.draw({ turn, dyn, look, t, fit, screens, lampOn, dev })
//     turn     radians about z (0: the room's front toward the viewer, as built)
//     dyn      meshes added this frame (the pets, the snake), room space
//     look     live.js liveOf(): the fire, the sky, the dark
//     screens  { name: (g, q, ctx) => … } painters for faces tagged scr (defaults below)
//   room.P(p)  room point -> canvas px (after the last draw); room.hit(x, y) -> the top hit's id
//
// The static room is cached per angle and size: a frame that only moves the pets re-projects only
// them. Walls marked `wall` with an inward `normal` are left out when they face away (a cutaway).
import { proj, VIEW } from '../../../../site/world/iso.js';
import { faceFill, MATS } from '../../../../site/world/palette.js';
import { MOSS } from '../../../../site/world/devpal.js';
import { FRONT } from '../../../../site/world/knicks/kit.js';
import { hands } from './live.js';

const LAMP = '#f0a24a', FLICKER = '#f7c46d';
const hexA = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixH = (a, b, t) => { const A = hexA(a), B = hexA(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const grade = (h, g) => toHex(hexA(h).map((v, i) => v * g[i]));

/** Indoor light: [r, g, b] multipliers from the dark outside, the lamp and the fire. */
export function gradeOf(look, lampOn) {
  const d = look?.dark || 0;
  const fire = { lit: 0.24, low: 0.14, embers: 0.06, cold: 0 }[look?.fire] || 0;
  const warm = (lampOn ? 0.3 : 0) + fire;
  const night = [0.33, 0.37, 0.52];
  return [0, 1, 2].map((i) => Math.min(1, 1 + (night[i] - 1) * d + warm * d * [1, 0.74, 0.42][i]));
}

// ---------- cameras: the world's isometric view, or straight on (the tunnel book) ----------
export const ISO = { proj, view: VIEW, depth: (p) => p[0] + p[1] + p[2], turnFront: true };
/** Straight on, looking along -x (the room's front toward you), tipped down by `tilt` radians. */
export const frontCam = (tilt = 0) => {
  const c = Math.cos(tilt), s = Math.sin(tilt);
  return { proj: (x, y, z) => [-y, -(z * c - x * s)], view: [c, 0, s], depth: (p) => p[0] * c + p[2] * s, turnFront: false };
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function newell(pts) { const n = [0, 0, 0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(...n) || 1; return n.map((v) => v / l); }
const centroid = (pts) => { const c = [0, 0, 0]; for (const p of pts) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; } return c.map((v) => v / pts.length); };
/** build.js meshFaces with a camera: front faces only, normals out, decals after their base. */
function facesOf(mesh, cam) {
  const body = mesh.faces.filter((f) => !f.decal);
  const mc = centroid((body.length ? body : mesh.faces).flatMap((f) => f.p));
  const out = [];
  for (const f of mesh.faces) {
    let n = newell(f.p);
    const c = centroid(f.p);
    if (mesh.thin) { if (dot(n, cam.view) < 0) n = n.map((v) => -v); }
    else {
      if (dot(n, sub(c, mc)) < 0) n = n.map((v) => -v);
      if (dot(n, cam.view) <= 0.01) continue;
    }
    out.push({ f, n, depth: cam.depth(c) });
  }
  return out.sort((a, b) => (a.f.decal || 0) - (b.f.decal || 0) || a.depth - b.depth);
}
/** Face colours are lit in the world's frame; a straight-on camera relights them as if seen from the world's view. */
const toWorldN = (n, cam) => (cam.turnFront ? n : [(n[0] - n[1]) * Math.SQRT1_2, (n[0] + n[1]) * Math.SQRT1_2, n[2]]);
// a mesh sorts by its own faces; its decals (stones on a chimney, books on a shelf) would pull it forward
const depthOf = (m, cam) => {
  let s = 0, n = 0;
  for (const f of m.faces) if (!f.decal) for (const p of f.p) { s += cam.depth(p); n++; }
  if (!n) for (const f of m.faces) for (const p of f.p) { s += cam.depth(p); n++; }
  return (n ? s / n : 0) + (m.bias || 0);
};

export function createPainter(cv, cam = ISO) {
  let scene = { meshes: [], lamps: [], hits: [] }, version = 0;
  let cache = null; // { key, groups: [{ depth, items }], hits }
  let last = null;  // the last view: { P, turnFn }

  /** Room point -> rotated (world-like) point, about the scene's centre. */
  const rot = (turn, c) => { const a = turn + (cam.turnFront ? FRONT : 0), cs = Math.cos(a), sn = Math.sin(a); return (p) => [c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn, c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs, p[2]]; };

  /** Which walls face away at this angle (they lift away, with what hangs on them). */
  function culledOf(meshes, R) {
    const out = new Set();
    for (const m of meshes) {
      if (!m.wall) continue;
      const n = R([m.normal[0], m.normal[1], 0]), o = R([0, 0, 0]);
      if ((n[0] - o[0]) * cam.view[0] + (n[1] - o[1]) * cam.view[1] <= 0.05) out.add(m.wall);
    }
    return out;
  }
  let culled = new Set();
  function groupsOf(meshes, R, P, keepWalls) {
    const out = [];
    for (const m0 of meshes) {
      if (!keepWalls && (culled.has(m0.wall) || culled.has(m0.withWall))) continue;
      const m = { ...m0, faces: m0.faces.map((f) => ({ ...f, p: f.p.map(R) })) };
      const items = facesOf(m, cam).map(({ f, n }) => ({ pts: f.p.map(P), n: toWorldN(n, cam), mat: f.mat, cls: f.cls, scr: f.scr, thin: !!m.thin, decal: f.decal }));
      out.push({ depth: depthOf(m, cam), items });
    }
    return out;
  }

  /** The scale and offset that fit the scene at these turns into the canvas box. */
  function fitOf(turns, box, c) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const t of turns) {
      const R = rot(t, c);
      for (const m of scene.meshes) {
        if (m.wall && turns.length > 1) continue; // a turning room fits its furniture (walls come and go)
        for (const f of m.faces) for (const p of f.p) { const [X, Y] = cam.proj(...R(p)); if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
      }
    }
    const s = Math.min(box.w / (x1 - x0), box.h / (y1 - y0)) * (box.zoom || 1);
    const fx = box.focusX ?? (x0 + x1) / 2, fy = box.focusY ?? (y0 + y1) / 2;
    return { s, ox: box.x + box.w / 2 - fx * s, oy: box.y + box.h / 2 - fy * s, bounds: [x0, y0, x1, y1] };
  }

  /** A lamp on a wall that has lifted away (scene.room gives the walls' places). */
  const lampCulled = (l) => { const r = scene.room; if (!r || !culled.size) return false; return (culled.has('left') && l[1] > r.y1 - 14) || (culled.has('back') && l[0] < r.x0 + 14) || (culled.has('front') && l[0] > r.x1 - 14) || (culled.has('right') && l[1] < r.y0 + 14); };
  return {
    culled: () => culled,
    set(s) { scene = s; version++; cache = null; },
    get scene() { return scene; },
    /**
     * Draw. fit: { turns: [angles to fit at], box: { x, y, w, h, zoom, focusX, focusY } } in CSS px,
     * computed once per size and kept (pass the same object to keep the scale steady while turning).
     */
    draw({ turn = 0, dyn = [], look = null, t = 0, fit, screens = {}, lampOn = false, dev = false, bg = null, keepWalls = false, center = [0, 0], halos = [], state = {} }) {
      const w = cv.clientWidth, hh = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(hh * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); cache = null; }
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!fit.fixed && (!fit._v || fit._v !== version || fit._w !== w || fit._h !== hh)) { Object.assign(fit, fitOf(fit.turns || [turn], typeof fit.box === 'function' ? fit.box(w, hh) : fit.box, center), { _v: version, _w: w, _h: hh }); cache = null; }
      const { s, ox, oy } = fit;
      const R = rot(turn, center);
      const P = (p) => { const [X, Y] = cam.proj(p[0], p[1], p[2]); return [ox + X * s, oy + Y * s]; };
      const RP = (p) => P(R(p));
      const key = `${version}|${turn.toFixed(4)}|${s.toFixed(4)}|${ox.toFixed(1)}|${oy.toFixed(1)}|${keepWalls}`;
      if (!cache || cache.key !== key) { culled = keepWalls ? new Set() : culledOf(scene.meshes, R); cache = { key, groups: groupsOf(scene.meshes, R, P, keepWalls) }; }
      last = { RP, s, D: (p) => cam.depth(R(p)) };

      // the paper (or the dev void)
      g.clearRect(0, 0, w, hh);
      if (bg) { g.fillStyle = dev ? MOSS.bg : bg; g.fillRect(0, 0, w, hh); }

      const gr = dev ? null : gradeOf(look, lampOn);
      const flick = (Math.sin(t * 7.3) + Math.sin(t * 11.1) * 0.5 + 1.5) / 3;
      const blinkOn = Math.sin(t * 5) > 0.2;
      // merge the dynamic meshes into the cached order
      const dynG = groupsOf(dyn, R, P, true);
      const groups = dynG.length ? [...cache.groups, ...dynG].sort((a, b) => a.depth - b.depth) : cache.groups;
      const ctx = { t, look, dev, s, lampOn, flick, ...state };
      for (const gp of groups) {
        for (const it of gp.items) {
          const pts = it.pts;
          g.beginPath();
          g.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
          g.closePath();
          if (dev) {
            g.fillStyle = it.n[2] > 0.92 ? MOSS.voidTop : MOSS.voidSide; g.fill();
            g.lineWidth = 0.8; g.strokeStyle = it.mat === 'lamp' || it.cls === 'blink' ? MOSS.lines[4] : it.decal ? MOSS.lines[5] : MOSS.lines[0]; g.stroke();
          } else {
            let c;
            if (it.cls === 'flicker') c = mixH(LAMP, FLICKER, flick);
            else if (it.cls === 'blink') c = blinkOn ? '#9fe08a' : '#3d5a33';
            else if (it.mat === 'lamp') c = LAMP;
            else c = grade(MATS[it.mat]?.emit || faceFill(it.mat, it.n, 0), gr);
            g.fillStyle = c; g.fill();
            g.lineWidth = 0.6; g.strokeStyle = c; g.stroke();
          }
          if (it.scr) {
            const fn = screens[it.scr] || SCREENS[it.scr];
            if (fn) { g.save(); toQuad(g, pts); fn(g, pts, ctx); g.restore(); }
          }
        }
      }

      // light: warm pools round the lamps, the fire and any halos the concept adds
      const d = look?.dark || 0;
      if (!dev && d > 0.05) {
        g.globalCompositeOperation = 'screen';
        const pool = (p, r, a) => {
          const [x, y] = RP(p), R2 = r * s;
          const q = g.createRadialGradient(x, y, 0, x, y, R2);
          q.addColorStop(0, `rgba(255,205,140,${a})`); q.addColorStop(1, 'rgba(238,150,54,0)');
          g.fillStyle = q; g.beginPath(); g.arc(x, y, R2, 0, Math.PI * 2); g.fill();
        };
        for (const l of scene.lamps) if (!lampCulled(l)) pool(l, 9, 0.45 * d);
        for (const hl of halos) if (!culled.has(hl.wall)) pool(hl.at, hl.r, hl.a * d);
        g.globalCompositeOperation = 'source-over';
      } else if (dev) {
        for (const l of [...scene.lamps, ...halos.map((x) => x.at)]) { const [x, y] = RP(l); g.fillStyle = MOSS.lines[4]; g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); }
      }
      return RP;
    },
    /** Room point -> canvas CSS px, at the last draw's angle and scale. */
    P: (p) => (last ? last.RP(p) : [0, 0]),
    scale: () => last?.s || 1,
    /** The hit under (x, y): the nearest-to-viewer box of projected points that contains it. */
    hit(x, y, extra = [], pad = 4) {
      if (!last) return null;
      const cands = [];
      for (const hh of [...scene.hits, ...extra]) {
        if (culled.has(hh.wall) || culled.has(hh.withWall)) continue; // on a wall that's lifted away
        const hull = hull2(hh.pts.map((p) => last.RP(p)));
        const d = outside(hull, x, y);
        if (d > pad) continue;
        const ds = hh.pts.map(last.D);
        cands.push({ hh, score: area(hull) + d * 400, near: Math.max(...ds), far: Math.min(...ds) });
      }
      // one wholly behind another under the finger is hidden by it (a book on the shelf behind the desk);
      // of the rest, the smallest outline wins (a book beats the shelf, the mushroom only on the mushroom)
      let best = null, bd = Infinity;
      for (const c of cands) {
        if (cands.some((o) => o !== c && c.near < o.far - 0.5)) continue;
        if (c.score < bd) { bd = c.score; best = c.hh; }
      }
      return best;
    },
    /** A hit's screen box { x, y, w, h, cx, cy }. */
    boxOf(hh) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of hh.pts) { const [X, Y] = last.RP(p); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
    },
  };
}

/** Map the unit square onto a screen quad [tl, tr, br, bl] (a parallelogram in this projection) and clip to it. */
function toQuad(g, q) {
  g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); g.clip();
  const a = q[0], b = q[1], d = q[q.length - 1];
  g.transform(b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1], a[0], a[1]);
}
const unitPx = (q) => 1 / Math.max(1, Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]));

// ======================================================================
//  The default screens
// ======================================================================
export const SCREENS = {
  /** The window: the world's sky, its weather, the lighthouse beam at night, cranes after the code. */
  window(g, q, { look, t, dev }) {
    const [top, bot] = look?.sky || ['#cad6c3', '#efe6d2'];
    if (dev) { g.fillStyle = MOSS.bg; g.fillRect(0, 0, 1, 1); }
    else { const gr = g.createLinearGradient(0, 0, 0, 1); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); }
    // the far shore: a low strip of land and the sea
    g.fillStyle = dev ? '#16241a' : mixH(bot, '#55633e', 0.55); g.beginPath(); g.moveTo(0, 0.78); g.quadraticCurveTo(0.3, 0.7, 0.62, 0.76); g.lineTo(1, 0.72); g.lineTo(1, 1); g.lineTo(0, 1); g.fill();
    g.fillStyle = dev ? '#0f1811' : mixH(bot, '#5b8aa0', 0.35); g.fillRect(0, 0.84, 1, 0.16);
    // the lighthouse's beam, sweeping past at night
    if (look?.dark > 0.4) {
      const ph = (t / 7) % 1, x = -0.4 + ph * 1.8;
      const gb = g.createLinearGradient(x - 0.25, 0, x + 0.25, 0);
      gb.addColorStop(0, 'rgba(255,230,170,0)'); gb.addColorStop(0.5, `rgba(255,230,170,${0.32 * look.dark})`); gb.addColorStop(1, 'rgba(255,230,170,0)');
      g.fillStyle = gb; g.beginPath(); g.moveTo(x - 0.05, 0.62); g.lineTo(x + 0.3, 0); g.lineTo(x - 0.3, 0); g.fill();
    }
    // weather: rain streaks, snow dots, fog wash; snow on the ground below in winter
    const px = unitPx(q);
    if (look?.rain > 0.2) { g.strokeStyle = dev ? 'rgba(174,191,143,0.5)' : 'rgba(255,255,255,0.5)'; g.lineWidth = px; for (let i = 0; i < 26; i++) { const x = (i * 0.137 + t * 0.4) % 1, y = (i * 0.31 + t * 1.6) % 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 0.03, y + 0.09); g.stroke(); } }
    if (look?.snow > 0.2) { g.fillStyle = '#fbf8f0'; for (let i = 0; i < 30; i++) { const x = (i * 0.173 + Math.sin(t * 0.7 + i) * 0.02) % 1, y = (i * 0.29 + t * 0.12) % 1; g.beginPath(); g.arc(x, y, 2.2 * px, 0, 7); g.fill(); } }
    if (look?.snowCover > 0.3) { g.fillStyle = 'rgba(251,248,240,0.85)'; g.beginPath(); g.moveTo(0, 0.8); g.quadraticCurveTo(0.3, 0.73, 0.62, 0.79); g.lineTo(1, 0.75); g.lineTo(1, 0.84); g.lineTo(0, 0.84); g.fill(); }
    if (look?.fog > 0.3) { g.fillStyle = `rgba(235,231,220,${0.5 * look.fog})`; g.fillRect(0, 0, 1, 1); }
    if (look?.cranes != null) crane(g, look.cranes, px, dev);
  },
  /** The fire: logs and flames by the hour (live.js fireOf), embers late, a cold grate in summer. */
  fire(g, q, { look, t, dev }) {
    const st = look?.fire || 'lit', px = unitPx(q);
    // the grate and two logs
    g.fillStyle = dev ? '#0a110c' : '#1b1612'; g.fillRect(0, 0, 1, 1);
    g.fillStyle = dev ? '#66764f' : '#5a3a22';
    g.beginPath(); g.ellipse(0.42, 0.86, 0.3, 0.07, -0.08, 0, 7); g.fill();
    g.beginPath(); g.ellipse(0.6, 0.8, 0.28, 0.065, 0.14, 0, 7); g.fill();
    g.strokeStyle = dev ? '#8e9e77' : '#2b2a2e'; g.lineWidth = 2.5 * px;
    g.beginPath(); g.moveTo(0.12, 0.95); g.lineTo(0.88, 0.95); g.stroke();
    if (st === 'cold') { g.fillStyle = dev ? '#3d4a35' : '#3a3530'; g.beginPath(); g.ellipse(0.5, 0.93, 0.32, 0.04, 0, 0, 7); g.fill(); return; }
    // embers: a glow on the logs; low and lit: flames on top
    const glow = st === 'embers' ? 0.55 : 1;
    const eg = g.createRadialGradient(0.5, 0.85, 0, 0.5, 0.85, 0.45);
    eg.addColorStop(0, dev ? `rgba(245,168,78,${0.7 * glow})` : `rgba(240,120,40,${0.75 * glow})`); eg.addColorStop(1, 'rgba(240,120,40,0)');
    g.fillStyle = eg; g.fillRect(0, 0.4, 1, 0.6);
    if (st === 'embers') { g.fillStyle = dev ? MOSS.lines[4] : '#f0a24a'; for (let i = 0; i < 9; i++) { const a = (Math.sin(t * 2 + i * 1.7) + 1) / 2; g.globalAlpha = 0.4 + a * 0.6; g.beginPath(); g.arc(0.25 + (i * 0.067) % 0.5, 0.82 + (i % 3) * 0.03, 1.6 * px, 0, 7); g.fill(); } g.globalAlpha = 1; return; }
    const H = st === 'low' ? 0.42 : 0.72;
    const tongues = st === 'low' ? 4 : 6;
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = dev ? (layer ? MOSS.lines[2] : MOSS.lines[4]) : layer ? '#f7c46d' : '#e8792f';
      for (let i = 0; i < tongues; i++) {
        const x = 0.22 + (i / (tongues - 1)) * 0.56, ph = t * (3 + i * 0.7) + i * 2.1;
        const hgt = H * (layer ? 0.55 : 1) * (0.65 + 0.35 * Math.sin(ph) * Math.sin(ph * 0.53 + 1));
        const wd = (layer ? 0.06 : 0.1) * (st === 'low' ? 0.8 : 1);
        g.beginPath(); g.moveTo(x - wd, 0.82); g.quadraticCurveTo(x - wd * 0.8, 0.82 - hgt * 0.5, x + Math.sin(ph * 1.3) * 0.03, 0.82 - hgt); g.quadraticCurveTo(x + wd * 0.8, 0.82 - hgt * 0.5, x + wd, 0.82); g.fill();
      }
    }
  },
  /** The mantel clock: the visitor's own hour; `spin` (radians) winds the hands backwards. */
  clock(g, q, { look, dev, clockSpin = 0 }) {
    const px = unitPx(q);
    g.fillStyle = dev ? MOSS.voidSide : '#fbf8f0'; g.beginPath(); g.ellipse(0.5, 0.5, 0.47, 0.47, 0, 0, 7); g.fill();
    g.strokeStyle = dev ? MOSS.lines[0] : '#2b2a2e'; g.lineWidth = 1.2 * px; g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(0.5 + Math.sin(a) * 0.38, 0.5 - Math.cos(a) * 0.38); g.lineTo(0.5 + Math.sin(a) * 0.43, 0.5 - Math.cos(a) * 0.43); g.stroke(); }
    const [ha, ma] = hands(look?.hour ?? 12);
    const hand = (a, L, wd) => { g.lineWidth = wd * px; g.beginPath(); g.moveTo(0.5, 0.5); g.lineTo(0.5 + Math.sin(a) * L, 0.5 - Math.cos(a) * L); g.stroke(); };
    g.strokeStyle = dev ? MOSS.lines[4] : '#2b2a2e';
    hand(ha - clockSpin / 12, 0.24, 2.2); hand(ma - clockSpin, 0.36, 1.4);
  },
  /** The monitor: a dark screen with a prompt and a blinking cursor (it opens the console). */
  monitor(g, q, { t, dev, look }) {
    const px = unitPx(q);
    g.fillStyle = dev ? '#0a110c' : '#151d17'; g.fillRect(0, 0, 1, 1);
    const glow = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.75); glow.addColorStop(0, 'rgba(174,191,143,0.18)'); glow.addColorStop(1, 'rgba(174,191,143,0)'); g.fillStyle = glow; g.fillRect(0, 0, 1, 1);
    g.fillStyle = dev ? MOSS.lines[4] : '#aebf8f';
    const lh = 0.13;
    for (let i = 0; i < 4; i++) g.fillRect(0.1, 0.14 + i * lh, (i === 3 ? 0.18 : 0.3 + ((i * 37) % 5) * 0.08), lh * 0.42);
    if (Math.sin(t * 4) > 0) g.fillRect(0.31, 0.14 + 3 * lh, 0.06, lh * 0.5);
    void px; void look;
  },
  /** The handheld: a dark screen; awake, a tiny hex map (Unciv). */
  handheld(g, q, { t, dev, handheldOn = false }) {
    g.fillStyle = dev ? '#0a110c' : '#1d241e'; g.fillRect(0, 0, 1, 1);
    if (!handheldOn) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0.1, 0.1, 0.25, 0.8); return; }
    const C = ['#55633e', '#929c63', '#5b8aa0', '#d9a93b', '#929c63', '#5b8aa0', '#55633e', '#b3bb90'];
    const r = 0.085;
    for (let row = 0; row < 7; row++) for (let col = 0; col < 7; col++) {
      const x = 0.08 + col * r * 1.5, y = 0.06 + row * r * 1.7 + (col % 2) * r * 0.85;
      g.fillStyle = dev ? (((row + col) % 3) ? MOSS.voidSide : MOSS.lines[5]) : C[(row * 3 + col * 5) % C.length];
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); } g.fill();
    }
    // a unit, blinking
    if (Math.sin(t * 5) > -0.3) { g.fillStyle = dev ? MOSS.lines[4] : '#c8372d'; g.beginPath(); g.arc(0.08 + 3 * r * 1.5, 0.06 + 3 * r * 1.7 + r * 0.85, r * 0.45, 0, 7); g.fill(); }
  },
  /** The breadboard: eight LEDs counting up in binary, one a second (Bit by Bit). */
  breadboard(g, q, { t, dev }) {
    const px = unitPx(q), n = Math.floor(t) % 256;
    g.fillStyle = dev ? '#0a110c' : '#efe6d2'; g.fillRect(0, 0, 1, 1);
    // the power rails and a few jumper wires
    g.strokeStyle = dev ? MOSS.lines[5] : '#c8372d'; g.lineWidth = 1.2 * px; g.beginPath(); g.moveTo(0.1, 0.06); g.lineTo(0.1, 0.94); g.stroke();
    g.strokeStyle = dev ? MOSS.lines[5] : '#2f62c0'; g.beginPath(); g.moveTo(0.9, 0.06); g.lineTo(0.9, 0.94); g.stroke();
    for (let i = 0; i < 8; i++) {
      const on = (n >> (7 - i)) & 1, y = 0.08 + i * 0.12;
      g.fillStyle = on ? (dev ? MOSS.lines[4] : '#ff6a3d') : dev ? MOSS.voidSide : '#7a2e28';
      g.beginPath(); g.arc(0.5, y + 0.04, 0.16, 0, 7); g.fill();
      if (on && !dev) { g.fillStyle = 'rgba(255,190,120,0.55)'; g.beginPath(); g.arc(0.5, y + 0.04, 0.3, 0, 7); g.fill(); }
    }
  },
  /** Claude's sticker on the monitor: the spark, in terracotta on cream. */
  'claude-sticker'(g, q, { dev }) {
    g.fillStyle = dev ? MOSS.voidSide : '#f5eedd'; g.beginPath(); g.ellipse(0.5, 0.5, 0.5, 0.5, 0, 0, 7); g.fill();
    spark(g, 0.5, 0.5, 0.42, dev ? MOSS.lines[4] : '#c4603f');
  },
};

/** The Claude spark, drawn flat (a postcard, a sticker): tapered rays round a centre. */
export function spark(g, cx, cy, r, col, n = 10) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2, L = r * (i % 2 ? 0.78 : 1), w = r * 0.16;
    const ca = Math.cos(a), sa = Math.sin(a);
    g.beginPath();
    g.moveTo(cx + ca * r * 0.12 - sa * w, cy + sa * r * 0.12 + ca * w);
    g.lineTo(cx + ca * L - sa * w * 0.3, cy + sa * L + ca * w * 0.3);
    g.lineTo(cx + ca * L + sa * w * 0.3, cy + sa * L - ca * w * 0.3);
    g.lineTo(cx + ca * r * 0.12 + sa * w, cy + sa * r * 0.12 - ca * w);
    g.fill();
  }
  g.beginPath(); g.arc(cx, cy, r * 0.18, 0, 7); g.fill();
}

/** Paper cranes crossing the window (the Konami code): p 0..1 along their flight. */
function crane(g, p, px, dev) {
  g.fillStyle = dev ? MOSS.lines[2] : '#fbf8f0';
  g.strokeStyle = dev ? MOSS.lines[0] : '#7a7356'; g.lineWidth = px;
  for (let i = 0; i < 3; i++) {
    const x = -0.3 + (p * 1.6) - i * 0.18, y = 0.25 + i * 0.12 + Math.sin(p * 9 + i) * 0.03;
    const flap = Math.sin(p * 40 + i * 2) * 0.05;
    g.beginPath(); g.moveTo(x - 0.08, y); g.lineTo(x + 0.08, y - 0.01); g.lineTo(x, y - 0.06 - flap); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 0.05, y); g.lineTo(x + 0.04, y); g.lineTo(x - 0.01, y + 0.04 + flap); g.closePath(); g.fill(); g.stroke();
  }
}

// ---------- hit outlines: the convex hull of a hit's projected points ----------
function hull2(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const area = (h) => { let a = 0; for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
/** 0 inside the hull, else the distance to its edge. */
function outside(h, x, y) {
  if (h.length < 3) return h.length ? Math.hypot(h[0][0] - x, h[0][1] - y) : Infinity;
  let inside = true, dmin = Infinity;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length];
    if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) inside = false;
    const L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L));
    dmin = Math.min(dmin, Math.hypot(a[0] + t * (b[0] - a[0]) - x, a[1] + t * (b[1] - a[1]) - y));
  }
  return inside ? 0 : dmin;
}
