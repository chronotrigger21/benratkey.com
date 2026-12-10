// r3-06: the pop-up's card kit. Pieces are built from the world's own primitives (geometry.js:
// box, cyl, prism, thin...) plus `slab`, a flat card cut from an outline, and turned into three.js
// meshes coloured with the world's card stocks (palette.js MATS: top / lo / hi). The world bakes a
// face's colour once, because its faces never move; pop-up cards turn, so the same lo/hi ramp is
// computed live from each face's current normal (PAPER_FS below), and a face that lies flat takes
// the stock's `top` colour, exactly as a tier top does on the island.
//
// Frames: every piece is built STANDING in its own frame, hinge along local x at the origin, the
// card rising in local +z and its printed face toward local -y. The rig (rig.js) turns it.
import * as THREE from 'three';
import { MATS } from '../palette.js';
import { newell } from '../iso.js';

export const T = 1.6;       // card thickness (design units)
export const DECO = 0.7;    // a glued-on detail's thickness

// ---------- outlines (2D, in the card's x/z plane) ----------
export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const circle = (cx, cz, r, n = 14, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
/** A door or window with a round top. */
export function arch(x0, z0, x1, z1, n = 8) {
  const r = (x1 - x0) / 2, cx = x0 + r, zc = z1 - r, pts = [[x0, z0], [x1, z0], [x1, zc]];
  for (let i = 1; i < n; i++) { const a = (i / n) * Math.PI; pts.push([cx + Math.cos(a) * r, zc + Math.sin(a) * r]); }
  pts.push([x0, zc]);
  return pts;
}
/** A dome (mushroom cap): flat-ish underside with turned-down lips, rounded top. */
export function dome(cx, z0, w, h, lip = 0.12, n = 16) {
  const pts = [[cx - w / 2 * (1 - lip * 0.6), z0], [cx + w / 2 * (1 - lip * 0.6), z0]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    const k = Math.pow(Math.sin(a), 0.75);
    pts.push([cx + Math.cos(a) * w / 2, z0 + h * lip + k * h * (1 - lip)]);
  }
  return pts;
}
/** A papercraft conifer: a trunk and stacked triangles, as one outline. */
export function conifer(cx, z0, w, h, tiers = 3) {
  const tw = Math.max(3, w * 0.12), th = h * 0.16;
  const pts = [[cx - tw / 2, z0], [cx + tw / 2, z0], [cx + tw / 2, z0 + th]];
  const right = [], left = [];
  for (let i = 0; i < tiers; i++) {
    const zb = z0 + th + (h - th) * (i / tiers) * 0.82, ww = w / 2 * (1 - i * 0.22);
    const ztop = z0 + th + (h - th) * ((i + 1) / tiers) * 0.82;
    right.push([cx + ww, zb], [cx + ww * 0.42, ztop]);
    left.unshift([cx - ww * 0.42, ztop], [cx - ww, zb]);
  }
  return [...pts, ...right, [cx, z0 + h], ...left, [cx - tw / 2, z0 + th]];
}
/** A round tree: trunk and a lumpy crown. */
export function roundTree(cx, z0, w, h) {
  const tw = Math.max(3, w * 0.12), th = h * 0.3, r = w / 2, zc = z0 + h - r;
  const pts = [[cx - tw / 2, z0], [cx + tw / 2, z0], [cx + tw / 2, zc - r * 0.82]];
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + 0.38 + (i / n) * (Math.PI * 2 - 0.76);
    const rr = r * (1 + 0.07 * Math.sin(i * 2.3));
    pts.push([cx + Math.cos(a) * rr, zc + Math.sin(a) * rr]);
  }
  pts.push([cx - tw / 2, zc - r * 0.82]);
  void th;
  return pts;
}

// ---------- faces ----------
/**
 * A flat card cut from a 2D outline in the x/z plane, `t` thick, its printed face at y = y0 (facing
 * -y) and its back at y0 + t. Cut edges get the stock's paler core colour (`edge:`).
 */
