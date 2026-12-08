import * as THREE from "three";
import { SPREADS, POSTS } from "./content.js";
import { C, drawFlat, drawPage, drawBlankPage, drawCloth, drawTable, flatHeight, skyline, profile, PAGE_PX } from "./art.js";

// ---------- constants ----------
const W = 4, H = 5.6;            // page size
const T = 0.05;                  // page board thickness (pop-up books have thick leaves)
const BT = 0.08;                 // cover board thickness
const Y0 = BT;                   // top of the back board
const NL = SPREADS.length;       // leaves 1..NL carry the right-hand pages; leaf 0 is the front cover
const BETA = THREE.MathUtils.degToRad(65); // glue lines: angle from the gutter
const EPS = THREE.MathUtils.degToRad(79);  // pop-ups lean back a little when fully open
const COSG = Math.cos(EPS) * Math.cos(BETA); // cos of the fixed angle between glue line and spine fold
const COTG = COSG / Math.sqrt(1 - COSG * COSG);
const CARD = 0.022;              // card stock thickness
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

const stageEl = document.getElementById("stage");
// Card art is printed into canvases, so the face must be ready first.
await Promise.all(["700 40px", "600 40px", "500 40px"].map((f) => document.fonts.load(`${f} "Space Grotesk"`).catch(() => {})));

// ---------- renderer / scene ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (e) {
  document.getElementById("fail").hidden = false;
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
stageEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#4a3d2e");
scene.fog = new THREE.Fog("#4a3d2e", 16, 34);

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);

scene.add(new THREE.HemisphereLight("#fff4dc", "#5a4632", 1.25));
const sun = new THREE.DirectionalLight("#fff1d6", 2.4);
sun.position.set(-5, 11, 4.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 30 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.015;
sun.shadow.radius = 3;
scene.add(sun);

const tex = (canvas, repeat) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
};
const paperMat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 });

// table
const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: tex(drawTable(), 10), roughness: 0.85 }));
table.rotation.x = -Math.PI / 2;
table.position.y = -0.002;
table.receiveShadow = true;
scene.add(table);

// ---------- book body ----------
const clothMap = tex(drawCloth("#3f4d30", 5), 3);
const clothMat = new THREE.MeshStandardMaterial({ map: clothMap, roughness: 1 });
const pageEdgeMat = new THREE.MeshStandardMaterial({ color: "#e6dabd", roughness: 1 });
const OV = 0.12; // board overhang

const backBoard = new THREE.Mesh(new THREE.BoxGeometry(W + OV, BT, H + 2 * OV), clothMat);
backBoard.position.set((W + OV) / 2, BT / 2, 0);
const spine = new THREE.Mesh(new THREE.BoxGeometry(0.36, BT * 0.8, H + 2 * OV), new THREE.MeshStandardMaterial({ color: "#a68456", roughness: 1 }));
spine.position.set(0, BT * 0.4, 0);
for (const m of [backBoard, spine]) { m.castShadow = m.receiveShadow = true; scene.add(m); }

// The front cover's outside: stamped cloth
function coverArt() {
  const cv = document.createElement("canvas");
  cv.width = 1024; cv.height = 1434;
  const g = cv.getContext("2d");
  g.drawImage(drawCloth("#3f4d30", 9), 0, 0, 1024, 1434);
  g.strokeStyle = C.kraft; g.lineWidth = 4; g.strokeRect(70, 70, 884, 1294);
  g.lineWidth = 1.5; g.strokeRect(84, 84, 856, 1266);
  g.fillStyle = C.kraft; g.font = '700 86px "Space Grotesk"'; g.textAlign = "center";
  g.fillText("benratkey.com", 512, 640);
  g.font = '600 28px "Space Grotesk"';
  g.fillText("A T L A S", 512, 720);
  return cv;
}

