// r3-05: the project diorama's own small WebGL canvas (three.js r187).
//
// The models (js/models.js) are island definitions, so they go through the world's own pipeline:
// geometry.js buildIsland -> build.js buildIsland -> the same paper / void / wire / glow materials
// as gl.js (its helpers are exported for this). They share the world's uniform objects (gl.js U),
// so the ambience (relighting, shadow strength, lamps at night, season, snow) and Night moss reach
// the model with no extra code.
//
// A few uniforms describe the canvas rather than the world (resolution, pixel ratio, zoom, the
// flip clock). The world and the model never draw in the same frame for long (a covering page
// stops the world), but they can overlap while the page opens, so render() swaps those values in
// and restores them afterwards.
//
// Two paper-mode tweaks: the colour grade and the fog are left out (uGrade = 1, no haze), because
// the page wash (pages.css #pages::after) already tints the whole page, model included.
//
// It renders on demand only: once per open, resize or mode change. The page moves the canvas with
// CSS transforms (the float, the tilt, the phone's fly-off), which never re-render.
import * as THREE from 'three';
import * as S from './shaders.js';
import { U, mat, drawSoft, canvas2d, shadowTextures, paperGeometry, lineGeometry, setLines } from './gl.js';
import { buildIsland as islandFromDef } from './geometry.js';
import { buildIsland, LINE_STRIDE } from './build.js';

const SWAP = ['uRes', 'uDpr', 'uView', 'uZoom', 'uFlipT', 'uPaperAlpha', 'uWaveMode', 'uGrade', 'uFogC', 'uFogDev'];
const save = (k) => { const v = U[k].value; return v && v.clone ? v.clone() : v; };
const put = (k, v) => { if (U[k].value && U[k].value.copy) U[k].value.copy(v); else U[k].value = v; };

function glowGeo(lamps, wire) {
  const p = [], q = [], r = [], ii = [];
  for (const l of lamps) for (const [qx, qy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
    p.push(l.p[0], -l.p[1], l.p[2]); q.push(qx, qy); r.push(wire ? l.rw : l.r); ii.push(0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('aC', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2));
  g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1)); g.setAttribute('aI', new THREE.Float32BufferAttribute(ii, 1));
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return g;
}

