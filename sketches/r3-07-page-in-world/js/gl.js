// r3-07 Page in the world: forked from r3-01's renderer. r3-07 adds the project dioramas (below,
// "r3-07: dioramas"): one slot per diorama, drawn after the paper islands over a light dim, with
// the islands' own shaders patched so the props can stand up from the plinth (dioRise).
// r3-01 World (r2-06 + r2-07 + r2-08 + r2-10 + r2-11): the three.js r187 side.
// r2-07 adds: the ambience uniforms (U.uGrade ...), side-face normals for relighting, mipmapped
// shadow textures (softness = a mip bias), rebakeShadows() for when the sun moves, and the
// weather: one instanced precipitation draw per look and a handful of paper fog bands.
// r2-06: Builds GPU buffers and baked textures once per world
// build, then draws the frame from a few uniforms. Draw order (autoClear off):
//   floor (dev) -> paper sea + water (paper) -> wire layer (dev) -> clear depth -> paper islands
//   (paper) -> [r3-07: dim -> clear depth -> diorama wire (dev) -> clear depth -> diorama paper]
//   -> r2-07 weather -> wavefront ring
//   -> [r2-10: the peel's flap (clear depth, its shadow, the sheet) or the scan line]
// which is r1-03's SVG stacking (#floor under #paperSea under #wire under #islands, #wave on top).
import * as THREE from 'three';
import * as S from './shaders.js';
import { buildIsland, buildWire, boatFaces, resetJitter, islandShadows, LINE_STRIDE, P3, hex } from './build.js';
import { proj, hull, shadowOf } from './iso.js';
import { WATER } from './palette.js';

THREE.ColorManagement.enabled = false;

export const MAX_ISL = 24;

/** Shared uniforms: every material points at these same objects. */
export const U = {
  uFlipT: { value: -1 }, uFlipOn: { value: 1 }, uFlipCam: { value: new THREE.Vector3(0, 0, 1) },
  uFlipGeo: { value: new THREE.Vector4(0, 0, 1, 1350) }, uView: { value: new THREE.Vector2(1, 1) },
  uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uTime: { value: 0 }, uPaperAlpha: { value: 1 },
  uWaveR: { value: 0 }, uWaveMode: { value: 0 }, uZoom: { value: 1 }, uGlow: { value: 2.2 },
  // r2-07: the ambience (main.js applyLook() sets these from js/ambience.js computeLook())
  uGrade: { value: new THREE.Vector3(1, 1, 1) }, uSkyT: { value: new THREE.Vector3(1, 1, 1) },
  uL: { value: new THREE.Vector3(-0.70105, -0.050075, 0.71107) }, uRelight: { value: 0 },
  uShK: { value: new THREE.Vector2(1, 0) }, uLights: { value: 0.5 },
  uFogC: { value: new THREE.Vector4(0.9, 0.9, 0.9, 0) }, uSeason: { value: new THREE.Vector4(0, 0, 0, 1) },
  uSnowCover: { value: 0 },
  uDevBase: { value: new THREE.Vector3(0.039, 0.067, 0.047) }, uDevGrid: { value: new THREE.Vector4(0.682, 0.749, 0.561, 1) }, // Night moss (ambctl.js writes them)
  uWireTint: { value: new THREE.Vector3(1, 1, 1) }, uGlowCol: { value: new THREE.Vector4(1, 1, 1, 0) },
  uGlowK: { value: 1 }, uFogDev: { value: 0 }, uStill: { value: 0 },
  // r2-10: the transition style and its straight front (flip.js, shaders.js COMMON)
  uStyle: { value: 0 }, uFront: { value: new THREE.Vector4(0, 0, 0, 1) }, uFront2: { value: new THREE.Vector4(0, 0, 0, 0) },
};
// r2-11: the dev-mode palette (js/devpal.js writes these; every material shares the objects)
const V3 = () => ({ value: new THREE.Vector3() });
Object.assign(U, {
  uPBg: V3(), uPGrid: V3(), uPPlus: V3(), uPGridA: { value: new THREE.Vector4() },
  uPVoidTop: V3(), uPVoidSide: V3(), uPVoidLamp: V3(),
  uPLine: { value: Array.from({ length: 7 }, () => new THREE.Vector3()) },
  uPSelA: V3(), uPSelB: V3(), uPHovA: V3(), uPHovB: V3(), uPAcc: V3(), uPHot: V3(), uPWarm: V3(),
  uPGlow: { value: 1 }, uPGlowTint: { value: new THREE.Vector4() },
  uPLampCore: V3(), uPLampMid: V3(), uPLampA: { value: 1 },
  uPRingU: V3(), uPRingB: V3(), uPRingC: V3(), uPRingCB: V3(), uPFlapGrid: V3(),
});

const mat = (vs, fs, extra = {}, opts = {}) => new THREE.ShaderMaterial({
  vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...extra },
  transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, ...opts,
});

// ---------- baked bitmaps ----------
/** Blurred polygons via shadowBlur (no ctx.filter: missing or slow on older Safari). */
function drawSoft(ctx, pts, toPx, blur, alpha, scale, rgb = '0,0,0') {
  const OFF = 20000;
  ctx.save();
  ctx.shadowColor = `rgba(${rgb},${alpha})`;
  ctx.shadowBlur = blur * 2 * scale; // canvas shadowBlur ~ 2 sigma, in device pixels
  ctx.shadowOffsetX = OFF;
  ctx.beginPath();
  pts.forEach(([X, Y], i) => { const [x, y] = toPx(X, Y); i ? ctx.lineTo(x - OFF, y) : ctx.moveTo(x - OFF, y); });
  ctx.closePath();
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.restore();
}
const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Per island, one channel per tier top (tiers 0-3 in texture A, 4-7 in B): the soft shadows
 *  that land on that sheet. A face samples only its own tier's channel, which is r1-03's
 *  clip-path to the tier below, for free. */
