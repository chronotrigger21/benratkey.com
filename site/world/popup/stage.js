// The pop-up's WebGL stage (from r3-06). One small three.js r187 renderer (its own canvas, fixed over the
// page, pointer-events off), made on the first open and reused. The world's renderer is idle while
// a page covers it, so only one of the two ever draws at a time.
//
// The view is planometric (kit.js K, V): the page plane maps 1:1 onto the screen, in CSS px, so the
// WebGL cover lines up exactly with the HTML folder beside it, whatever the scroll. World units are
// CSS px: X right and Y up from the spread's top-left corner, Z out of the page.
//
// Drawn here: the cover (both printed faces and its card edge), swinging on the fold; the pop-up
// standing on its inside face; and shadows, through transparent shadow catchers laid over the
// cover, the ground card and the HTML page and desk underneath.
import * as THREE from 'three';
import { prism } from '../geometry.js';
import { makeMaterials, card, K, V, L } from './kit.js';
import { buildRig } from './rig.js';
import { DESIGN_W, DESIGN_H, DESIGN_H_PHONE } from './parts.js';

const ZP = 3;      // the fold's height above the page (the folder's papers)
const CT = 1.5;    // the cover board's thickness

const COVER_VS = /* glsl */ `
varying vec2 vUv; varying vec3 vN;
void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
const COVER_FS = /* glsl */ `
uniform sampler2D map; uniform vec3 uL; uniform vec3 uV;
varying vec2 vUv; varying vec3 vN;
void main() {
  vec3 n = normalize(vN);
  if (dot(n, uV) < 0.0) n = -n;
  vec3 c = texture2D(map, vUv).rgb;
  float sh = mix(0.66, 1.02, clamp((dot(n, uL) + 0.2) / 1.05, 0.0, 1.0));
  c *= mix(sh, 1.0, smoothstep(0.9, 0.995, n.z));
  gl_FragColor = vec4(c, 1.0);
}`;

/** A quad from 4 corners (counter-clockwise) with uvs. */
function quad(pts, uvs) {
  const g = new THREE.BufferGeometry();
  const idx = [0, 1, 2, 0, 2, 3];
  g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => pts[i]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(idx.flatMap((i) => uvs[i]), 2));
  g.computeVertexNormals();
  return g;
}

export function createStage(canvas, { lite = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, premultipliedAlpha: true });
  } catch (e) { return null; }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.25 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Nothing goes through the desk: as the cover closes, the cards it folds under would otherwise poke
  // out below its edge (this view sees under a raised edge). Real paper gets squashed; we clip it.
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.5)];

  const scene = new THREE.Scene();
  const cam = new THREE.Camera();
  const mats = makeMaterials();
  const coverMat = (tex) => new THREE.ShaderMaterial({ vertexShader: COVER_VS, fragmentShader: COVER_FS, side: THREE.DoubleSide, uniforms: { map: { value: tex }, uL: { value: L.clone() }, uV: { value: V.clone() } } });
  const shadowMat = new THREE.ShadowMaterial({ color: new THREE.Color('#2a1f10'), opacity: 0.4, transparent: true, depthWrite: false });

  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.castShadow = true;
  light.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  light.shadow.radius = lite ? 2 : 4;
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.6;
  scene.add(light, light.target);

  // the page and the desk under the folder: a transparent catcher for the cover's and cards' shadows
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
  floor.receiveShadow = true; floor.frustumCulled = false;
  scene.add(floor);

  const pivot = new THREE.Group();   // on the fold
  const body = new THREE.Group();    // the cover, in its own frame (inside face at z = 0)
  pivot.add(body);
  scene.add(pivot);
  const modelGroup = new THREE.Group();
  body.add(modelGroup);

  let lay = null, rig = null, dev = false, coverParts = [], groundCatch = null;
  let texFront = null, texInside = null;
  const state = { theta: Math.PI, u: 1 };

  function disposeObj(o) {
    o.traverse((n) => { if (n.geometry) n.geometry.dispose(); });
  }
  function buildCover() {
    coverParts.forEach((m) => { body.remove(m); disposeObj(m); });
    coverParts = [];
    if (!lay) return;
    const { pw, ph, wide } = lay;
    // the cover's frame: wide = left of the fold (x in [-pw, 0], y in [-ph, 0]); tall = above it
    const x0 = wide ? -pw : 0, x1 = wide ? 0 : pw, y0 = wide ? -ph : 0, y1 = wide ? 0 : ph;
    const inside = quad([[x0, y0, 0.05], [x1, y0, 0.05], [x1, y1, 0.05], [x0, y1, 0.05]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    // the outside reads the right way up once the cover has turned over onto the page
    const z = -CT - 0.05;
    const outUv = wide ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 1], [1, 1], [1, 0], [0, 0]];
    const outside = quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], outUv);
    const mIn = new THREE.Mesh(inside, coverMat(texInside));
    const mOut = new THREE.Mesh(outside, coverMat(texFront));
    for (const m of [mIn, mOut]) { m.castShadow = true; m.frustumCulled = false; }
    const rimSrc = prism([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], -CT, CT, 'kraftDark');
    rimSrc.faces.pop(); // keep the edges only: the printed faces are the quads above
    const rim = card([rimSrc], mats, 'g');
    const catchIn = new THREE.Mesh(quad([[x0, y0, 0.2], [x1, y0, 0.2], [x1, y1, 0.2], [x0, y1, 0.2]], [[0, 0], [1, 0], [1, 1], [0, 1]]), shadowMat);
    catchIn.receiveShadow = true; catchIn.frustumCulled = false;
    coverParts = [mIn, mOut, rim, catchIn];
    body.add(...coverParts);
    mIn.userData.coverFace = mOut.userData.coverFace = true;
    // the model: scaled to the cover, standing on its bottom edge (the fold, on a phone)
    const s = wide ? Math.min(pw / DESIGN_W, ph / DESIGN_H) : Math.min(pw / DESIGN_W, ph / DESIGN_H_PHONE);
    modelGroup.scale.setScalar(s);
    modelGroup.position.set(wide ? -pw / 2 : pw / 2, wide ? -ph : 0, 0);
    if (wide) pivot.position.set(pw, 0, ZP); else pivot.position.set(0, -ph, ZP);
    applyDev();
  }

  function load(model) {
    if (rig) { modelGroup.remove(rig.group); disposeObj(rig.group); rig = null; }
    if (groundCatch) { modelGroup.remove(groundCatch); groundCatch.geometry.dispose(); groundCatch = null; }
    rig = buildRig(model, mats);
    modelGroup.add(rig.group);
    if (rig.groundTop) {
      const shape = new THREE.Shape(rig.groundTop.map(([x, y]) => new THREE.Vector2(x, y)));
      groundCatch = new THREE.Mesh(new THREE.ShapeGeometry(shape), shadowMat);
      groundCatch.position.z = (model.groundZ || 0) + 0.2;
      groundCatch.receiveShadow = true; groundCatch.frustumCulled = false;
      modelGroup.add(groundCatch);
    }
    rig.set(state.u);
    applyDev();
    return rig.pieces.length;
  }

  function setArt(frontCv, insideCv) {
    texFront?.dispose(); texInside?.dispose();
    const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t; };
    texFront = mk(frontCv); texInside = mk(insideCv);
    for (const m of coverParts) if (m.material?.uniforms?.map) m.material.uniforms.map.value = m === coverParts[1] ? texFront : texInside;
  }

  function applyDev() {
    const all = [...(rig ? rig.cards : []), ...coverParts.filter((c) => c.userData.card)];
    for (const c of all) { c.userData.card.mesh.material = dev ? mats.dev : mats.paper; c.userData.card.wire.visible = dev; }
    light.castShadow = !dev;
    floor.visible = !dev;
    if (coverParts[3]) coverParts[3].visible = !dev;
    if (groundCatch) groundCatch.visible = !dev;
  }

  /**
   * Lay out against the HTML: `rect` is the spread's DOMRect (CSS px), `pw`/`ph` the cover panel,
   * `wide` = desktop (cover on the left of a vertical fold) or tall (cover above a horizontal fold).
   */
  function layout(next) {
    const changed = !lay || next.pw !== lay.pw || next.ph !== lay.ph || next.wide !== lay.wide;
    lay = { ...next };
    renderer.setSize(innerWidth, innerHeight, false);
    // floor catcher: the spread plus a margin of desk
    const W = next.sw + 800, H = next.sh + 800;
    floor.geometry.dispose();
    floor.geometry = new THREE.PlaneGeometry(W, H);
    floor.position.set(next.sw / 2, -next.sh / 2, 0);
    // the light: aimed at the cover
    const cx = next.wide ? next.pw : next.pw / 2, cy = next.wide ? -next.ph / 2 : -next.ph;
    light.target.position.set(cx, cy, 0);
    light.position.set(cx + L.x * 3000, cy + L.y * 3000, L.z * 3000);
    const ext = Math.max(next.pw, next.ph) * (next.wide ? 1.25 : 1.1) + 160;
    Object.assign(light.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1500, far: 4500 });
    light.shadow.camera.updateProjectionMatrix();
    if (changed) buildCover();
  }

  /** theta: the cover's angle (0 closed on the page, PI open); u: the pop-up (0 flat, 1 standing). */
  function pose({ theta = state.theta, u = state.u } = {}) {
    state.theta = theta; state.u = u;
    if (lay?.wide) { pivot.rotation.set(0, Math.PI - theta, 0); } else { pivot.rotation.set(Math.PI - theta, 0, 0); }
    rig?.set(u);
  }

  function render(rect) {
    if (!lay) return;
    const vw = innerWidth, vh = innerHeight;
    // world (X, Y, Z) -> screen: x = left + X, y = top - Y - K Z; depth along V (nearer = smaller)
    const D = 6000;
    cam.projectionMatrix.set(
      2 / vw, 0, 0, (2 * rect.left) / vw - 1,
      0, 2 / vh, (2 * K) / vh, 1 - (2 * rect.top) / vh,
      -V.x / D, -V.y / D, -V.z / D, 0,
      0, 0, 0, 1,
    );
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    renderer.render(scene, cam);
  }

  return {
    layout, load, setArt, pose, render,
    setDev(on) { dev = on; applyDev(); },
    get state() { return { ...state }; },
    clear() { renderer.clear(); },
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  };
}