// leaves[0] = front cover, leaves[1..NL] = page boards
const leaves = [];
const pageMeshes = []; // raycast targets with printed hotspots
function makeLeaf(i) {
  const isCover = i === 0;
  const th = isCover ? BT : T;
  const group = new THREE.Group();
  const pw = isCover ? W + OV : W, ph = isCover ? H + 2 * OV : H;
  const body = new THREE.Mesh(new THREE.BoxGeometry(pw, th * 0.94, ph), isCover ? clothMat : pageEdgeMat);
  body.position.x = pw / 2;
  body.castShadow = body.receiveShadow = true;
  group.add(body);

  // front face (right-hand page of spread i-1, or the cover)
  let frontCanvas, frontHits = [];
  if (isCover) frontCanvas = coverArt();
  else ({ canvas: frontCanvas, hits: frontHits } = drawPage(i - 1, "right"));
  const fg = new THREE.PlaneGeometry(pw, ph).rotateX(-Math.PI / 2).translate(pw / 2, th / 2 + 0.0008, 0);
  const front = new THREE.Mesh(fg, isCover ? new THREE.MeshStandardMaterial({ map: tex(frontCanvas), roughness: 1 }) : paperMat(tex(frontCanvas)));
  front.receiveShadow = true;
  front.userData = { hits: frontHits, spread: i - 1 };
  group.add(front);

  // back face (left-hand page of spread i), oriented to read correctly once turned
  let backCanvas, backHits = [];
  if (i < NL) ({ canvas: backCanvas, hits: backHits } = drawPage(i, "left"));
  else backCanvas = drawBlankPage();
  const bg = new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2).rotateZ(Math.PI).translate(W / 2, -th / 2 - 0.0008, 0);
  const back = new THREE.Mesh(bg, paperMat(tex(backCanvas)));
  back.receiveShadow = true;
  back.userData = { hits: backHits, spread: i };
  group.add(back);
  if (!isCover) pageMeshes.push(front);
  if (i < NL) pageMeshes.push(back);

  scene.add(group);
  return { group, th, i };
}
for (let i = 0; i <= NL; i++) leaves.push(makeLeaf(i));

// Angles: 0 = lying on the right stack, PI = turned onto the left.
const ang = new Array(NL + 1).fill(0);
const target = new Array(NL + 1).fill(0);
const tweens = new Array(NL + 1).fill(null);

const smooth = (x) => x * x * (3 - 2 * x);
function pivotY(i, a) {
  const k = smooth(THREE.MathUtils.clamp(a / Math.PI, 0, 1));
  if (i === 0) {
    const yR = Y0 + NL * T + BT / 2, yL = BT / 2;
    return yR + (yL - yR) * k;
  }
  const yR = Y0 + (NL - i) * T + T / 2, yL = Y0 + (i - 1) * T + T / 2;
  return yR + (yL - yR) * k;
}
function placeLeaves() {
  for (const L of leaves) {
    const a = ang[L.i];
    L.group.position.set(0, pivotY(L.i, a), 0);
    L.group.rotation.z = a;
  }
}