function shadowTextures(r, TS, dummy) {
  const pad = 12;
  const x0 = r.bbox[0] - pad, y0 = r.bbox[1] - pad, x1 = r.bbox[2] + pad, y1 = r.bbox[3] + pad;
  const w = Math.ceil((x1 - x0) * TS), h = Math.ceil((y1 - y0) * TS);
  const nTex = r.shadowsOnTier.length > 4 ? 2 : 1;
  const datas = Array.from({ length: nTex }, () => new Uint8Array(w * h * 4));
  const cv = canvas2d(w, h), ctx = cv.getContext('2d', { willReadFrequently: true });
  const toPx = (X, Y) => [(X - x0) * TS, (Y - y0) * TS];
  r.shadowsOnTier.forEach((list, k) => {
    if (!list.length || k >= 8) return;
    ctx.clearRect(0, 0, w, h);
    for (const s of list) drawSoft(ctx, s.pts, toPx, s.blur, s.alpha, TS);
    const px = ctx.getImageData(0, 0, w, h).data, data = datas[k >> 2], ch = k & 3;
    for (let i = 0, n = w * h; i < n; i++) data[i * 4 + ch] = px[i * 4 + 3];
  });
  const texs = datas.map((data) => {
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    // r2-07: mipmapped, so the ambience can soften the shadows with a mip bias (no blur pass)
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  });
  return { texs, a: texs[0], b: texs[1] || dummy, rect: new THREE.Vector4(x0, y0, x1 - x0, y1 - y0) };
}

/** r1-03's paper-wave pattern tiles (the same slivers), drawn once at 3x. */
function waveTile(w, h, list, fill) {
  const s = 3, cv = canvas2d(w * s, h * s), ctx = cv.getContext('2d');
  ctx.scale(s, s);
  const sliver = (x, y, ww, hh) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + ww / 2, y - hh, x + ww, y); ctx.quadraticCurveTo(x + ww / 2, y - hh * 1.4, x, y); ctx.closePath(); };
  for (const [x, y, ww, hh] of list) {
    ctx.globalAlpha = 0.7; ctx.fillStyle = WATER.edge; sliver(x + 0.8, y + 1.7, ww, hh); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = fill; sliver(x, y, ww, hh); ctx.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ---------- r2-07: weather ----------
/** Dev mode's precipitation glyphs: 16 cells in one row (8 for rain, 8 for snow), white on clear. */
function glyphAtlas() {
  const CW = 32, CH = 48, cv = canvas2d(CW * 16, CH), g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 36px ui-monospace, "SFMono-Regular", Menlo, Consolas, "DejaVu Sans Mono", monospace';
  ['|', '¦', ':', "'", '.', '1', '0', '/', '*', '+', '×', '*', '+', '*', '×', '·'].forEach((ch, i) => g.fillText(ch, i * CW + CW / 2, CH / 2 + 2));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}
export const WX_MAX = 260;
function wxGeometry(n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  let a = 0x9e3779b9;
  const r = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seeds = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) seeds.set([r(), r(), r() ** 1.6, r()], i * 4); // more far drops than near ones
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  g.instanceCount = n;
  return g;
}

// ---------- geometry helpers ----------
function paperGeometry(parts) {
  const g = new THREE.BufferGeometry();
  const cat = (k) => parts.flatMap((p) => p[k]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(cat('pos'), 3));
  g.setAttribute('aCol', new THREE.Float32BufferAttribute(cat('col'), 4));
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(cat('uv'), 2));
  g.setAttribute('aMask', new THREE.Float32BufferAttribute(cat('mask'), 4));
  g.setAttribute('aCen', new THREE.Float32BufferAttribute(cat('cen'), 2));
  g.setAttribute('aExt', new THREE.Float32BufferAttribute(cat('ext'), 4));
  g.setAttribute('aNrm', new THREE.Float32BufferAttribute(cat('nrm'), 4));
  g.computeBoundingSphere();
  return g;
}
const QUAD = new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0]);
function lineGeometry(maxInstances) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(QUAD, 3));
  const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(Math.max(1, maxInstances) * LINE_STRIDE), LINE_STRIDE);
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(ib, 3, 0));
  g.setAttribute('iB', new THREE.InterleavedBufferAttribute(ib, 3, 3));
  g.setAttribute('iCol', new THREE.InterleavedBufferAttribute(ib, 3, 6));
  g.setAttribute('iMisc', new THREE.InterleavedBufferAttribute(ib, 3, 9));
  g.setAttribute('iPath', new THREE.InterleavedBufferAttribute(ib, 4, 12));
  g.instanceCount = 0;
  g.userData.ib = ib;
  return g;
}
function setLines(g, arr) {
  const ib = g.userData.ib;
  ib.array.set(arr);
  ib.needsUpdate = true;
  g.instanceCount = arr.length / LINE_STRIDE;
}

// ---------- r3-07: dioramas ----------
// The islands' own shaders, patched: every vertex above the plinth top can be laid flat on it
// (uDioRise 0) and stands back up as uDioRise goes to 1, outward from the hub, with a small
// overshoot, like a pop-up card. A projected-space point (X, -Y, D) has world height
// z = (D - 2Y) / 3 (build.js), so no extra attribute is needed. uDioA fades the whole model.
const DIO_HEAD = /* glsl */ `
uniform vec4 uDio;      // hub radius, rim radius, plinth top z (all world units), unused
uniform float uDioRise; // 0 = props lying flat on the plinth .. 1 = standing
uniform float uDioA;    // the model's fade
vec3 dioRise(vec3 p) {
  if (uDioRise >= 0.999) return p;
  float Y = -p.y;
  float z = (p.z - 2.0 * Y) / 3.0;
  float h = z - uDio.z;
  if (h <= 0.0) return p;
  float u = p.x / 0.8660254, v = 2.0 * (Y + z); // x - y and x + y
  float d = length(vec2(u + v, v - u) * 0.5);
  float k = max(d - uDio.x, 0.0) / max(uDio.y - uDio.x, 1.0);
  const float W = 0.25;
  float r = clamp(1.0 + (uDioRise * (1.0 + W) - k) / W, 0.0, 1.0);
  float q = r - 1.0;
  float e = 1.0 + 2.7 * q * q * q + 1.7 * q * q; // ease-out-back
  float dz = (1.0 - e) * h;
  return vec3(p.x, p.y - dz, p.z - dz);
}
`;
function patch(src, pairs) {
  let out = src.replace('void main() {', DIO_HEAD + 'void main() {');
  for (const [a, b] of pairs) {
    if (!out.includes(a)) throw new Error('r3-07 diorama shader patch failed: ' + a);
    out = out.replace(a, b);
  }
  return out;
}
const GLPOS = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);';
const GLPOS_R = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(dioRise(position), 1.0);';
const DIO_PAPER_VS = patch(S.PAPER_VS, [[GLPOS, GLPOS_R], ['vA = a * uPaperAlpha;', 'vA = a * uPaperAlpha * uDioA;']]);
const DIO_VOID_VS = patch(S.VOID_VS, [[GLPOS, GLPOS_R], ['vA = a;', 'vA = a * uDioA;']]);
const DIO_LINE_VS = patch(S.LINE_VS, [
  ['vec4 A = projectionMatrix * modelViewMatrix * vec4(iA.xy, iA.z + 1.2, 1.0);', 'vec3 rA = dioRise(iA); vec4 A = projectionMatrix * modelViewMatrix * vec4(rA.xy, rA.z + 1.2, 1.0);'],
  ['vec4 B = projectionMatrix * modelViewMatrix * vec4(iB.xy, iB.z + 1.2, 1.0);', 'vec3 rB = dioRise(iB); vec4 B = projectionMatrix * modelViewMatrix * vec4(rB.xy, rB.z + 1.2, 1.0);'],
  ['float alpha = isNode ? 0.55 : 1.0;', 'float alpha = (isNode ? 0.55 : 1.0) * uDioA;'],
]);
const DIO_SHADOW_FS = 'uniform float uDioA;\n' + S.WATER_FS.replace('gl_FragColor = vec4(c.rgb, c.a * uPaperAlpha);', 'gl_FragColor = vec4(c.rgb, c.a * uPaperAlpha * uDioA);');
if (DIO_SHADOW_FS === 'uniform float uDioA;\n' + S.WATER_FS) throw new Error('r3-07 diorama shadow patch failed');
// the world behind a diorama dims a little (a flat full-screen tint: one draw, no blur)
const DIM_VS = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DIM_FS = 'uniform vec4 uDimCol;\nvoid main() { gl_FragColor = uDimCol; }';