export function slab(pts, y0, t, mat, back = mat) {
  const f = pts.map(([x, z]) => [x, y0, z]);
  const b = pts.map(([x, z]) => [x, y0 + t, z]).reverse();
  const faces = [{ p: f, mat }, { p: b, mat: back }];
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    faces.push({ p: [[ax, y0, az], [bx, y0, bz], [bx, y0 + t, bz], [ax, y0 + t, az]], mat, edge: true });
  }
  return { faces };
}
/** A glued-on detail printed on a card's face: `layer` 1, 2... stacks it further forward. */
export const deco = (pts, mat, layer = 1) => slab(pts, -T - DECO * layer, DECO, mat);
/** A flat lying in the x/y plane (glued to the cover or a top panel), `t` thick from z0 up. */
export function lay(pts, z0, t, mat) {
  const top = pts.map(([x, y]) => [x, y, z0 + t]);
  const faces = [{ p: top, mat }];
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
    faces.push({ p: [[ax, ay, z0], [bx, by, z0], [bx, by, z0 + t], [ax, ay, z0 + t]], mat, edge: true });
  }
  return { faces };
}

// ---------- three.js ----------
const hex = (h) => new THREE.Color(h);
const WHITE = hex('#fffaf0');
const EMIT = { lamp: '#e9a04f' }; // the lamps and windows (the world's lamp, a touch muted by day)
// a face's tint nudge, hashed from its position (as build.js does), so it is stable across rebuilds
function jit(pts) {
  let x = 0, y = 0, z = 0;
  for (const p of pts) { x += p[0]; y += p[1]; z += p[2]; }
  const n = pts.length;
  let h = (Math.imul(Math.round((x / n) * 4), 73856093) ^ Math.imul(Math.round((y / n) * 4), 19349663) ^ Math.imul(Math.round((z / n) * 4), 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296 - 0.5) * 0.08;
}

/** geometry.js meshes -> one non-indexed BufferGeometry with the paper attributes. */
export function toGeometry(meshes) {
  const pos = [], nrm = [], top = [], lo = [], hi = [], aj = [], ak = [];
  const v = new THREE.Vector3();
  for (const m of meshes) for (const f of m.faces) {
    const pts = f.p.map((q) => [q[0], q[1], q[2] || 0]);
    if (pts.length < 3) continue;
    const n = newell(pts);
    // triangulate in the face's own plane
    const ax = Math.abs(n[0]) > Math.abs(n[1]) && Math.abs(n[0]) > Math.abs(n[2]) ? 0 : Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2;
    const [i0, i1] = ax === 0 ? [1, 2] : ax === 1 ? [0, 2] : [0, 1];
    const tris = pts.length === 3 ? [[0, 1, 2]] : pts.length === 4 ? [[0, 1, 2], [0, 2, 3]]
      : THREE.ShapeUtils.triangulateShape(pts.map((q) => new THREE.Vector2(q[i0], q[i1])), []);
    const S = MATS[f.mat] || MATS.kraft;
    let cTop, cLo, cHi, k = 0;
    if (EMIT[f.mat] || S.emit) { cTop = cLo = cHi = hex(EMIT[f.mat] || S.emit); k = 1; }
    else if (f.edge) { cTop = cLo = cHi = hex(S.top).lerp(WHITE, 0.32); k = 1; }
    else { cTop = hex(S.top); cLo = hex(S.lo); cHi = hex(S.hi); }
    const j = jit(pts);
    for (const t of tris) for (const i of t) {
      v.set(...pts[i]); pos.push(v.x, v.y, v.z); nrm.push(...n);
      top.push(cTop.r, cTop.g, cTop.b); lo.push(cLo.r, cLo.g, cLo.b); hi.push(cHi.r, cHi.g, cHi.b);
      aj.push(j); ak.push(k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 3));
  g.setAttribute('aLo', new THREE.Float32BufferAttribute(lo, 3));
  g.setAttribute('aHi', new THREE.Float32BufferAttribute(hi, 3));
  g.setAttribute('aJit', new THREE.Float32BufferAttribute(aj, 1));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(ak, 1));
  return g;
}

// ---------- the view ----------
// A planometric (oblique) view: the page plane maps 1:1 onto the screen, so the open cover lines up
// exactly with the HTML folder beside it, and height rises straight up the screen at K per unit.
// Viewer: above and in front, looking down at about 54 degrees. Faces toward the viewer: V.
export const K = 0.82;
export const V = new THREE.Vector3(0, -K, 1).normalize();
// The light: from the front left, high. Shadows fall to the right and back, onto the cover behind
// each card, which is what makes the layers read.
export const L = new THREE.Vector3(-0.5, -0.44, 0.75).normalize();

const SHARED_VS = /* glsl */ `
attribute vec3 aTop; attribute vec3 aLo; attribute vec3 aHi; attribute float aJit; attribute float aK;
varying vec3 vTop; varying vec3 vLo; varying vec3 vHi; varying float vJit; varying float vK; varying vec3 vN;
#include <clipping_planes_pars_vertex>
void main() {
  vTop = aTop; vLo = aLo; vHi = aHi; vJit = aJit; vK = aK;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 mvPosition = viewMatrix * modelMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
// paper: the world's faceFill ramp, live (palette.js), plus the per-face tint jitter
const PAPER_FS = /* glsl */ `
uniform vec3 uL; uniform vec3 uV;
varying vec3 vTop; varying vec3 vLo; varying vec3 vHi; varying float vJit; varying float vK; varying vec3 vN;
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN);
  if (dot(n, uV) < 0.0) n = -n;
  vec3 c;
  if (vK > 0.5) {
    c = vTop * (0.82 + 0.18 * clamp(dot(n, uL) + 0.3, 0.0, 1.0));
  } else {
    float b = dot(n, uL);
    vec3 ramp = mix(vLo, vHi, clamp((b + 0.75) / 1.3, 0.0, 1.0));
    c = mix(ramp, vTop, smoothstep(0.86, 0.97, n.z));
  }
  c = vJit > 0.0 ? mix(c, vec3(1.0, 0.98, 0.94), vJit) : mix(c, vec3(0.1, 0.078, 0.047), -vJit);
  gl_FragColor = vec4(c, 1.0);
}`;
// dev: Night moss hidden-line fill (the lines are drawn on top, devpal.js colours)
const DEV_FS = /* glsl */ `
uniform vec3 uV; uniform vec3 uTopC; uniform vec3 uSideC; uniform vec3 uLampC;
varying vec3 vTop; varying vec3 vLo; varying vec3 vHi; varying float vJit; varying float vK; varying vec3 vN;
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN);
  if (dot(n, uV) < 0.0) n = -n;
  vec3 c = mix(uSideC, uTopC, smoothstep(0.6, 0.95, n.z));
  // the lamps keep a little of their glow
  if (vK > 0.5 && vTop.r > 0.8 && vTop.b < 0.45) c = mix(c, uLampC, 0.35);
  gl_FragColor = vec4(c, 1.0);
}`;

export function makeMaterials() {
  const paper = new THREE.ShaderMaterial({
    vertexShader: SHARED_VS, fragmentShader: PAPER_FS, side: THREE.DoubleSide, clipping: true,
    uniforms: { uL: { value: L.clone() }, uV: { value: V.clone() } },
  });
  const dev = new THREE.ShaderMaterial({
    vertexShader: SHARED_VS, fragmentShader: DEV_FS, side: THREE.DoubleSide, clipping: true,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
    uniforms: { uV: { value: V.clone() }, uTopC: { value: hex('#121d14') }, uSideC: { value: hex('#0f1811') }, uLampC: { value: hex('#f5a84e') } },
  });
  const line = (c, o = 1) => new THREE.LineBasicMaterial({ color: hex(c), transparent: o < 1, opacity: o });
  // Night moss line classes (devpal.js MOSS.lines): structure, landmark, accent (lamps, flags), ground
  const lines = { t: line('#aebf8f', 0.85), k: line('#f4e9cc'), acc: line('#f5a84e'), g: line('#8e9e77', 0.7) };
  return { paper, dev, lines };
}

/** One card (or glued group of cards): a paper mesh plus its dev-mode wire edges. */
export function card(meshes, mats, cls = 't') {
  const g = new THREE.Group();
  const geo = toGeometry(meshes);
  const mesh = new THREE.Mesh(geo, mats.paper);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), mats.lines[cls] || mats.lines.t);
  wire.visible = false;
  wire.frustumCulled = false;
  g.add(mesh, wire);
  g.userData.card = { mesh, wire };
  return g;
}