// ---------- pop-up flats (V-folds across the gutter) ----------
const S_PX = 170;
const flats = []; // { mesh, spread, flat, side, wmax, vmax }
function buildWing(flat, vmax, side, faceMat, edgeMat) {
  const pts = [];
  const sign = side === "right" ? 1 : -1;
  pts.push(new THREE.Vector2(0, 0), new THREE.Vector2(flat.wmax, 0));
  let last = null;
  for (let u0 = flat.wmax; u0 >= -1e-6; u0 -= 0.012) {
    const X0 = Math.max(0, u0);
    const y = skyline(flat, sign * X0);
    if (y < 0) continue;
    const p = new THREE.Vector2(X0 + y * COTG, y);
    if (!last || last.distanceToSquared(p) > 1e-7) pts.push(p);
    last = p;
  }
  const y0 = skyline(flat, 0);
  pts.push(new THREE.Vector2(y0 * COTG, y0));
  const shape = new THREE.Shape(pts);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: CARD, bevelEnabled: false, curveSegments: 1 });
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let k = 0; k < pos.count; k++) {
    const u = pos.getX(k), v = pos.getY(k);
    const X = sign * (u - v * COTG);
    uv.setXY(k, (X + flat.wmax) / (2 * flat.wmax), v / vmax);
  }
  uv.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, [faceMat, edgeMat]);
  mesh.matrixAutoUpdate = false;
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
const EDGE = { moss: "#cfc7a6", kraft: "#e3cfa8", parchment: "#f3ecdb", sage: "#d9dcc6" };
SPREADS.forEach((sp, si) => {
  for (const flat of sp.flats) {
    const vmax = flatHeight(flat);
    const map = tex(drawFlat(flat, vmax, S_PX));
    const faceMat = new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide });
    const edgeMat = new THREE.MeshStandardMaterial({ color: EDGE[flat.card], roughness: 1 });
    for (const side of ["left", "right"]) {
      flats.push({ mesh: buildWing(flat, vmax, side, faceMat, edgeMat), spread: si, flat, side, vmax });
    }
  }
});

const _gL = new THREE.Vector3(), _gR = new THREE.Vector3(), _n = new THREE.Vector3();
const _c1 = new THREE.Vector3(), _c2 = new THREE.Vector3(), _base = new THREE.Vector3();
const _V = new THREE.Vector3(), _Z = new THREE.Vector3(), _m = new THREE.Matrix4();
const openness = new Array(NL).fill(0);

function glueDir(out, theta) {
  return out.set(Math.sin(BETA) * Math.cos(theta), Math.sin(BETA) * Math.sin(theta), -Math.cos(BETA));
}
function updatePopups() {
  for (let s = 0; s < NL; s++) {
    const thL = ang[s], thR = ang[s + 1];
    const alpha = thL - thR;
    openness[s] = alpha / Math.PI;
    const show = alpha > 0.03;
    let c = null;
    if (show) {
      glueDir(_gL, thL); glueDir(_gR, thR);
      const k = _gL.dot(_gR);
      const x = COSG / (1 + k);
      _base.copy(_gL).add(_gR).multiplyScalar(x);
      const w = Math.sqrt(Math.max(0, 1 - _base.lengthSq()));
      _n.crossVectors(_gL, _gR).normalize();
      _c1.copy(_base).addScaledVector(_n, w);
      _c2.copy(_base).addScaledVector(_n, -w);
      const nR = [-Math.sin(thR), Math.cos(thR)], nL = [Math.sin(thL), -Math.cos(thL)];
      const score = (v) => Math.min(v.x * nL[0] + v.y * nL[1], v.x * nR[0] + v.y * nR[1]);
      c = score(_c1) >= score(_c2) ? _c1 : _c2;
    }
    // vertex on the gutter: midway between the two page faces
    const lL = leaves[s], lR = leaves[s + 1];
    const pL = pivotY(s, thL), pR = pivotY(s + 1, thR);
    const gx = (lL.th / 2 * Math.sin(thL) - lR.th / 2 * Math.sin(thR)) / 2;
    const gy = (pL - lL.th / 2 * Math.cos(thL) + pR + lR.th / 2 * Math.cos(thR)) / 2;
    for (const F of flats) {
      if (F.spread !== s) continue;
      F.mesh.visible = show;
      if (!show) continue;
      const g = F.side === "right" ? _gR : _gL;
      _V.copy(c).addScaledVector(g, -COSG).normalize();
      _Z.crossVectors(g, _V);
      _m.makeBasis(g, _V, _Z).setPosition(gx, gy, F.flat.z);
      F.mesh.matrix.copy(_m);
      F.mesh.matrixWorldNeedsUpdate = true;
    }
  }
}