export class ModelView {
  constructor(canvas, { lite = false } = {}) {
    this.canvas = canvas;
    this.lite = lite;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, premultipliedAlpha: true, stencil: false, powerPreference: 'default' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x000000, 0);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10000);
    this.sPaper = new THREE.Scene(); this.sWire = new THREE.Scene();
    this.voidMat = mat(S.VOID_VS, S.VOID_FS, {}, { depthWrite: true, depthTest: true });
    this.off = new Float32Array(24);
    this.dummy = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.dummy.needsUpdate = true;
    this.models = new Map();
    this.cur = null;
    this.w = 1; this.h = 1; this.dpr = 1;
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.onRestore?.(); });
  }

  /** Build a model once (cached by key). Returns { bbox, parts, edges, faces }. */
  build(key, def) {
    if (this.models.has(key)) return this.models.get(key).info;
    const isl = islandFromDef(def, 0, 0);
    const d = buildIsland(isl);
    const { texs, a, b, rect } = shadowTextures(d, 2, this.dummy);
    const g = paperGeometry([d.w, d.tail]);
    const paper = new THREE.Mesh(g, mat(S.PAPER_VS, S.PAPER_FS, { uShadow: { value: a }, uShadow2: { value: b }, uRect: { value: rect } }, { depthWrite: true, depthTest: true }));
    paper.renderOrder = 2;
    const vg = new THREE.BufferGeometry();
    for (const k of ['position', 'aCen', 'aExt']) vg.setAttribute(k, g.getAttribute(k));
    vg.setDrawRange(0, d.w.count);
    const voidM = new THREE.Mesh(vg, this.voidMat);
    const lg = lineGeometry(d.lines.length / LINE_STRIDE); setLines(lg, d.lines);
    const lines = new THREE.Mesh(lg, mat(S.LINE_VS, S.LINE_FS, { uSel: { value: 0 }, uHov: { value: 0 } }, { depthTest: true }));
    lines.renderOrder = 100;
    // its drop shadow, baked once: the plinth's hull, nudged down and right, very soft (r2-06)
    const sh = d.water.shadows[0], pad = 40, WS = 1;
    const xs = sh.pts.map((p) => p[0]), ys = sh.pts.map((p) => p[1]);
    const Wb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad + 10];
    const wc = canvas2d(Math.ceil((Wb[2] - Wb[0]) * WS), Math.ceil((Wb[3] - Wb[1]) * WS));
    drawSoft(wc.getContext('2d'), sh.pts.map(([X, Y]) => [X + 5, Y + 12]), (X, Y) => [(X - Wb[0]) * WS, (Y - Wb[1]) * WS], 11, 0.5, WS, '28,22,12');
    const shTex = new THREE.CanvasTexture(wc); shTex.generateMipmaps = false; shTex.minFilter = THREE.LinearFilter;
    const sq = new THREE.PlaneGeometry(Wb[2] - Wb[0], Wb[3] - Wb[1]);
    sq.translate((Wb[0] + Wb[2]) / 2, -(Wb[1] + Wb[3]) / 2, -3000);
    sq.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(16), 4));
    const shadow = new THREE.Mesh(sq, mat(S.WATER_VS, S.WATER_FS, { uTex: { value: shTex }, uRect: { value: new THREE.Vector4(Wb[0], Wb[1], Wb[2] - Wb[0], Wb[3] - Wb[1]) }, uUseTex: { value: 1 } }));
    shadow.renderOrder = 0;
    // lamp glows, paper and wire (the world's materials; one island, so no bob offsets)
    const pg = new THREE.Mesh(glowGeo(d.lamps, false), mat(S.GLOW_VS, S.GLOW_FS, { uOff: { value: this.off }, uKind: { value: 0 } }));
    const wg = new THREE.Mesh(glowGeo(d.lamps, true), mat(S.GLOW_VS, S.GLOW_FS, { uOff: { value: this.off }, uKind: { value: 1 } }));
    pg.renderOrder = wg.renderOrder = 300;
    const gp = new THREE.Group(), gw = new THREE.Group();
    gp.add(shadow, paper, pg); gw.add(voidM, lines, wg);
    for (const o of [shadow, paper, pg, voidM, lines, wg]) o.frustumCulled = false;
    gp.visible = gw.visible = false;
    this.sPaper.add(gp); this.sWire.add(gw);
    // the frame: the model's projected bounds, plus room for the shadow below and right
    const bb = [d.bbox[0] - 4, d.bbox[1] - 4, d.bbox[2] + 10, d.bbox[3] + 18];
    const info = {
      bbox: bb,
      parts: d.landmarks.map((l) => ({ label: l.label, at: l.at })),
      edges: d.lines.length / LINE_STRIDE,
      faces: d.w.count / 3 | 0,
    };
    this.models.set(key, { gp, gw, texs: [...texs, shTex], info });
    for (const sc of [this.sPaper, this.sWire]) this.renderer.compile(sc, this.camera);
    return info;
  }

  show(key) {
    for (const [k, m] of this.models) m.gp.visible = m.gw.visible = k === key;
    this.cur = this.models.get(key) || null;
  }

  /** Canvas size in CSS px. */
  resize(w, h) {
    this.w = Math.max(1, Math.round(w)); this.h = Math.max(1, Math.round(h));
    this.dpr = Math.min(devicePixelRatio || 1, this.lite ? 1.25 : 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.w, this.h, false);
  }

  /** Where the current model's parts land, in CSS px inside the canvas. */
  partsPx() {
    if (!this.cur) return [];
    const { cx, cy, z } = this.fit();
    return this.cur.info.parts.map((p) => ({ label: p.label, x: this.w / 2 + (p.at[0] - cx) * z, y: this.h / 2 + (p.at[1] - cy) * z }));
  }

  fit() {
    const bb = this.cur.info.bbox, bw = bb[2] - bb[0], bh = bb[3] - bb[1];
    const z = Math.min(this.w / (bw * 1.06), this.h / (bh * 1.06));
    return { cx: (bb[0] + bb[2]) / 2, cy: (bb[1] + bb[3]) / 2, z };
  }

  render(dev) {
    if (this.lost || !this.cur) return;
    const { cx, cy, z } = this.fit();
    const c = this.camera;
    c.left = -this.w / 2 / z; c.right = this.w / 2 / z; c.top = this.h / 2 / z; c.bottom = -this.h / 2 / z;
    c.position.set(cx, -cy, 5000);
    c.updateProjectionMatrix(); c.updateMatrixWorld();
    const keep = Object.fromEntries(SWAP.map((k) => [k, save(k)]));
    const buf = new THREE.Vector2(); this.renderer.getDrawingBufferSize(buf);
    U.uRes.value.copy(buf); U.uDpr.value = buf.x / this.w; U.uView.value.set(this.w, this.h);
    U.uZoom.value = z; U.uFlipT.value = -1; U.uPaperAlpha.value = 1; U.uWaveMode.value = 0;
    if (!dev) { U.uGrade.value.set(1, 1, 1); U.uFogC.value.w = 0; }
    U.uFogDev.value = 0;
    const r = this.renderer;
    r.setClearColor(0x000000, 0);
    r.clear(true, true, false);
    r.render(dev ? this.sWire : this.sPaper, c);
    for (const k of SWAP) put(k, keep[k]);
  }

  destroy() {
    for (const m of this.models.values()) {
      for (const g of [m.gp, m.gw]) g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== this.voidMat) o.material.dispose(); } });
      m.texs.forEach((t) => t.dispose());
    }
    this.models.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