// ======================================================================
export class GL {
  /** antialias = MSAA. It's a context attribute, so changing it means a new GL (main.js setTier). */
  constructor(canvas, { dprCap = 2, antialias = true } = {}) {
    this.canvas = canvas;
    this.antialias = antialias;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: false, stencil: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // r1-03's sRGB values pass through untouched
    this.renderer.autoClear = false;
    this.renderer.sortObjects = true;
    this.dprCap = dprCap;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10000);
    this.lost = false;
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; }, false);
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.onRestore?.(); }, false);

    this.sFloor = new THREE.Scene(); this.sSea = new THREE.Scene(); this.sWire = new THREE.Scene();
    this.sPaper = new THREE.Scene(); this.sOver = new THREE.Scene();
    this.offPaper = new Float32Array(MAX_ISL); this.offWire = new Float32Array(MAX_ISL);

    // the sea and the floor: one big quad each, in projected space
    const big = new THREE.PlaneGeometry(12000, 12000);
    big.translate(0, 0, -4000);
    this.waveA = waveTile(240, 140, [[20, 30, 46, 5], [130, 82, 38, 4.5], [176, 22, 30, 4], [58, 112, 52, 5.5]], WATER.light);
    this.waveB = waveTile(330, 190, [[40, 60, 28, 3.5], [200, 146, 34, 4], [262, 40, 22, 3], [120, 170, 18, 2.6]], WATER.lighter);
    this.seaMat = mat(S.SEA_VS, S.SEA_FS, { uWaveA: { value: this.waveA }, uWaveB: { value: this.waveB }, uOffA: { value: new THREE.Vector2() }, uOffB: { value: new THREE.Vector2() } });
    const sea = new THREE.Mesh(big, this.seaMat); sea.frustumCulled = false; sea.renderOrder = 0;
    this.sSea.add(sea);
    this.floorMat = mat(S.SEA_VS, S.FLOOR_FS, { uPx: { value: 1 }, uPulse: { value: new THREE.Vector4(0, 0, 1, 0) } });
    const floor = new THREE.Mesh(big, this.floorMat); floor.frustumCulled = false;
    this.sFloor.add(floor);
    // the wavefront ring: a full-screen triangle
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.ringMat = mat(S.RING_VS, S.RING_FS, { uRingOpacity: { value: 1 }, uBack: { value: 0 } });
    const ring = new THREE.Mesh(tri, this.ringMat); ring.frustumCulled = false;
    this.sOver.add(ring);

    // shared materials
    this.voidMat = mat(S.VOID_VS, S.VOID_FS, {}, { depthWrite: true, depthTest: true });
    this.paperGlowMat = mat(S.GLOW_VS, S.GLOW_FS, { uOff: { value: this.offPaper }, uKind: { value: 0 } });
    this.wireGlowMat = mat(S.GLOW_VS, S.GLOW_FS, { uOff: { value: this.offWire }, uKind: { value: 1 } });
    this.dummyShadow = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.dummyShadow.needsUpdate = true;
    this.items = [];

    // r2-07: the weather (screen-space precipitation, built once) and the clear colours
    this.sWx = new THREE.Scene();
    this.glyphs = glyphAtlas();
    this.wxGeo = wxGeometry(WX_MAX);
    const wx = (kind) => {
      const m = new THREE.Mesh(this.wxGeo, mat(S.WX_VS, S.WX_FS, { uKind: { value: kind }, uAmt: { value: 0 }, uGlyphs: { value: this.glyphs } }));
      m.frustumCulled = false; m.renderOrder = 10; m.visible = false;
      this.sWx.add(m);
      return m;
    };
    this.wxPaper = wx(0); this.wxDev = wx(2);
    this.bands = null;
    this.bandMat = mat(S.BAND_VS, S.BAND_FS, { uSpan: { value: new THREE.Vector2(0, 1) }, uBandAmt: { value: 0 } });
    this.clearPaper = new THREE.Color(0x9cb1ad);
    this.clearDev = new THREE.Color(0x0a110c); // Night moss's ground (ambctl.js tints it)

    // r2-10: the scan line, a band of screen around the front (not a full-screen pass)
    const band = new THREE.BufferGeometry();
    band.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3));
    this.scanMat = mat(S.SCAN_VS, S.SCAN_FS, { uBand: { value: 120 }, uBack: { value: 0 }, uFlash: { value: 0 } });
    const scanMesh = new THREE.Mesh(band, this.scanMat); scanMesh.frustumCulled = false;
    this.sScan = new THREE.Scene(); this.sScan.add(scanMesh);
    // r2-10: the peel. One strip of quads along the peel direction, 2 vertices across: the curl
    // depends only on the distance along it. Drawn twice: a hard offset shadow, then the sheet.
    const N = 240, fp = [], fi = [];
    for (let i = 0; i <= N; i++) fp.push(i / N, 0, 0, i / N, 1, 0);
    for (let i = 0; i < N; i++) { const a = i * 2; fi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const flap = new THREE.BufferGeometry();
    flap.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    flap.setIndex(fi);
    this.flapSheet = { value: new THREE.Vector4(0, 1, 0, 1) };
    this.flapShadow = new THREE.Mesh(flap, mat(S.FLAP_VS, S.FLAP_FS, { uSheet: this.flapSheet, uLift: { value: new THREE.Vector2(-10, 16) }, uKind: { value: 0 } }));
    this.flapMesh = new THREE.Mesh(flap, mat(S.FLAP_VS, S.FLAP_FS, { uSheet: this.flapSheet, uLift: { value: new THREE.Vector2(0, 0) }, uKind: { value: 1 } }, { depthTest: true, depthWrite: true }));
    this.flapShadow.renderOrder = 0; this.flapMesh.renderOrder = 1;
    this.flapShadow.frustumCulled = this.flapMesh.frustumCulled = false;
    this.sFlap = new THREE.Scene(); this.sFlap.add(this.flapShadow, this.flapMesh);

    // r3-07: the dioramas' scenes and the dim behind them
    this.sDioPaper = new THREE.Scene(); this.sDioWire = new THREE.Scene(); this.sDim = new THREE.Scene();
    const tri2 = new THREE.BufferGeometry();
    tri2.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.dimMat = new THREE.ShaderMaterial({ vertexShader: DIM_VS, fragmentShader: DIM_FS, uniforms: { uDimCol: { value: new THREE.Vector4(0, 0, 0, 0) } }, transparent: true, depthTest: false, depthWrite: false });
    const dim = new THREE.Mesh(tri2, this.dimMat); dim.frustumCulled = false;
    this.sDim.add(dim);
    this.dios = new Map();
  }

  /** r2-07: how many precipitation sprites (by screen area), and their kind and amount. */
  setWeather({ paperKind, paperAmt, devKind, devAmt, bands }) {
    const n = Math.min(WX_MAX, Math.round((U.uView.value.x * U.uView.value.y) / 4200));
    this.wxGeo.instanceCount = Math.max(40, n);
    this.wxPaper.material.uniforms.uKind.value = paperKind; this.wxPaper.material.uniforms.uAmt.value = paperAmt;
    this.wxDev.material.uniforms.uKind.value = devKind; this.wxDev.material.uniforms.uAmt.value = devAmt;
    this.bandMat.uniforms.uBandAmt.value = bands;
    if (this.bands) this.bands.visible = bands > 0.005;
  }

  /** r2-07: paper fog bands, laid across the world's bounds (projected space). */
  buildBands(W) {
    if (this.bands) { this.sWx.remove(this.bands); this.bands.geometry.dispose(); }
    const pos = [], band = [], seed = [];
    const ww = W[2] - W[0], hh = W[3] - W[1], n = 7;
    for (let i = 0; i < n; i++) {
      const fr = (i + 0.5) / n, hw = ww * (0.3 + 0.18 * ((i * 0.618) % 1)), hy = 26 + 20 * ((i * 0.37) % 1);
      const cx = W[0] + ww * ((i * 0.53) % 1), cy = W[1] + hh * (0.08 + 0.86 * fr);
      for (const [qx, qy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        pos.push(qx, qy, 0); band.push(cx, cy, hw, hy); seed.push(i * 0.71, (i % 2 ? 1 : -1) * (2.2 + (i % 3)));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aBand', new THREE.Float32BufferAttribute(band, 4));
    g.setAttribute('aSeedB', new THREE.Float32BufferAttribute(seed, 2));
    const pad = ww * 0.5;
    this.bandMat.uniforms.uSpan.value.set(W[0] - pad, ww + pad * 2);
    this.bands = new THREE.Mesh(g, this.bandMat);
    this.bands.frustumCulled = false; this.bands.renderOrder = 1;
    this.bands.visible = this.bandMat.uniforms.uBandAmt.value > 0.005;
    this.sWx.add(this.bands);
  }

  /** Free everything and drop the context (a tier change builds a fresh GL on a new canvas). */
  destroy() {
    this.disposeDioramas();
    this.dimMat.dispose();
    this.dispose();
    this.wxGeo.dispose(); this.glyphs.dispose(); this.bands?.geometry.dispose();
    for (const m of [this.wxPaper, this.wxDev]) m.material.dispose();
    this.bandMat.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /** Drawing-buffer size and pixel ratio. */
  resize(vw, vh, dprCap = this.dprCap) {
    this.dprCap = dprCap;
    const dpr = Math.min(devicePixelRatio || 1, dprCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(vw, vh, false);
    const v = new THREE.Vector2(); this.renderer.getDrawingBufferSize(v);
    U.uRes.value.copy(v); U.uDpr.value = v.x / vw; U.uView.value.set(vw, vh);
  }

  /** Build every GPU resource for a world. R is r1-03's island list (sorted back to front). */
  build(world, R) {
    this.dispose();
    const TS = 1.5;
    resetJitter(); // same per-face tint sequence as r1-03 (built in world order, before sorting)
    const built = new Map(world.islands.map((isl) => [isl, buildIsland(isl)]));
    R.forEach((r, i) => {
      const d = built.get(r.isl);
      Object.assign(r, d, { index: i });
      const { texs, a, b, rect } = shadowTextures(r, TS, this.dummyShadow);
      const g = paperGeometry([d.w, d.tail]);
      const faceVerts = d.w.count;
      const pm = mat(S.PAPER_VS, S.PAPER_FS, { uShadow: { value: a }, uShadow2: { value: b }, uRect: { value: rect } }, { depthWrite: true, depthTest: true });
      const paper = new THREE.Mesh(g, pm); paper.renderOrder = i;
      const vg = new THREE.BufferGeometry(); // shares the paper buffers; faces only (no ribbons)
      for (const k of ['position', 'aCen', 'aExt']) vg.setAttribute(k, g.getAttribute(k));
      vg.setDrawRange(0, faceVerts); vg.boundingSphere = g.boundingSphere;
      const voidM = new THREE.Mesh(vg, this.voidMat); voidM.renderOrder = i;
      const lg = lineGeometry(d.lines.length / LINE_STRIDE);
      setLines(lg, d.lines);
      lg.boundingSphere = g.boundingSphere.clone(); lg.boundingSphere.radius += 20;
      const lm = mat(S.LINE_VS, S.LINE_FS, { uSel: { value: 0 }, uHov: { value: 0 } }, { depthTest: true });
      const lines = new THREE.Mesh(lg, lm); lines.renderOrder = 100 + i;
      this.sPaper.add(paper); this.sWire.add(voidM); this.sWire.add(lines);
      this.items.push({ r, paper, voidM, lines, texs });
      r.gl = { paper, voidM, lines, lm };
    });

    // water: foam rings (geometry) + all drop shadows baked into one world texture
    const rp = [], rc = [];
    for (const r of R) for (const ring of r.water.rings) {
      const c = hex(ring.color);
      const cx = ring.pts.reduce((a, p) => a + p[0], 0) / ring.pts.length, cy = ring.pts.reduce((a, p) => a + p[1], 0) / ring.pts.length;
      for (let i = 0; i < ring.pts.length; i++) {
        const a = ring.pts[i], b = ring.pts[(i + 1) % ring.pts.length];
        for (const [X, Y] of [[cx, cy], a, b]) { rp.push(X, -Y, -3000); rc.push(c[0], c[1], c[2], ring.alpha); }
      }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rg.setAttribute('aCol', new THREE.Float32BufferAttribute(rc, 4));
    this.waterMat = mat(S.WATER_VS, S.WATER_FS, { uTex: { value: this.dummyShadow }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uUseTex: { value: 0 } });
    const rings = new THREE.Mesh(rg, this.waterMat); rings.renderOrder = 1; rings.frustumCulled = false;
    this.sSea.add(rings);
    this.bakeWaterShadows(R);
    this.waterExtra = [rings, this.wsMesh];

    // lamp glows (one draw call per look; island bob comes from a uniform array)
    const gp = [], gq = [], gr = [], gi = [], wp = [], wq2 = [], wr = [], wi = [];
    for (const r of R) for (const l of r.lamps) {
      for (const [qx, qy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        gp.push(l.p[0], -l.p[1], l.p[2]); gq.push(qx, qy); gr.push(l.r); gi.push(r.index);
        wp.push(l.p[0], -l.p[1], l.p[2]); wq2.push(qx, qy); wr.push(l.rw); wi.push(r.index);
      }
    }
    const glowGeo = (p, q, rr, ii) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('aC', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2));
      g.setAttribute('aR', new THREE.Float32BufferAttribute(rr, 1)); g.setAttribute('aI', new THREE.Float32BufferAttribute(ii, 1));
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); // for bounds only
      return g;
    };
    this.paperGlow = new THREE.Mesh(glowGeo(gp, gq, gr, gi), this.paperGlowMat); this.paperGlow.renderOrder = 300; this.paperGlow.frustumCulled = false;
    this.wireGlow = new THREE.Mesh(glowGeo(wp, wq2, wr, wi), this.wireGlowMat); this.wireGlow.renderOrder = 300; this.wireGlow.frustumCulled = false;
    this.sPaper.add(this.paperGlow); this.sWire.add(this.wireGlow);

    // the lighthouse beam (paper wedge + dev wedge): 3 vertices rewritten while it turns
    this.beams = [];
    for (const r of R) if (r.beam) {
      for (const kind of [0, 1]) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
        g.setAttribute('aBary', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1], 3));
        const [bx, by] = proj(...r.beam);
        const m = new THREE.Mesh(g, mat(S.BEAM_VS, S.BEAM_FS, { uKind: { value: kind }, uCen: { value: new THREE.Vector2(bx, by) } }));
        m.renderOrder = 301; m.frustumCulled = false;
        (kind ? this.sWire : this.sPaper).add(m);
        this.beams.push({ r, kind, mesh: m });
      }
    }

    // the paper boat: paper-material faces + its wire edges, rewritten as it sails
    const BMAX = 60 * 6;
    const bg = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['aCol', 4], ['aUv', 2], ['aMask', 4], ['aCen', 2], ['aExt', 4], ['aNrm', 4]]) bg.setAttribute(k, new THREE.BufferAttribute(new Float32Array(BMAX * n), n));
    bg.setDrawRange(0, 0);
    const bpm = mat(S.PAPER_VS, S.PAPER_FS, { uShadow: { value: this.dummyShadow }, uShadow2: { value: this.dummyShadow }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) } }, { depthWrite: true, depthTest: true });
    this.boat = new THREE.Mesh(bg, bpm); this.boat.renderOrder = 200; this.boat.frustumCulled = false;
    this.sPaper.add(this.boat);
    this.boatVoid = new THREE.Mesh(bg, this.voidMat); this.boatVoid.renderOrder = 50; this.boatVoid.frustumCulled = false;
    this.boatLines = new THREE.Mesh(lineGeometry(120), mat(S.LINE_VS, S.LINE_FS, { uSel: { value: 0 }, uHov: { value: 0 } }, { depthTest: true }));
    this.boatLines.renderOrder = 150; this.boatLines.frustumCulled = false;
    this.sWire.add(this.boatVoid); this.sWire.add(this.boatLines);
    // foam ellipse + soft shadow under the paper boat
    const blob = new THREE.BufferGeometry();
    blob.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
    blob.setAttribute('aQ', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1, -1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], 2));
    const fc = hex(WATER.foam), scol = hex(WATER.shadow);
    blob.setAttribute('aCol', new THREE.Float32BufferAttribute([...Array(6).fill([...scol, 0.25]).flat(), ...Array(6).fill([...fc, 0.35]).flat()], 4));
    blob.setAttribute('aSoft', new THREE.Float32BufferAttribute([...Array(6).fill(1), ...Array(6).fill(0)], 1));
    this.boatBlob = new THREE.Mesh(blob, mat(S.BLOB_VS, S.BLOB_FS)); this.boatBlob.renderOrder = 3; this.boatBlob.frustumCulled = false;
    this.sSea.add(this.boatBlob);
    // r2-08: one sprite per console egg (rebuilt only while it moves; hidden until summoned)
    this.sprites = {};
    for (const name of ['pepper', 'cats', 'snake', 'cranes']) this.sprites[name] = this.makeSprite(name === 'cranes' ? 1200 : 2400, name === 'cranes' ? 400 : 700);
    // compile every program now, so the first flip doesn't stall on shader compilation
    const vis = [this.wxPaper.visible, this.wxDev.visible, this.bands?.visible];
    this.wxPaper.visible = this.wxDev.visible = true; if (this.bands) this.bands.visible = true;
    for (const sc of [this.sFloor, this.sSea, this.sWire, this.sPaper, this.sOver, this.sWx, this.sScan, this.sFlap]) this.renderer.compile(sc, this.camera);
    [this.wxPaper.visible, this.wxDev.visible] = vis; if (this.bands) this.bands.visible = vis[2];
  }

  /** All drop shadows on the sea, baked into one world texture (a quad just above the sea). */
  bakeWaterShadows(R) {
    if (this.wsMesh) { this.sSea.remove(this.wsMesh); this.wsMesh.geometry.dispose(); this.wsMesh.material.dispose(); this.waterTex?.dispose(); }
    const Wb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const r of R) for (const s of r.water.shadows) for (const [X, Y] of s.pts) { Wb[0] = Math.min(Wb[0], X); Wb[1] = Math.min(Wb[1], Y); Wb[2] = Math.max(Wb[2], X); Wb[3] = Math.max(Wb[3], Y); }
    const pad = 30, WS = 0.75;
    Wb[0] -= pad; Wb[1] -= pad; Wb[2] += pad; Wb[3] += pad;
    const ww = Math.ceil((Wb[2] - Wb[0]) * WS), wh = Math.ceil((Wb[3] - Wb[1]) * WS);
    const wc = canvas2d(ww, wh), wctx = wc.getContext('2d');
    const sh = hex(WATER.shadow).map((v) => Math.round(v * 255)).join(',');
    for (const r of R) for (const s of r.water.shadows) drawSoft(wctx, s.pts, (X, Y) => [(X - Wb[0]) * WS, (Y - Wb[1]) * WS], s.blur, s.alpha, WS, sh);
    this.waterTex = new THREE.CanvasTexture(wc);
    this.waterTex.generateMipmaps = true; this.waterTex.minFilter = THREE.LinearMipmapLinearFilter; // r2-07: softness by mip bias
    const wq = new THREE.PlaneGeometry(Wb[2] - Wb[0], Wb[3] - Wb[1]);
    wq.translate((Wb[0] + Wb[2]) / 2, -(Wb[1] + Wb[3]) / 2, -3000);
    wq.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(16), 4));
    const wsm = mat(S.WATER_VS, S.WATER_FS, { uTex: { value: this.waterTex }, uRect: { value: new THREE.Vector4(Wb[0], Wb[1], Wb[2] - Wb[0], Wb[3] - Wb[1]) }, uUseTex: { value: 1 } });
    this.wsMesh = new THREE.Mesh(wq, wsm); this.wsMesh.renderOrder = 2; this.wsMesh.frustumCulled = false;
    this.sSea.add(this.wsMesh);
  }

  /**
   * r2-07: the sun moved to a new bucket (iso.js SHADOW was just changed): redraw every baked
   * shadow (tier tops, props, the sea) for the new direction and length. No geometry is rebuilt,
   * only textures (a few dozen small canvases). Called rarely: on a bucket change while nobody is
   * looking (tab hidden, a full page open), or when the debug scrubber moves.
   */
  rebakeShadows(R) {
    const TS = 1.5;
    for (const it of this.items) {
      const r = it.r;
      const s = islandShadows(r.isl);
      r.shadowsOnTier = s.shadowsOnTier;
      r.water.shadows = s.waterShadows;
      const { texs, a, b } = shadowTextures(r, TS, this.dummyShadow);
      const u = it.paper.material.uniforms;
      u.uShadow.value = a; u.uShadow2.value = b;
      it.texs.forEach((t) => t.dispose());
      it.texs = texs;
    }
    this.bakeWaterShadows(R);
    this.waterExtra[1] = this.wsMesh;
  }

  /** Rewrite the boat for a pose (meshes from geometry.js paperBoat). */
  setBoat(meshes, x, y) {
    const faces = boatFaces(meshes);
    const g = this.boat.geometry;
    const at = (k) => g.attributes[k].array;
    const pos = at('position'), col = at('aCol'), cen = at('aCen'), ext = at('aExt');
    const [cx, cy] = proj(x, y, 0);
    let v = 0;
    for (const f of faces) {
      const pp = f.pts.map(P3);
      const c = hex(f.fill);
      for (let i = 1; i < pp.length - 1; i++) for (const k of [0, i, i + 1]) {
        if (v >= pos.length / 3) break;
        pos.set([pp[k][0], -pp[k][1], pp[k][2]], v * 3); col.set([c[0], c[1], c[2], 1], v * 4); at('aMask').set([-1, 0, 0, 0], v * 4); cen.set([cx, cy], v * 2); ext.set([0, 0, 0, 0], v * 4); v++;
      }
    }
    for (const k of ['position', 'aCol', 'aCen', 'aExt', 'aMask']) g.attributes[k].needsUpdate = true;
    g.setDrawRange(0, v);
    const lines = buildWire(null, meshes);
    for (let i = 0; i < lines.length; i += LINE_STRIDE) { lines[i + 14] = cx; lines[i + 15] = cy; }
    setLines(this.boatLines.geometry, lines);
    // shadow blob: the shadow hull's centre and principal axes; foam: r1-03's 15 x 7 ellipse
    const verts = meshes.flatMap((m) => m.faces.flatMap((f) => f.p));
    const hp = hull(verts.map((q) => shadowOf(q, 0))).map(([a, b]) => proj(a, b, 0));
    let mx = 0, my = 0; hp.forEach(([a, b]) => { mx += a; my += b; }); mx /= hp.length; my /= hp.length;
    let sxx = 0, syy = 0, sxy = 0; hp.forEach(([a, b]) => { sxx += (a - mx) ** 2; syy += (b - my) ** 2; sxy += (a - mx) * (b - my); });
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    let e1 = 0, e2 = 0; hp.forEach(([a, b]) => { const u = (a - mx) * Math.cos(ang) + (b - my) * Math.sin(ang), w = -(a - mx) * Math.sin(ang) + (b - my) * Math.cos(ang); e1 = Math.max(e1, Math.abs(u)); e2 = Math.max(e2, Math.abs(w)); });
    const bp = this.boatBlob.geometry.attributes.position.array;
    const quad = (o, X, Y, ax, ay, ux, uy) => { // ellipse quad: centre, half axes along (ux,uy) and its normal
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      cs.forEach(([qx, qy], i) => { const px = X + qx * ax * ux - qy * ay * uy, py = Y + qx * ax * uy + qy * ay * ux; bp.set([px, -py, -2000], (o + i) * 3); });
    };
    quad(0, mx, my, e1 + 2.6, e2 + 2.6, Math.cos(ang), Math.sin(ang));
    quad(6, cx, cy, 15, 7, 1, 0);
    this.boatBlob.geometry.attributes.position.needsUpdate = true;
  }

  // ---------- r2-08: sprites (the console's eggs) ----------
  /** A small dynamic paper mesh + its dev-mode void faces and wire edges, like the boat.
   *  r3-01: aNrm stays 0 ("never relit" in r2-07's PAPER_VS), so the ambience tints but doesn't relight them. */
  makeSprite(maxVerts, maxLines) {
    const g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['aCol', 4], ['aUv', 2], ['aMask', 4], ['aCen', 2], ['aExt', 4], ['aNrm', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(maxVerts * n), n));
    g.setDrawRange(0, 0);
    const pm = mat(S.PAPER_VS, S.PAPER_FS, { uShadow: { value: this.dummyShadow }, uShadow2: { value: this.dummyShadow }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) } }, { depthWrite: true, depthTest: true });
    const paper = new THREE.Mesh(g, pm); paper.renderOrder = 201; paper.frustumCulled = false;
    const voidM = new THREE.Mesh(g, this.voidMat); voidM.renderOrder = 51; voidM.frustumCulled = false;
    const lines = new THREE.Mesh(lineGeometry(maxLines), mat(S.LINE_VS, S.LINE_FS, { uSel: { value: 0 }, uHov: { value: 0 } }, { depthTest: true }));
    lines.renderOrder = 151; lines.frustumCulled = false;
    paper.visible = voidM.visible = lines.visible = false;
    this.sPaper.add(paper); this.sWire.add(voidM); this.sWire.add(lines);
    return { paper, voidM, lines, maxVerts, maxLines };
  }
  /** Rewrite a sprite from geometry.js-style meshes (null hides it). (cx, cy) is its ground centre. */
  setSprite(sp, meshes, cx, cy) {
    const on = !!(meshes && meshes.length);
    sp.paper.visible = sp.voidM.visible = sp.lines.visible = on;
    if (!on) return;
    const g = sp.paper.geometry;
    const at = (k) => g.attributes[k].array;
    const pos = at('position'), col = at('aCol'), cen = at('aCen'), ext = at('aExt'), msk = at('aMask');
    const [px, py] = proj(cx, cy, 0);
    let v = 0;
    for (const f of boatFaces(meshes)) {
      const pp = f.pts.map(P3);
      const c = hex(f.fill);
      for (let i = 1; i < pp.length - 1; i++) for (const k of [0, i, i + 1]) {
        if (v >= sp.maxVerts) break;
        pos.set([pp[k][0], -pp[k][1], pp[k][2]], v * 3); col.set([c[0], c[1], c[2], 1], v * 4); msk.set([-1, 0, 0, 0], v * 4); cen.set([px, py], v * 2); ext.set([0, 0, 0, 0], v * 4); v++;
      }
    }
    for (const k of ['position', 'aCol', 'aCen', 'aExt', 'aMask']) g.attributes[k].needsUpdate = true;
    g.setDrawRange(0, v);
    let lines = buildWire(null, meshes);
    if (lines.length > sp.maxLines * LINE_STRIDE) lines = lines.slice(0, sp.maxLines * LINE_STRIDE);
    for (let i = 0; i < lines.length; i += LINE_STRIDE) { lines[i + 14] = px; lines[i + 15] = py; }
    setLines(sp.lines.geometry, lines);
  }
  /** Vertical offsets (projected units, + is up) for a sprite riding an island's bob and lift. */
  placeSprite(sp, offPaper, offWire) {
    sp.paper.position.y = offPaper;
    sp.voidM.position.y = sp.lines.position.y = offWire;
  }

  setBeam(b, pts, offY) {
    const p = b.mesh.geometry.attributes.position;
    pts.forEach(([X, Y, D], i) => p.array.set([X, -Y + offY, D], i * 3));
    p.needsUpdate = true;
  }

  setCamera(cam, vw, vh) {
    const c = this.camera;
    c.left = -vw / 2 / cam.z; c.right = vw / 2 / cam.z; c.top = vh / 2 / cam.z; c.bottom = -vh / 2 / cam.z;
    c.position.set(cam.x, -cam.y, 5000);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    U.uZoom.value = cam.z;
    this.floorMat.uniforms.uPx.value = cam.z * U.uDpr.value;
  }

  render({ showPaper, showWire, ring, front = null, lite = false }) {
    if (this.lost) return;
    const r = this.renderer;
    r.setClearColor(showPaper && !showWire ? this.clearPaper : this.clearDev, 1);
    r.clear(true, true, false);
    if (showWire) r.render(this.sFloor, this.camera);
    if (showPaper) r.render(this.sSea, this.camera);
    if (showWire) r.render(this.sWire, this.camera);
    if (showPaper) { r.clearDepth(); r.render(this.sPaper, this.camera); }
    // r3-07: the dioramas, over a light dim (only while one is out)
    if (this.dioOn) {
      if (this.dimMat.uniforms.uDimCol.value.w > 0.003) r.render(this.sDim, this.camera);
      r.clearDepth();
      if (showWire) r.render(this.sDioWire, this.camera);
      if (showPaper) { r.clearDepth(); r.render(this.sDioPaper, this.camera); }
    }
    // r2-07: weather over everything but the wavefront ring (each part only when it has any)
    const wp = showPaper && this.wxPaper.material.uniforms.uAmt.value > 0.004;
    const wd = showWire && this.wxDev.material.uniforms.uAmt.value > 0.004;
    const wb = showPaper && !!this.bands && this.bandMat.uniforms.uBandAmt.value > 0.005;
    if (wp || wd || wb) {
      this.wxPaper.visible = wp; this.wxDev.visible = wd;
      if (this.bands) this.bands.visible = wb;
      r.render(this.sWx, this.camera);
    }
    if (ring) r.render(this.sOver, this.camera);
    if (front === 'peel') { r.clearDepth(); this.flapShadow.visible = !lite; r.render(this.sFlap, this.camera); }
    else if (front === 'scan') r.render(this.sScan, this.camera);
  }

  // ---------- r3-07: dioramas ----------
  /**
   * Build one diorama's GPU side under `key`. `isl` is geometry.js buildIsland(def) with the hub
   * at the origin; `anchor` is the landmark's base [x, y, z] (world), where the hub lands. `rise`
   * is { hubR, rimR, z0 } for dioRise. Drawn with the islands' own (patched) shaders, so it takes
   * the ambience and every flip. Returns its projected bounds at scale 1 (relative to the hub).
   */
  buildDiorama(key, isl, anchor, rise) {
    this.disposeDiorama(key);
    const u = { uDio: { value: new THREE.Vector4(rise.hubR, rise.rimR, rise.z0, 0) }, uDioRise: { value: 0 }, uDioA: { value: 0 } };
    const d = buildIsland(isl);
    const { texs, a, b, rect } = shadowTextures(d, 1.5, this.dummyShadow);
    const g = paperGeometry([d.w, d.tail]);
    const paper = new THREE.Mesh(g, mat(DIO_PAPER_VS, S.PAPER_FS, { uShadow: { value: a }, uShadow2: { value: b }, uRect: { value: rect }, ...u }, { depthWrite: true, depthTest: true }));
    paper.renderOrder = 2;
    const vg = new THREE.BufferGeometry();
    for (const k of ['position', 'aCen', 'aExt']) vg.setAttribute(k, g.getAttribute(k));
    vg.setDrawRange(0, d.w.count);
    const voidM = new THREE.Mesh(vg, mat(DIO_VOID_VS, S.VOID_FS, u, { depthWrite: true, depthTest: true }));
    const lg = lineGeometry(d.lines.length / LINE_STRIDE); setLines(lg, d.lines);
    const lines = new THREE.Mesh(lg, mat(DIO_LINE_VS, S.LINE_FS, { uSel: { value: 0 }, uHov: { value: 0 }, ...u }, { depthTest: true }));
    lines.renderOrder = 100;
    // its drop shadow on the island, baked once (the soft hull the islands cast on the sea)
    const sh = d.water.shadows[0], pad = 40, WS = 0.75;
    const xs = sh.pts.map((p) => p[0]), ys = sh.pts.map((p) => p[1]);
    const Wb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
    const wc = canvas2d(Math.ceil((Wb[2] - Wb[0]) * WS), Math.ceil((Wb[3] - Wb[1]) * WS));
    drawSoft(wc.getContext('2d'), sh.pts.map(([X, Y]) => [X + 4, Y + 7]), (X, Y) => [(X - Wb[0]) * WS, (Y - Wb[1]) * WS], 9, 0.5, WS, '20,24,18');
    const shTex = new THREE.CanvasTexture(wc); shTex.generateMipmaps = true; shTex.minFilter = THREE.LinearMipmapLinearFilter;
    const sq = new THREE.PlaneGeometry(Wb[2] - Wb[0], Wb[3] - Wb[1]);
    sq.translate((Wb[0] + Wb[2]) / 2, -(Wb[1] + Wb[3]) / 2, -3000);
    sq.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(16), 4));
    const shadow = new THREE.Mesh(sq, mat(S.WATER_VS, DIO_SHADOW_FS, { uTex: { value: shTex }, uRect: { value: new THREE.Vector4(Wb[0], Wb[1], Wb[2] - Wb[0], Wb[3] - Wb[1]) }, uUseTex: { value: 1 }, uDioA: u.uDioA }));
    shadow.renderOrder = 0;
    const gp = new THREE.Group(), gw = new THREE.Group();
    gp.add(shadow, paper); gw.add(voidM, lines);
    for (const o of [shadow, paper, voidM, lines]) o.frustumCulled = false;
    gp.visible = gw.visible = false;
    this.sDioPaper.add(gp); this.sDioWire.add(gw);
    const A = P3(anchor);
    this.dios.set(key, { gp, gw, u, texs: [...texs, shTex], A: new THREE.Vector3(A[0], -A[1], A[2]) });
    this.renderer.compile(this.sDioPaper, this.camera); this.renderer.compile(this.sDioWire, this.camera);
    return d.bbox;
  }

  /** One diorama's pose: scale k (about the hub), rise 0..1, fade a 0..1, and the island's bob
   *  (paper and wire offsets, projected units). */
  setDiorama(key, { k, rise, a, offP = 0, offW = 0 }) {
    const D = this.dios.get(key);
    if (!D) return;
    const on = a > 0.002 && k > 0.001;
    D.gp.visible = D.gw.visible = on;
    D.gp.scale.setScalar(k); D.gw.scale.setScalar(k);
    D.gp.position.copy(D.A); D.gp.position.y += offP;
    D.gw.position.copy(D.A); D.gw.position.y += offW;
    D.u.uDioRise.value = rise; D.u.uDioA.value = a;
    this.dioOn = [...this.dios.values()].some((x) => x.gp.visible);
  }
  /** How far the world behind dims (0..1 of the look's strength), and in which look. */
  setDim(amt, dev) {
    this.dimMat.uniforms.uDimCol.value.set(dev ? 0.01 : 0.1, dev ? 0.02 : 0.14, dev ? 0.015 : 0.12, amt * (dev ? 0.5 : 0.2));
  }
  disposeDiorama(key) {
    const D = this.dios.get(key);
    if (!D) return;
    for (const [sc, g] of [[this.sDioPaper, D.gp], [this.sDioWire, D.gw]]) {
      sc.remove(g);
      g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    }
    D.texs.forEach((t) => t.dispose());
    this.dios.delete(key);
    this.dioOn = [...this.dios.values()].some((x) => x.gp.visible);
  }
  disposeDioramas() { for (const k of [...this.dios.keys()]) this.disposeDiorama(k); }

  /** Draw calls and triangles of the last full frame (renderer.info resets per render() call). */
  measure(state) {
    const r = this.renderer;
    r.info.autoReset = false; r.info.reset();
    this.render(state);
    const { calls, triangles, lines, points } = r.info.render;
    r.info.autoReset = true;
    return { calls, triangles, lines, points, geometries: r.info.memory.geometries, textures: r.info.memory.textures };
  }

  /** Rough GPU texture memory (bytes): RGBA8, mipmapped wave tiles counted at 4/3. */
  textureBytes() {
    const sz = (t, mip = 1) => t.image.width * t.image.height * 4 * mip;
    let b = sz(this.waveA, 4 / 3) + sz(this.waveB, 4 / 3) + (this.waterTex ? sz(this.waterTex) : 0);
    for (const it of this.items) for (const t of it.texs) b += sz(t);
    for (const D of this.dios.values()) for (const t of D.texs) b += sz(t); // r3-07
    return b;
  }

  dispose() {
    for (const s of [this.sSea, this.sWire, this.sPaper]) {
      for (const o of [...s.children]) {
        if (s === this.sSea && o.material === this.seaMat) continue;
        s.remove(o);
        o.geometry?.dispose();
        if (o.material && ![this.voidMat, this.paperGlowMat, this.wireGlowMat, this.seaMat].includes(o.material)) o.material.dispose();
      }
    }
    for (const it of this.items) it.texs.forEach((t) => t.dispose());
    this.items = [];
    this.waterTex?.dispose();
    this.waterTex = null; this.wsMesh = null;
  }
}