// ---------- camera framing ----------
let phone = false;
const camBase = new THREE.Vector3(), camTarget = new THREE.Vector3();
const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
// Phone: the camera sits close, so one page dominates; tap a page to glide to it.
const focus = { x: 0, tx: 0 };
function setFocus(x) { focus.tx = x; if (reduced) focus.x = x; dirty = true; }
function fit() {
  const w = innerWidth, h = innerHeight;
  phone = w <= 760;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  const topUI = phone ? 96 : 0, botUI = phone ? Math.min(230, h * 0.28) : 120;
  const availH = h - topUI - botUI;
  const el = THREE.MathUtils.degToRad(phone ? 63 : 50);
  const vTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const hTan = vTan * (w / h);
  const wFit = phone ? 4.9 : 10.2;
  const vExtent = (H + 0.5) * Math.sin(el) + 1.6 * Math.cos(el);
  const dW = wFit / 2 / hTan;
  const dV = vExtent / 2 / (vTan * (availH / h));
  const d = Math.max(dW, dV) * (phone ? 1 : 1.02);
  camTarget.set(phone ? 0 : 0.1, 0.45, phone ? 0.2 : 0.25);
  scene.fog.near = d * 1.15; scene.fog.far = d * 2.6;
  if (!phone) setFocus(0);
  camBase.set(camTarget.x, camTarget.y + d * Math.sin(el), camTarget.z + d * Math.cos(el));
  // centre the book in the band between the phone UI bars
  const shift = (topUI - botUI) / 2;
  camera.setViewOffset(w, h, 0, -shift, w, h);
  camera.updateProjectionMatrix();
  dirty = true;
}
let dirty = true;
addEventListener("resize", fit);

// ---------- page turning ----------
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function tweenLeaf(i, to, dur, delay = 0) {
  target[i] = to;
  tweens[i] = { from: ang[i], to, t0: performance.now() + delay, dur };
}
const currentSpread = () => { let s = 0; for (let i = 1; i < NL; i++) if (target[i] > 1) s = i; return s; };
let shown = -1;
let introDone = false;

function goTo(t) {
  t = THREE.MathUtils.clamp(t, 0, NL - 1);
  const cur = currentSpread();
  if (t === cur || drag) return;
  closePanel();
  if (reduced) {
    stageEl.classList.add("faded");
    setTimeout(() => {
      for (let i = 1; i < NL; i++) { ang[i] = target[i] = i <= t ? Math.PI : 0; tweens[i] = null; }
      dirty = true;
      updateUI();
      stageEl.classList.remove("faded");
    }, 270);
    return;
  }
  if (phone) setFocus(0);
  const n = Math.abs(t - cur);
  const dur = n === 1 ? 2300 : 1700, stagger = 420;
  if (t > cur) for (let i = cur + 1; i <= t; i++) tweenLeaf(i, Math.PI, dur, (i - cur - 1) * stagger);
  else for (let i = cur; i > t; i--) tweenLeaf(i, 0, dur, (cur - i) * stagger);
  updateUI();
}

function stepTweens(now) {
  let active = false;
  for (let i = 0; i <= NL; i++) {
    const tw = tweens[i];
    if (!tw) continue;
    active = true;
    const p = THREE.MathUtils.clamp((now - tw.t0) / tw.dur, 0, 1);
    ang[i] = tw.from + (tw.to - tw.from) * ease(p);
    if (p >= 1) { ang[i] = tw.to; tweens[i] = null; }
  }
  return active;
}

// ---------- UI ----------
const tabsEl = document.getElementById("tabs");
SPREADS.forEach((s, i) => {
  const b = document.createElement("button");
  b.className = "tab";
  b.innerHTML = `<span class="num">${i === 0 ? "—" : ["I", "II", "III", "IV"][i - 1]}</span>${s.tab}`;
  b.addEventListener("click", () => goTo(i));
  tabsEl.appendChild(b);
});
const prevBtn = document.getElementById("prev"), nextBtn = document.getElementById("next");
prevBtn.addEventListener("click", () => goTo(currentSpread() - 1));
nextBtn.addEventListener("click", () => goTo(currentSpread() + 1));
const cap = {
  el: document.getElementById("caption"), kicker: document.getElementById("capKicker"), title: document.getElementById("capTitle"),
  slot: document.getElementById("capSlot"), chips: document.getElementById("capChips"),
};
function updateHint() {
  document.getElementById("capHint").textContent = phone
    ? "Swipe to turn the page · tap a page to look closer"
    : "Drag a page, tap an edge, or use ← →";
}
function updateUI() {
  updateHint();
  const s = currentSpread();
  [...tabsEl.children].forEach((b, i) => b.setAttribute("aria-current", String(i === s)));
  prevBtn.disabled = s === 0;
  nextBtn.disabled = s === NL - 1;
  if (s === shown) return;
  shown = s;
  const fill = () => {
    const sp = SPREADS[s];
    cap.kicker.textContent = sp.kicker;
    cap.title.textContent = sp.title;
    cap.slot.textContent = sp.slot;
    cap.chips.innerHTML = "";
    for (const c of sp.chips) {
      const b = document.createElement("button");
      b.className = "chip"; b.textContent = c.label;
      b.addEventListener("click", () => act(c.action));
      cap.chips.appendChild(b);
    }
    cap.el.classList.remove("swap");
  };
  if (reduced) fill();
  else { cap.el.classList.add("swap"); setTimeout(fill, 420); }
}

const panel = document.getElementById("panel");
const pTitle = document.getElementById("panelTitle"), pKicker = document.getElementById("panelKicker");
const pBody = document.getElementById("panelBody"), pGo = document.getElementById("panelGo");
function slot(t) { return `<div class="copy-slot">${t}</div>`; }
function openPanel(kicker, title, body, go) {
  pKicker.textContent = kicker; pTitle.textContent = title; pBody.innerHTML = body;
  pGo.hidden = !go; if (go) pGo.textContent = go;
  panel.hidden = false;
}
function closePanel() { panel.hidden = true; }
document.getElementById("panelClose").addEventListener("click", closePanel);
panel.addEventListener("click", (e) => { if (e.target === panel) closePanel(); });
pGo.addEventListener("click", (e) => e.preventDefault());

function act(a) {
  if (!a) return;
  switch (a.kind) {
    case "goto": return goTo(a.spread);
    case "hint": return goTo(1);
    case "project":
      return openPanel("Project", a.name, slot(a.prompt) + slot("Screenshot or demo"), "Open project page →");
    case "post":
      return openPanel(`What Hath God Wrought · ${a.date}`, a.title, slot("Excerpt: first lines of the post"), "Read the post →");
    case "writing-index":
      return openPanel("Plate II", "What Hath God Wrought", `<p class="meta">All dispatches, newest first:</p>` +
        POSTS.map(([t, d]) => `<p class="meta"><a href="#" style="color:inherit">${t}</a> · ${d}</p>`).join(""), "Open the blog →");
    case "section":
      return openPanel("Plate IV", a.name, slot(a.prompt), `Open ${a.name} →`);
    case "guestbook-sign":
      openPanel("Plate III", "Sign the guestbook", `<form id="gbForm"><input name="n" placeholder="Your name" required><textarea name="m" rows="3" placeholder="Leave a note"></textarea><button class="btn" type="submit">Sign</button></form>`);
      document.getElementById("gbForm").addEventListener("submit", (e) => {
        e.preventDefault();
        pBody.innerHTML = `<p class="meta">Signed. (Sketch only: nothing is saved.)</p>`;
      });
      return;
    case "guestbook-read":
      return openPanel("Plate III", "The Guestbook", slot("One line: invite visitors to sign") + `<p class="meta">Visitor entries will be listed here.</p>`, "Read all entries →");
    case "pet":
      return openPanel("Resident", a.name === "Pepper" ? "Pepper" : "A cat", slot(a.name === "Pepper" ? "One line: about Pepper" : "One line: the cats' names"));
    case "snake":
      return openPanel("You found", "A garter snake", `<p class="meta">Hiding in the grass by the signpost.</p>`);
  }
}

// ---------- picking ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pick(clientX, clientY) {
  ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const s = currentSpread();
  const targets = flats.filter((F) => F.mesh.visible && openness[F.spread] > 0.6).map((F) => F.mesh);
  for (const p of pageMeshes) if (p.userData.spread === s) targets.push(p);
  const hits = ray.intersectObjects(targets, false);
  for (const h of hits) {
    const F = flats.find((f) => f.mesh === h.object);
    if (F) {
      const X = h.uv.x * 2 * F.flat.wmax - F.flat.wmax, v = h.uv.y * F.vmax;
      const feats = F.flat.features;
      for (let k = feats.length - 1; k >= 0; k--) {
        const f = feats[k];
        if (Math.abs(X - f.X) > f.w / 2 + 0.02 || profile(f, X) < v - 0.04) continue;
        if (f.type === "signpost") {
          const bh = (0.86 * f.h) / 4;
          const i = THREE.MathUtils.clamp(Math.floor((f.h - 0.06 - v) / bh), 0, 3);
          return { label: f.boards[i], action: f.boardActions[i] };
        }
        if (f.action) return { label: f.label, action: f.action };
      }
      return { solid: true };
    }
    const hs = h.object.userData.hits;
    const px = h.uv.x * PAGE_PX.w, py = (1 - h.uv.y) * PAGE_PX.h;
    for (const z of hs) if (px >= z.x0 && px <= z.x1 && py >= z.y0 && py <= z.y1) return { label: null, action: z.action };
    return null;
  }
  return null;
}

function pageSideAt(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3), p)) return 0;
  if (Math.abs(p.z) > H / 2 + 0.3 || Math.abs(p.x) > W + 0.3) return 0;
  return p.x < 0 ? -1 : 1;
}

// ---------- input: tap, drag-to-turn, keys ----------
const canvas = renderer.domElement;
const tip = document.getElementById("tip");
let down = null, drag = null;
canvas.addEventListener("pointerdown", (e) => {
  if (!introDone) return;
  canvas.setPointerCapture(e.pointerId);
  down = { x: e.clientX, y: e.clientY, t: performance.now() };
});
canvas.addEventListener("pointermove", (e) => {
  if (finePointer && !down) {
    parallax.tx = (e.clientX / innerWidth - 0.5) * 2;
    parallax.ty = (e.clientY / innerHeight - 0.5) * 2;
    hover = { x: e.clientX, y: e.clientY };
  }
  if (!down) return;
  const dx = e.clientX - down.x;
  if (!drag && Math.abs(dx) > 12 && !tweens.some(Boolean)) {
    const s = currentSpread();
    if (dx < 0 && s < NL - 1) drag = { leaf: s + 1, dir: 1 };
    else if (dx > 0 && s > 0) drag = { leaf: s, dir: -1 };
    if (drag) { canvas.classList.add("dragging"); tip.classList.remove("on"); closePanel(); if (phone) setFocus(0); }
  }
  if (drag) {
    const p = THREE.MathUtils.clamp(Math.abs(dx) / (innerWidth * (phone ? 0.75 : 0.5)), 0, 1);
    drag.p = p;
    ang[drag.leaf] = drag.dir > 0 ? p * Math.PI : Math.PI - p * Math.PI;
    dirty = true;
  }
});
function endPointer(e) {
  if (!down) return;
  const dt = performance.now() - down.t, dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (drag) {
    const fast = Math.abs(dx) / dt > 0.5;
    const done = (drag.p ?? 0) > 0.33 || fast;
    const to = done === (drag.dir > 0) ? Math.PI : 0;
    const rem = Math.abs(to - ang[drag.leaf]) / Math.PI;
    tweenLeaf(drag.leaf, to, 500 + 1500 * rem);
    canvas.classList.remove("dragging");
    drag = null;
    updateUI();
  } else if (Math.hypot(dx, dy) < 10 && e.type === "pointerup") {
    const hit = pick(e.clientX, e.clientY);
    if (hit && hit.action) act(hit.action);
    else if (!hit || !hit.solid) {
      const fx = e.clientX / innerWidth;
      if (phone) {
        // glide to the tapped page; tapping the page already in view re-centres
        const side = pageSideAt(e.clientX, e.clientY);
        if (side) setFocus(focus.tx === side * 1.7 ? 0 : side * 1.7);
      } else if (fx > 0.68) goTo(currentSpread() + 1);
      else if (fx < 0.32) goTo(currentSpread() - 1);
    }
  }
  down = null;
}
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);
canvas.addEventListener("pointerleave", () => { hover = null; tip.classList.remove("on"); canvas.classList.remove("pointing"); });
addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest("input, textarea")) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") goTo(currentSpread() + 1);
  else if (e.key === "ArrowLeft" || e.key === "PageUp") goTo(currentSpread() - 1);
  else if (e.key === "Escape") closePanel();
  else if (/^[1-5]$/.test(e.key)) goTo(Number(e.key) - 1);
});

let hover = null;
function updateHover() {
  if (!hover || drag || tweens.some(Boolean)) { tip.classList.remove("on"); return; }
  const h = pick(hover.x, hover.y);
  const fx = hover.x / innerWidth;
  const s = currentSpread();
  const edge = !phone && ((fx > 0.68 && s < NL - 1) || (fx < 0.32 && s > 0));
  canvas.classList.toggle("pointing", !!(h && h.action) || (!h?.solid && edge));
  if (h && h.label) {
    tip.textContent = h.label;
    tip.style.left = hover.x + "px"; tip.style.top = hover.y + "px";
    tip.classList.add("on");
  } else tip.classList.remove("on");
}

// ---------- loop ----------
const _cam = new THREE.Vector3();
let lastHover = null;
function frame(now) {
  requestAnimationFrame(frame);
  const tweening = stepTweens(now);
  let moving = false;
  if (finePointer && !reduced) {
    parallax.x += (parallax.tx - parallax.x) * 0.05;
    parallax.y += (parallax.ty - parallax.y) * 0.05;
    moving = Math.abs(parallax.tx - parallax.x) + Math.abs(parallax.ty - parallax.y) > 0.002;
  }
  if (!introDone && !tweening && ang[0] === Math.PI) { introDone = true; updateUI(); }
  const fd = focus.tx - focus.x;
  if (Math.abs(fd) > 0.002) { focus.x += fd * 0.06; moving = true; } else focus.x = focus.tx;
  if (!tweening && !moving && !dirty && !drag) {
    if (hover !== lastHover) { updateHover(); lastHover = hover; }
    return;
  }
  dirty = false;
  _cam.copy(camBase);
  _cam.x += focus.x;
  _cam.x += parallax.x * 0.35;
  _cam.z += parallax.y * 0.25;
  camera.position.copy(_cam);
  camera.lookAt(camTarget.x + focus.x, camTarget.y, camTarget.z);
  placeLeaves();
  updatePopups();
  renderer.render(scene, camera);
  if (hover !== lastHover || (!tweening && !drag)) { updateHover(); lastHover = hover; }
}

// ---------- start ----------
fit();
if (reduced) {
  ang[0] = target[0] = Math.PI;
  introDone = true;
  updateUI();
} else {
  // the cover swings open and the frontispiece rises
  ang[0] = 0.0;
  tweenLeaf(0, Math.PI, 2600, 350);
  updateUI();
}
requestAnimationFrame(frame);
