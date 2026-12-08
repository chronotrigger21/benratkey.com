// r1-14 Power on: an original handheld floating in the dark. Power it on and the site boots on its screen.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

// ---------------------------------------------------------------- content
const PROJECTS = [
  { name: "Memex", tag: "media tracker", live: true },
  { name: "Hard 17", tag: "blackjack trainer", live: true },
  { name: "Mosswick", tag: "mobile game", live: true },
  { name: "Monoco", tag: "task manager" },
  { name: "Lumiere", tag: "personal CRM" },
  { name: "Flight award tracker", tag: "for a friend" },
  { name: "Personal AI agent", tag: "home server" },
  { name: "Time Travel", tag: "Claude skill" },
  { name: "Unciv controller support", tag: "controller fork" },
];
const POSTS = [
  ["Weekly round up #03: AI and tech", "2026-06-24"],
  ["Weekly round up #02: Games and emulation", "2026-06-11"],
  ["Weekly round up #01: Personal updates from Oregon", "2026-05-27"],
  ["books I read in 2023", "2024-01-17"],
  ["advice to my past self", "2023-07-13"],
  ["Philadelphia and Vibecamp", "2023-06-12"],
  ["an open letter to jesus christ", "2022-01-30"],
  ["worldview interview with deepfates", "2021-12-15"],
  ["worldview interview with BEAST", "2021-10-30"],
];
const MENU = [
  { id: "projects", label: "Projects", right: "9" },
  { id: "writing", label: "Writing", right: "9 posts" },
  { id: "guestbook", label: "Guestbook" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];
const shortDate = (iso) => {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }).replace(" ", " ’");
};
const longDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const GB_KEY = "r114-guestbook";
const signatures = () => { try { return JSON.parse(localStorage.getItem(GB_KEY)) || []; } catch { return []; } };

// ---------------------------------------------------------------- renderer, scene, camera
const canvas = $("#stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

const camera = new THREE.PerspectiveCamera(30, 1, 1, 100);

const key = new THREE.DirectionalLight(0xfff4e6, 1.55);
key.position.set(-5, 8, 10);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
key.shadow.radius = 3;
scene.add(key);
const rim = new THREE.DirectionalLight(0x9a88c8, 1.6);
rim.position.set(6, -2, -6);
scene.add(rim);
const fill = new THREE.HemisphereLight(0xe8e2f0, 0x1a1720, 0.3);
scene.add(fill);
// a soft lamp up and to the left, so the flat face falls off gently instead of reading as a sticker
const lamp = new THREE.PointLight(0xfff1e0, 60, 0, 2);
lamp.position.set(-5, 7, 6);
scene.add(lamp);

// ---------------------------------------------------------------- helpers
function roundedShape(w, h, { tl, tr, br, bl }) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + bl, y);
  s.lineTo(x + w - br, y);
  s.absarc(x + w - br, y + br, br, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - tr);
  s.absarc(x + w - tr, y + h - tr, tr, 0, Math.PI / 2, false);
  s.lineTo(x + tl, y + h);
  s.absarc(x + tl, y + h - tl, tl, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + bl);
  s.absarc(x + bl, y + bl, bl, Math.PI, Math.PI * 1.5, false);
  return s;
}
function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

// ---------------------------------------------------------------- materials
const M = {
  body: new THREE.MeshPhysicalMaterial({ color: 0xc6c2bb, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.45 }),
  seam: new THREE.MeshPhysicalMaterial({ color: 0x6c5a8e, roughness: 0.45, clearcoat: 0.3 }),
  purple: new THREE.MeshPhysicalMaterial({ color: 0x6c5a8e, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
  purpleDark: new THREE.MeshStandardMaterial({ color: 0x4a3d63, roughness: 0.6 }),
  bezel: new THREE.MeshPhysicalMaterial({ color: 0x2b2a2e, roughness: 0.55, clearcoat: 0.2 }),
  pill: new THREE.MeshPhysicalMaterial({ color: 0x8f8898, roughness: 0.5, clearcoat: 0.3 }),
  led: new THREE.MeshStandardMaterial({ color: 0x4a1d1b, emissive: 0xff3b2f, emissiveIntensity: 0, roughness: 0.25 }),
  hit: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
};

// ---------------------------------------------------------------- the console
const W = 6.4, H = 11, BEV = 0.26, BT = 0.3, DEPTH = 0.55;
const root = new THREE.Group();     // float + tilt
const device = new THREE.Group();
root.add(device);
scene.add(root);

// Silhouette: soft top corners, fuller bottom corners and a gentle waist between screen and controls,
// so it sits in the hand like a river stone rather than a brick.
const WAIST_Y = -0.7, WAIST_IN = 0.16;
function bodyShape(w, h, rt, rb, inset) {
  const s = new THREE.Shape();
  const x = w / 2, y = h / 2;
  const k1 = 1.2, k2 = 2.0;
  s.moveTo(-x + rb, -y);
  s.lineTo(x - rb, -y);
  s.absarc(x - rb, -y + rb, rb, -Math.PI / 2, 0, false);
  s.bezierCurveTo(x, -y + rb + k1, x - inset, WAIST_Y - k1, x - inset, WAIST_Y);
  s.bezierCurveTo(x - inset, WAIST_Y + k2, x, y - rt - k2, x, y - rt);
  s.absarc(x - rt, y - rt, rt, 0, Math.PI / 2, false);
  s.lineTo(-x + rt, y);
  s.absarc(-x + rt, y - rt, rt, Math.PI / 2, Math.PI, false);
  s.bezierCurveTo(-x, y - rt - k2, -x + inset, WAIST_Y + k2, -x + inset, WAIST_Y);
  s.bezierCurveTo(-x + inset, WAIST_Y - k1, -x, -y + rb + k1, -x, -y + rb);
  s.absarc(-x + rb, -y + rb, rb, Math.PI, Math.PI * 1.5, false);
  return s;
}
const RT = 0.8, RB = 1.5;
{
  const g = new THREE.ExtrudeGeometry(bodyShape(W - 2 * BEV, H - 2 * BEV, RT, RB, WAIST_IN), {
    depth: DEPTH, bevelEnabled: true, bevelThickness: BT, bevelSize: BEV, bevelSegments: 7, curveSegments: 40,
  });
  g.translate(0, 0, -(DEPTH + BT));
  const body = new THREE.Mesh(g, M.body);
  body.receiveShadow = true;
  device.add(body);

  // purple gasket where the front and back shells meet
  const sgeo = new THREE.ExtrudeGeometry(bodyShape(W + 0.05, H + 0.05, RT + BEV + 0.025, RB + BEV + 0.025, WAIST_IN), { depth: 0.09, bevelEnabled: false, curveSegments: 40 });
  sgeo.translate(0, 0, -(DEPTH + 2 * BT) / 2 - 0.045);
  device.add(new THREE.Mesh(sgeo, M.seam));
}

// Layout on the front face (flat region is about x ±2.94, y ±5.24)
const P = {
  slot: { x: 1.72, y: 4.83, w: 1.15, h: 0.34 },
  knobOff: 1.43, knobOn: 2.01,
  led: { x: -2.28, y: 4.83 },
  bezel: { x: 0, y: 2.05, w: 5.44, h: 4.66 },
  screen: { x: 0, y: 2.12, w: 4.9, h: 3.92 },
  word: { x: 0, y: -0.98 },
  dpad: { x: -1.5, y: -2.72 },
  b: { x: 0.86, y: -2.72 },
  a: { x: 2.0, y: -2.72 },
  home: { x: -0.62, y: -4.18 },
  sound: { x: 0.62, y: -4.18 },
  speaker: { x: 0, y: -4.92 },
};

// Printed / molded layer: labels, recesses, nameplate, speaker
const S = 150; // px per unit
const printCanvas = document.createElement("canvas");
printCanvas.width = W * S; printCanvas.height = H * S;
const printTex = canvasTex(printCanvas);
const toPx = (x, y) => [(x + W / 2) * S, (H / 2 - y) * S];
function drawPrint() {
  const g = printCanvas.getContext("2d");
  g.clearRect(0, 0, printCanvas.width, printCanvas.height);
  const recessCircle = (x, y, r) => {
    const [px, py] = toPx(x, y);
    const rr = r * S;
    const grad = g.createRadialGradient(px, py - rr * 0.2, rr * 0.2, px, py, rr);
    grad.addColorStop(0, "rgba(60,52,72,0.08)");
    grad.addColorStop(1, "rgba(60,52,72,0.20)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(px, py, rr, 0, Math.PI * 2); g.fill();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(40,34,50,0.26)";
    g.beginPath(); g.arc(px, py, rr, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.5)";
    g.beginPath(); g.arc(px, py, rr, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
  };
  const recessPill = (x, y, w, h) => {
    const [px, py] = toPx(x, y);
    rrect(g, px - (w * S) / 2, py - (h * S) / 2, w * S, h * S, (h * S) / 2);
    g.fillStyle = "rgba(60,52,72,0.15)"; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = "rgba(255,255,255,0.5)"; g.stroke();
  };
  const label = (text, x, y, { size = 0.16, weight = 600, color = "#857f8c", align = "center", spacing = 0.18 } = {}) => {
    const [px, py] = toPx(x, y);
    g.font = `${weight} ${size * S}px "Space Grotesk"`;
    g.letterSpacing = `${spacing * size * S}px`;
    g.textAlign = align; g.textBaseline = "middle";
    g.fillStyle = "rgba(255,255,255,0.5)"; g.fillText(text, px, py + 2);
    g.fillStyle = color; g.fillText(text, px, py);
  };

  // power slot
  {
    const { x, y, w, h } = P.slot;
    const [px, py] = toPx(x, y);
    rrect(g, px - (w * S) / 2, py - (h * S) / 2, w * S, h * S, (h * S) / 2);
    const grad = g.createLinearGradient(0, py - (h * S) / 2, 0, py + (h * S) / 2);
    grad.addColorStop(0, "#1c1b20"); grad.addColorStop(1, "#3a3840");
    g.fillStyle = grad; g.fill();
    g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,0.55)"; g.stroke();
    label("OFF", x - w / 2 - 0.3, y, { size: 0.12 });
    label("ON", x + w / 2 + 0.22, y, { size: 0.12, color: "#6c5a8e" });
  }
  // LED housing
  {
    const [px, py] = toPx(P.led.x, P.led.y);
    g.fillStyle = "#2b2a2e"; g.beginPath(); g.arc(px, py, 0.16 * S, 0, Math.PI * 2); g.fill();
    g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,0.55)"; g.stroke();
    label("POWER", P.led.x + 0.3, P.led.y, { size: 0.12, align: "left" });
  }
  // nameplate at the waist, with the wordmark pressed into it
  {
    const [px, py] = toPx(P.word.x, P.word.y);
    const w = 2.9 * S, h = 0.62 * S;
    rrect(g, px - w / 2, py - h / 2, w, h, h / 2);
    g.fillStyle = "rgba(108,90,142,0.10)"; g.fill();
    g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,0.55)"; g.stroke();
    rrect(g, px - w / 2 + 2, py - h / 2 + 2, w - 4, h - 4, h / 2);
    g.lineWidth = 2; g.strokeStyle = "rgba(60,50,80,0.16)"; g.stroke();
    g.font = `700 ${0.34 * S}px "Space Grotesk"`;
    g.letterSpacing = `${0.13 * S}px`;
    g.textAlign = "center"; g.textBaseline = "middle";
    const tx = px + 0.065 * S;
    g.fillStyle = "rgba(255,255,255,0.65)"; g.fillText("RATKEY", tx, py + 3);
    g.fillStyle = "rgba(40,30,60,0.22)"; g.fillText("RATKEY", tx, py - 2);
    g.fillStyle = "#6c5a8e"; g.fillText("RATKEY", tx, py);
    // two little purple studs either side
    for (const dx of [-1.22, 1.22]) {
      g.beginPath(); g.arc(px + dx * S, py, 0.06 * S, 0, Math.PI * 2); g.fillStyle = "#8f7fb0"; g.fill();
    }
  }
  // recesses + labels
  recessCircle(P.dpad.x, P.dpad.y, 1.1);
  recessCircle(P.a.x, P.a.y, 0.54);
  recessCircle(P.b.x, P.b.y, 0.54);
  recessPill(P.home.x, P.home.y, 0.92, 0.36);
  recessPill(P.sound.x, P.sound.y, 0.92, 0.36);
  label("B", P.b.x, P.b.y - 0.78, { size: 0.19, color: "#6c5a8e", weight: 700 });
  label("A", P.a.x, P.a.y - 0.78, { size: 0.19, color: "#6c5a8e", weight: 700 });
  label("HOME", P.home.x, P.home.y - 0.36, { size: 0.11 });
  label("SOUND", P.sound.x, P.sound.y - 0.36, { size: 0.11 });
  // speaker: a short row of round holes along the chin
  for (let i = 0; i < 9; i++) {
    const [px, py] = toPx(P.speaker.x + (i - 4) * 0.2, P.speaker.y);
    g.beginPath(); g.arc(px, py, 0.05 * S, 0, Math.PI * 2);
    g.fillStyle = "#3a3640"; g.fill();
    g.beginPath(); g.arc(px, py + 1.5, 0.05 * S, 0.1 * Math.PI, 0.9 * Math.PI);
    g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 2; g.stroke();
  }
  printTex.needsUpdate = true;
}
{
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ map: printTex, transparent: true, depthWrite: false, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  m.position.z = 0.002;
  m.receiveShadow = true;
  device.add(m);
}

// Bezel + screen + glass
const bezelRadii = { tl: 0.34, tr: 0.34, br: 0.34, bl: 0.34 };
{
  const g = new THREE.ExtrudeGeometry(roundedShape(P.bezel.w - 0.08, P.bezel.h - 0.08, bezelRadii), {
    depth: 0.03, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 24,
  });
  g.translate(P.bezel.x, P.bezel.y, 0.01);
  const bezel = new THREE.Mesh(g, M.bezel);
  bezel.castShadow = true;
  device.add(bezel);

  // tiny print on the bezel
  const c = document.createElement("canvas"); c.width = 1024; c.height = 64;
  bezelPrint.canvas = c;
  bezelPrint.tex = canvasTex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 4.9 * 64 / 1024), new THREE.MeshBasicMaterial({ map: bezelPrint.tex, transparent: true, depthWrite: false }));
  m.position.set(0, P.screen.y - P.screen.h / 2 - 0.2, 0.081);
  device.add(m);
}
function bezelPrint() {
  const g = bezelPrint.canvas.getContext("2d");
  g.clearRect(0, 0, 1024, 64);
  g.font = '600 24px "Space Grotesk"'; g.letterSpacing = "5px"; g.textBaseline = "middle";
  g.fillStyle = "#77727f";
  g.beginPath(); g.arc(14, 32, 9, 0, Math.PI * 2); g.lineWidth = 2.5; g.strokeStyle = "#77727f"; g.stroke();
  g.beginPath(); g.arc(14, 32, 9, -Math.PI / 2, Math.PI / 2); g.fill();
  g.fillText("BACKLIT DISPLAY", 34, 33);
  g.textAlign = "right";
  g.fillStyle = "#5b5763";
  g.fillText("R1", 1020, 33);
  bezelPrint.tex.needsUpdate = true;
}

const SW = 800, SH = 640;
const screenCanvas = document.createElement("canvas");
screenCanvas.width = SW; screenCanvas.height = SH;
const sg = screenCanvas.getContext("2d");
const screenTex = canvasTex(screenCanvas);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(P.screen.w, P.screen.h), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
screen.position.set(P.screen.x, P.screen.y, 0.083);
device.add(screen);
{
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(P.screen.w + 0.1, P.screen.h + 0.1),
    new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false })
  );
  glass.position.set(P.screen.x, P.screen.y, 0.088);
  device.add(glass);
}

// LED
const led = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 12), M.led);
led.scale.z = 0.55;
led.position.set(P.led.x, P.led.y, 0.02);
device.add(led);
function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(0.25, "rgba(255,255,255,0.35)"); grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return canvasTex(c);
}
const ledGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff4a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
ledGlow.scale.set(0.9, 0.9, 1);
ledGlow.position.set(P.led.x, P.led.y, 0.12);
device.add(ledGlow);

// Power slide switch
const knob = new THREE.Group();
{
  const g = new THREE.ExtrudeGeometry(roundedShape(0.4, 0.18, { tl: 0.08, tr: 0.08, br: 0.08, bl: 0.08 }), {
    depth: 0.1, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4, curveSegments: 10,
  });
  const k = new THREE.Mesh(g, M.purple);
  k.castShadow = true;
  k.userData.btn = "power";
  knob.add(k);
  for (const dx of [-0.1, 0, 0.1]) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.03), M.purpleDark);
    ridge.position.set(dx, 0, 0.17);
    knob.add(ridge);
  }
  knob.position.set(P.knobOff, P.slot.y, -0.02);
  device.add(knob);
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), M.hit);
  hit.position.set(P.slot.x, P.slot.y, 0.25);
  hit.userData.btn = "power";
  device.add(hit);
  knob.userData.hit = hit;
}

// Rocker disc (the d-pad): one domed disc that tips toward the pressed direction
function lathe(points, r0, seg = 48) {
  // points are [r, z] from the rim up to the crown; normalized to r0
  const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x * r0, y)), seg);
  g.rotateX(Math.PI / 2);
  return g;
}
const DOME = [[1, -0.05], [1, 0.1], [0.93, 0.16], [0.8, 0.21], [0.62, 0.245], [0.34, 0.265], [0, 0.27]];
const dpad = new THREE.Group();
{
  const disc = new THREE.Mesh(lathe([[1, -0.05], [1, 0.1], [0.95, 0.16], [0.82, 0.19], [0.5, 0.2], [0, 0.2]], 0.92, 64), M.purple);
  disc.castShadow = true;
  disc.userData.btn = "dpad";
  dpad.add(disc);
  const top = 0.205;
  const dimple = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), M.purpleDark);
  dimple.position.z = top;
  dpad.add(dimple);
  const chev = new THREE.Shape();
  chev.moveTo(-0.14, -0.04); chev.lineTo(0, 0.1); chev.lineTo(0.14, -0.04); chev.lineTo(0.1, -0.08); chev.lineTo(0, 0.02); chev.lineTo(-0.1, -0.08); chev.closePath();
  const cg = new THREE.ShapeGeometry(chev);
  [[0, 0.56, 0], [0.56, 0, -Math.PI / 2], [0, -0.56, Math.PI], [-0.56, 0, Math.PI / 2]].forEach(([x, y, r]) => {
    const m = new THREE.Mesh(cg, M.purpleDark);
    m.position.set(x, y, top + 0.003); m.rotation.z = r;
    dpad.add(m);
  });
  dpad.position.set(P.dpad.x, P.dpad.y, 0);
  device.add(dpad);
}

// A / B: domed buttons
const btnA = new THREE.Mesh(lathe(DOME, 0.43), M.purple);
btnA.position.set(P.a.x, P.a.y, 0); btnA.castShadow = true; btnA.userData.btn = "a";
const btnB = new THREE.Mesh(lathe(DOME, 0.43), M.purple);
btnB.position.set(P.b.x, P.b.y, 0); btnB.castShadow = true; btnB.userData.btn = "b";
device.add(btnA, btnB);

// pill buttons
function makePill(p, name) {
  const g = new THREE.CapsuleGeometry(0.13, 0.52, 6, 16);
  g.rotateZ(Math.PI / 2);
  g.scale(1, 1, 0.6);
  const m = new THREE.Mesh(g, M.pill);
  m.position.set(p.x, p.y, 0.03);
  m.castShadow = true;
  m.userData.btn = name;
  device.add(m);
  return m;
}
const btnHome = makePill(P.home, "home");
const btnSound = makePill(P.sound, "sound");

// Floor: soft shadow plus a light pool that warms up with the screen
const FLOOR_Y = -7.1;
function floorTex(stops) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  return canvasTex(c);
}
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(9, 5),
  new THREE.MeshBasicMaterial({ map: floorTex([[0, "rgba(0,0,0,0.85)"], [0.45, "rgba(0,0,0,0.45)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = FLOOR_Y;
scene.add(shadow);
const pool = new THREE.Mesh(new THREE.PlaneGeometry(14, 8),
  new THREE.MeshBasicMaterial({ map: floorTex([[0, "rgba(255,255,255,0.5)"], [1, "rgba(255,255,255,0)"]]), color: 0x8f7fb0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
pool.rotation.x = -Math.PI / 2;
pool.position.set(0, FLOOR_Y - 0.01, 1.2);
scene.add(pool);

// ---------------------------------------------------------------- audio (synthesized, muted until first interaction)
let actx = null, master = null, noiseBuf = null;
let soundOn = false;
const prefMuted = localStorage.getItem("r114-muted") === "1";
function ensureAudio() {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain(); master.gain.value = 0.55; master.connect(actx.destination);
    noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.08, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    setSound(!prefMuted, false);
  } catch { actx = null; }
}
function setSound(on, persist = true) {
  soundOn = on && !!actx;
  if (persist) localStorage.setItem("r114-muted", on ? "0" : "1");
  $("#mute").setAttribute("aria-pressed", String(soundOn));
  $("#muteLabel").textContent = soundOn ? "sound on" : "sound off";
}
function blip(freq, dur, type = "sine", vol = 0.1, delay = 0, to) {
  if (!soundOn) return;
  const t = actx.currentTime + delay;
  const o = actx.createOscillator(), gn = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(freq, q, vol, dur, delay = 0, type = "bandpass") {
  if (!soundOn) return;
  const t = actx.currentTime + delay;
  const src = actx.createBufferSource(); src.buffer = noiseBuf;
  const f = actx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const gn = actx.createGain();
  gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(gn).connect(master); src.start(t); src.stop(t + dur + 0.02);
}
const sfx = {
  press: () => { noise(3400, 1.4, 0.5, 0.03); blip(150, 0.05, "sine", 0.22, 0, 90); },
  release: () => noise(2300, 1.2, 0.22, 0.02),
  tick: () => blip(1500, 0.025, "triangle", 0.05),
  select: () => { blip(660, 0.07, "triangle", 0.07); blip(990, 0.1, "triangle", 0.07, 0.06); },
  back: () => { blip(880, 0.07, "triangle", 0.06); blip(587, 0.1, "triangle", 0.06, 0.06); },
  nope: () => blip(170, 0.09, "square", 0.035),
  power: () => { noise(1100, 0.7, 0.7, 0.06, 0, "lowpass"); blip(95, 0.09, "sine", 0.3); noise(2600, 2, 0.25, 0.02, 0.05); },
  chime: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => blip(f, 0.9, "sine", 0.06, 0.12 + i * 0.1)),
  stamp: () => { noise(600, 0.8, 0.8, 0.08, 0, "lowpass"); blip(70, 0.12, "sine", 0.3); },
};

// ---------------------------------------------------------------- screen OS
const C = {
  bg0: "#2b2639", bg1: "#1f1c29", cream: "#efe8dc", muted: "#a39bb3", dim: "#6f6880",
  accent: "#b6a7dc", purple: "#6c5a8e", red: "#e0574b", line: "rgba(255,255,255,0.08)",
};
const os = {
  phase: "off", // off | boot | on | shutdown
  t0: 0,
  stack: [{ id: "home", sel: 0, scroll: 0 }],
  trans: { t0: -1, dir: 1 },
  toast: null,
  hl: 0, scrollAnim: 0,
  hits: [],
  offDrawn: false,
};
const cur = () => os.stack[os.stack.length - 1];

function model(f) {
  switch (f.id) {
    case "home":
      return { title: "Home", sub: new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }), icons: true, rowH: 76,
        items: MENU.map((m) => ({ label: m.label, right: m.right, icon: m.id, go: m.id })) };
    case "projects":
      return { title: "Projects", sub: "9 projects", items: PROJECTS.map((p, i) => ({ label: p.name, right: p.tag, go: "project", arg: i })) };
    case "project": {
      const p = PROJECTS[f.arg];
      return { title: p.name, sub: p.tag + (p.live ? "  ·  live demo" : ""), slots: ["One line: what it is and why you made it"],
        items: [
          { label: p.live ? "Open the demo" : "Read the story", toast: "placeholder: " + p.name + " page" },
          { label: "Screenshots", toast: "placeholder: screenshots" },
          { label: "Back to projects", back: true },
        ] };
    }
    case "writing":
      return { title: "Writing", sub: "What Hath God Wrought", items: POSTS.map(([t, d], i) => ({ label: t, right: shortDate(d), go: "post", arg: i })) };
    case "post": {
      const [t, d] = POSTS[f.arg];
      return { title: t, sub: longDate(d), slots: ["Opening lines of the post"],
        items: [{ label: "Read the post", toast: "placeholder: post page" }, { label: "Back to writing", back: true }] };
    }
    case "guestbook": {
      const sigs = signatures();
      return { title: "Guestbook", sub: sigs.length ? `${sigs.length} signature${sigs.length > 1 ? "s" : ""} on this device` : "no signatures yet",
        slots: ["One line: an invitation to sign"],
        items: [{ label: "Sign the guestbook", action: sign },
          ...sigs.slice().reverse().map((d, i) => ({ label: `Visitor #${sigs.length - i}`, right: new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" }), toast: "placeholder: a real entry" }))] };
    }
    case "about":
      return { title: "About", sub: "Ben Ratkey", slots: ["One line: who you are", "A few lines: what you make, where you are"],
        items: [{ label: "Friends", toast: "placeholder: friends page" }, { label: "Colophon", toast: "placeholder: colophon + old versions" }] };
    case "contact":
      return { title: "Contact", sub: "say hello", slots: ["How to reach you"],
        items: [{ label: "Email", right: "↗", toast: "placeholder: mailto link" }, { label: "GitHub", right: "chronotrigger21", toast: "placeholder: github.com/chronotrigger21" }, { label: "RSS", right: "↗", toast: "placeholder: feed" }] };
  }
}

function sign() {
  const sigs = signatures(); sigs.push(new Date().toISOString());
  localStorage.setItem(GB_KEY, JSON.stringify(sigs));
  sfx.stamp();
  toast(`signed · visitor #${sigs.length}`);
}
function toast(text) { os.toast = { text, t0: performance.now() }; }

function wrap(g, text, maxW) {
  const words = text.split(" "); const lines = []; let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
function fit(g, text, maxW) {
  if (g.measureText(text).width <= maxW) return text;
  while (text.length > 1 && g.measureText(text + "…").width > maxW) text = text.slice(0, -1);
  return text.trimEnd() + "…";
}

const PAD = 40, FOOT = 584;
function layout(m) {
  const g = sg;
  g.font = '600 46px "Space Grotesk"'; g.letterSpacing = "-0.5px";
  const titleLines = wrap(g, m.title, SW - PAD * 2).slice(0, 2);
  let y = 64 + titleLines.length * 50;
  const subY = y + 4;
  y += m.sub ? 46 : 16;
  const slots = (m.slots || []).map((s) => { const r = { x: PAD, y, w: SW - PAD * 2, h: 62, text: s }; y += 74; return r; });
  const rowH = m.rowH || 64;
  const listTop = y + 4;
  const vis = Math.max(1, Math.floor((FOOT - 8 - listTop) / rowH));
  return { titleLines, subY, slots, rowH, listTop, vis };
}

function drawBackground(g, alpha = 1) {
  g.globalAlpha = 1;
  g.fillStyle = "#08070a"; g.fillRect(0, 0, SW, SH);
  g.globalAlpha = alpha;
  const grad = g.createLinearGradient(0, 0, 0, SH);
  grad.addColorStop(0, C.bg0); grad.addColorStop(1, C.bg1);
  g.fillStyle = grad; g.fillRect(0, 0, SW, SH);
  const glow = g.createRadialGradient(SW * 0.85, -40, 0, SW * 0.85, -40, 520);
  glow.addColorStop(0, "rgba(182,167,220,0.22)"); glow.addColorStop(1, "rgba(182,167,220,0)");
  g.fillStyle = glow; g.fillRect(0, 0, SW, SH);
  g.globalAlpha = 1;
}

function drawIcon(g, id, x, y, s, col) {
  g.save(); g.translate(x, y); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.6; g.lineCap = "round"; g.lineJoin = "round";
  const h = s / 2;
  g.beginPath();
  if (id === "projects") { const q = s * 0.2; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.roundRect(dx * q * 1.15 - q, dy * q * 1.15 - q, q * 2, q * 2, 3); g.stroke(); }
  else if (id === "writing") { for (let i = 0; i < 4; i++) { g.moveTo(-h * 0.55, -h * 0.5 + i * h * 0.34); g.lineTo(h * (i === 3 ? 0.15 : 0.55), -h * 0.5 + i * h * 0.34); } g.stroke(); }
  else if (id === "guestbook") { g.roundRect(-h * 0.55, -h * 0.6, h * 1.1, h * 1.2, 3); g.moveTo(-h * 0.25, -h * 0.6); g.lineTo(-h * 0.25, h * 0.6); g.stroke(); }
  else if (id === "about") { g.arc(0, -h * 0.22, h * 0.26, 0, Math.PI * 2); g.moveTo(-h * 0.5, h * 0.6); g.quadraticCurveTo(0, -h * 0.05, h * 0.5, h * 0.6); g.stroke(); }
  else if (id === "contact") { g.roundRect(-h * 0.6, -h * 0.42, h * 1.2, h * 0.84, 3); g.moveTo(-h * 0.6, -h * 0.38); g.lineTo(0, h * 0.08); g.lineTo(h * 0.6, -h * 0.38); g.stroke(); }
  g.restore();
}

function drawButtonGlyph(g, x, y, letter, fill) {
  g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2);
  g.fillStyle = fill; g.fill();
  g.font = '700 18px "Space Grotesk"'; g.letterSpacing = "0px"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = C.cream; g.fillText(letter, x, y + 1);
}

function drawCopySlot(g, r) {
  g.save();
  g.setLineDash([9, 7]); g.lineWidth = 2; g.strokeStyle = "rgba(239,232,220,0.55)";
  rrect(g, r.x, r.y, r.w, r.h, 10); g.stroke();
  g.setLineDash([]);
  g.textAlign = "left"; g.textBaseline = "middle";
  g.font = '600 15px "Space Grotesk"'; g.letterSpacing = "2px"; g.fillStyle = "rgba(239,232,220,0.5)";
  g.fillText("COPY SLOT ·", r.x + 18, r.y + r.h / 2 + 1);
  const lw = g.measureText("COPY SLOT ·").width;
  g.font = '500 25px "Space Grotesk"'; g.letterSpacing = "0px"; g.fillStyle = "rgba(239,232,220,0.85)";
  g.fillText(fit(g, r.text, r.w - lw - 46), r.x + 26 + lw, r.y + r.h / 2 + 1);
  g.restore();
}

function drawOS(now, dt) {
  const g = sg;
  os.hits = [];
  const f = cur();
  const m = model(f);
  const L = layout(m);
  const n = m.items.length;
  // keep selection in view
  if (f.sel < f.scroll) f.scroll = f.sel;
  if (f.sel >= f.scroll + L.vis) f.scroll = f.sel - L.vis + 1;
  f.scroll = clamp(f.scroll, 0, Math.max(0, n - L.vis));
  const k = reduce ? 1 : Math.min(1, dt * 16);
  os.scrollAnim += (f.scroll - os.scrollAnim) * k;
  os.hl += (f.sel - os.hl) * (reduce ? 1 : Math.min(1, dt * 20));

  drawBackground(g);

  // status bar
  g.textBaseline = "middle"; g.letterSpacing = "3px";
  if (os.stack.length > 1) {
    const parent = model(os.stack[os.stack.length - 2]).title;
    g.font = '600 19px "Space Grotesk"'; g.textAlign = "left"; g.fillStyle = C.accent;
    g.fillText("‹  " + fit(g, parent.toUpperCase(), 380), PAD - 6, 30);
    os.hits.push({ x: 0, y: 0, w: 440, h: 58, fn: () => back() });
  } else {
    g.font = '700 19px "Space Grotesk"'; g.textAlign = "left"; g.fillStyle = C.accent;
    g.fillText("RATKEY", PAD - 6, 30);
  }
  g.font = '600 20px "Space Grotesk"'; g.letterSpacing = "1px"; g.textAlign = "right"; g.fillStyle = C.muted;
  const time = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  g.fillText(time, SW - 84, 30);
  // battery
  g.strokeStyle = C.muted; g.lineWidth = 2; rrect(g, SW - 72, 21, 34, 18, 4); g.stroke();
  g.fillStyle = C.muted; g.fillRect(SW - 37, 26, 3, 8);
  g.fillStyle = C.accent; rrect(g, SW - 69, 24, 22, 12, 2); g.fill();
  if (soundOn) { const sx = SW - 84 - g.measureText(time).width - 34; g.fillStyle = C.dim; g.beginPath(); g.moveTo(sx, 25); g.lineTo(sx + 6, 25); g.lineTo(sx + 13, 19); g.lineTo(sx + 13, 41); g.lineTo(sx + 6, 35); g.lineTo(sx, 35); g.fill(); }
  g.fillStyle = C.line; g.fillRect(PAD - 8, 56, SW - PAD * 2 + 16, 1.5);

  // content (with a short slide on screen change)
  const te = os.trans.t0 < 0 || reduce ? 1 : ease((now - os.trans.t0) / 260);
  g.save();
  g.globalAlpha = te;
  g.translate((1 - te) * 36 * os.trans.dir, 0);

  g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.font = '600 46px "Space Grotesk"'; g.letterSpacing = "-0.5px"; g.fillStyle = C.cream;
  L.titleLines.forEach((line, i) => g.fillText(line, PAD, 106 + i * 50));
  if (m.sub) {
    g.font = '500 23px "Space Grotesk"'; g.letterSpacing = "0.3px"; g.fillStyle = C.muted;
    g.fillText(fit(g, m.sub, SW - PAD * 2), PAD, L.subY + 26);
  }
  for (const s of L.slots) drawCopySlot(g, s);

  // list
  const top = L.listTop, rh = L.rowH;
  g.save();
  g.beginPath(); g.rect(0, top - 2, SW, L.vis * rh + 4); g.clip();
  // highlight
  const hy = top + (os.hl - os.scrollAnim) * rh;
  g.fillStyle = "rgba(143,127,176,0.30)";
  rrect(g, PAD - 14, hy + 3, SW - PAD * 2 + 28, rh - 6, 10); g.fill();
  g.fillStyle = C.accent; rrect(g, PAD - 14, hy + 13, 4, rh - 26, 2); g.fill();
  m.items.forEach((it, i) => {
    const y = top + (i - os.scrollAnim) * rh;
    if (y < top - rh || y > top + L.vis * rh) return;
    const sel = i === f.sel;
    let x = PAD + 4;
    if (m.icons) {
      g.fillStyle = sel ? "rgba(108,90,142,0.9)" : "rgba(255,255,255,0.06)";
      rrect(g, x, y + 11, rh - 22, rh - 22, 10); g.fill();
      drawIcon(g, it.icon, x + (rh - 22) / 2, y + rh / 2, rh - 34, sel ? C.cream : C.muted);
      x += rh - 4;
    }
    g.textBaseline = "middle"; g.textAlign = "right";
    g.font = '500 26px "Space Grotesk"'; g.letterSpacing = "0px"; g.fillStyle = sel ? C.accent : C.dim;
    g.fillText("›", SW - PAD + 2, y + rh / 2);
    let rightW = 0;
    g.font = '500 21px "Space Grotesk"'; g.letterSpacing = "0.3px";
    if (it.right) {
      g.fillStyle = sel ? C.muted : C.dim;
      const rt = fit(g, it.right, 210);
      g.fillText(rt, SW - PAD - 26, y + rh / 2 + 1);
      rightW = g.measureText(rt).width + 40;
    }
    g.textAlign = "left";
    g.font = `${m.icons ? 600 : 500} ${m.icons ? 33 : 29}px "Space Grotesk"`; g.letterSpacing = "-0.2px";
    g.fillStyle = sel ? C.cream : "rgba(239,232,220,0.78)";
    g.fillText(fit(g, it.label, SW - PAD - x - rightW - 30), x + 6, y + rh / 2 + 1);
    const vy0 = Math.max(top, y), vy1 = Math.min(top + L.vis * rh, y + rh);
    if (vy1 - vy0 > rh * 0.5) os.hits.push({ x: 0, y: vy0, w: SW, h: vy1 - vy0, fn: () => { f.sel = i; activate(it); } });
  });
  g.restore();
  // scrollbar
  if (n > L.vis) {
    const trackH = L.vis * rh - 12, th = Math.max(36, (trackH * L.vis) / n);
    const ty = top + 6 + (trackH - th) * (os.scrollAnim / (n - L.vis));
    g.fillStyle = "rgba(255,255,255,0.07)"; rrect(g, SW - 14, top + 6, 5, trackH, 3); g.fill();
    g.fillStyle = C.accent; rrect(g, SW - 14, ty, 5, th, 3); g.fill();
  }
  g.restore();

  // footer
  g.fillStyle = C.line; g.fillRect(PAD - 8, FOOT, SW - PAD * 2 + 16, 1.5);
  g.textBaseline = "middle"; g.textAlign = "left";
  drawButtonGlyph(g, PAD + 6, 612, "A", C.purple);
  g.font = '500 21px "Space Grotesk"'; g.letterSpacing = "0.5px"; g.fillStyle = C.muted; g.textAlign = "left";
  g.fillText("select", PAD + 30, 613);
  os.hits.push({ x: 0, y: FOOT, w: 160, h: SH - FOOT, fn: () => activate(m.items[f.sel]) });
  if (os.stack.length > 1) {
    drawButtonGlyph(g, PAD + 140, 612, "B", "#4a4458");
    g.font = '500 21px "Space Grotesk"'; g.letterSpacing = "0.5px"; g.fillStyle = C.muted; g.textAlign = "left";
    g.fillText("back", PAD + 164, 613);
    os.hits.push({ x: 160, y: FOOT, w: 160, h: SH - FOOT, fn: () => back() });
  }
  g.textAlign = "right"; g.fillStyle = C.dim;
  g.fillText(`${f.sel + 1} / ${n}`, SW - PAD, 613);

  // toast
  if (os.toast) {
    const a = (now - os.toast.t0) / 1900;
    if (a >= 1) os.toast = null;
    else {
      const o = reduce ? 1 : Math.min(1, a * 8, (1 - a) * 5);
      g.globalAlpha = o;
      g.font = '500 23px "Space Grotesk"'; g.letterSpacing = "0.3px"; g.textAlign = "center";
      const tw = Math.min(SW - 80, g.measureText(os.toast.text).width + 52);
      g.fillStyle = "rgba(14,12,20,0.94)"; rrect(g, SW / 2 - tw / 2, FOOT - 66, tw, 50, 25); g.fill();
      g.strokeStyle = "rgba(182,167,220,0.45)"; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = C.cream; g.fillText(fit(g, os.toast.text, tw - 40), SW / 2, FOOT - 40);
      g.globalAlpha = 1;
    }
  }
}

function drawBoot(t) {
  const g = sg;
  const back = ease(t / 0.45);
  drawBackground(g, back);
  g.textAlign = "center"; g.textBaseline = "middle";
  const word = "RATKEY";
  g.font = '700 92px "Space Grotesk"'; g.letterSpacing = "14px";
  const total = g.measureText(word).width;
  let x = SW / 2 - total / 2;
  g.textAlign = "left";
  for (let i = 0; i < word.length; i++) {
    const lt = ease((t - 0.45 - i * 0.07) / 0.45);
    g.globalAlpha = lt;
    g.fillStyle = i === 0 ? C.accent : C.cream;
    g.fillText(word[i], x, SH / 2 - 30 + (1 - lt) * 26);
    x += g.measureText(word[i]).width + 14;
  }
  g.globalAlpha = ease((t - 1.15) / 0.4);
  g.textAlign = "center";
  g.font = '500 20px "Space Grotesk"'; g.letterSpacing = "6px"; g.fillStyle = C.muted;
  g.fillText("BENRATKEY.COM  ·  R1", SW / 2, SH / 2 + 40);
  // progress
  const p = ease((t - 1.3) / 0.9);
  g.globalAlpha = t > 1.3 ? 1 : 0;
  g.fillStyle = "rgba(255,255,255,0.08)"; rrect(g, SW / 2 - 120, SH / 2 + 96, 240, 6, 3); g.fill();
  g.fillStyle = C.accent; rrect(g, SW / 2 - 120, SH / 2 + 96, 240 * p, 6, 3); g.fill();
  // fade into home
  if (t > 2.3) { g.globalAlpha = ease((t - 2.3) / 0.3); drawBackground(g, 1); }
  g.globalAlpha = 1;
}

function drawOff(level = 0) {
  const g = sg;
  g.globalAlpha = 1;
  g.fillStyle = "#121116"; g.fillRect(0, 0, SW, SH);
  const sheen = g.createLinearGradient(0, 0, SW, SH);
  sheen.addColorStop(0, "rgba(255,255,255,0.05)"); sheen.addColorStop(0.5, "rgba(255,255,255,0)"); sheen.addColorStop(1, "rgba(255,255,255,0.02)");
  g.fillStyle = sheen; g.fillRect(0, 0, SW, SH);
  if (level > 0) { g.fillStyle = `rgba(182,167,220,${0.06 * level})`; g.fillRect(0, 0, SW, SH); }
}

function brightness(now) {
  if (os.phase === "on") return 1;
  if (os.phase === "boot") return ease((now - os.t0) / 1000 / 0.45);
  if (os.phase === "shutdown") return 1 - ease((now - os.t0) / 1000 / 0.5);
  return 0;
}

function updateScreen(now, dt) {
  if (os.phase === "off") {
    if (!os.offDrawn) { drawOff(); screenTex.needsUpdate = true; os.offDrawn = true; }
    return;
  }
  os.offDrawn = false;
  if (os.phase === "boot") {
    const t = (now - os.t0) / 1000;
    if (!os.chimed && t > 0.5) { os.chimed = true; sfx.chime(); }
    if (t >= 2.6) { os.phase = "on"; os.trans = { t0: now, dir: 1 }; drawOS(now, dt); }
    else drawBoot(t);
  } else if (os.phase === "on") {
    drawOS(now, dt);
  } else if (os.phase === "shutdown") {
    const t = (now - os.t0) / 1000;
    drawOS(now, dt);
    const g = sg;
    // the picture collapses toward a thin bright band, then fades
    const k = ease(t / 0.45);
    g.fillStyle = `rgba(8,7,10,${k})`; g.fillRect(0, 0, SW, SH);
    if (t >= 0.55) { os.phase = "off"; }
  }
  screenTex.needsUpdate = true;
}

// ---------------------------------------------------------------- navigation
function isOn() { return os.phase === "on"; }
function activate(it) {
  if (!it) return;
  if (it.back) return back();
  if (it.go) {
    os.stack.push({ id: it.go, arg: it.arg, sel: 0, scroll: 0 });
    os.trans = { t0: performance.now(), dir: 1 };
    os.scrollAnim = 0; os.hl = 0;
    sfx.select();
  } else if (it.action) { it.action(); }
  else if (it.toast) { sfx.select(); toast(it.toast); }
}
function back() {
  if (os.stack.length <= 1) { sfx.nope(); return; }
  os.stack.pop();
  const f = cur();
  os.scrollAnim = f.scroll; os.hl = f.sel;
  os.trans = { t0: performance.now(), dir: -1 };
  sfx.back();
}
function goHome() {
  if (os.stack.length === 1) { sfx.nope(); return; }
  os.stack = [os.stack[0]];
  os.scrollAnim = cur().scroll; os.hl = cur().sel;
  os.trans = { t0: performance.now(), dir: -1 };
  sfx.back();
}
function move(d) {
  const f = cur(); const n = model(f).items.length;
  const s = clamp(f.sel + d, 0, n - 1);
  if (s === f.sel) { sfx.nope(); return; }
  f.sel = s; sfx.tick();
}
function togglePower() {
  sfx.power();
  if (os.phase === "off" || os.phase === "shutdown") {
    os.phase = reduce ? "on" : "boot";
    os.t0 = performance.now(); os.chimed = false;
    os.stack = [{ id: "home", sel: 0, scroll: 0 }]; os.hl = 0; os.scrollAnim = 0;
    os.trans = { t0: -1, dir: 1 };
    if (reduce) sfx.chime();
    hint.classList.add("gone");
  } else {
    os.phase = reduce ? "off" : "shutdown";
    os.t0 = performance.now();
  }
}
function input(btn, dir) {
  if (btn === "power") return togglePower();
  if (btn === "sound") { setSound(!soundOn); if (soundOn) sfx.tick(); if (isOn()) toast(soundOn ? "sound on" : "sound off"); return; }
  if (!isOn()) { nudgeHint(); return; }
  if (btn === "a") return activate(model(cur()).items[cur().sel]);
  if (btn === "b") return back();
  if (btn === "home") return goHome();
  if (btn === "dpad") {
    if (dir === "up") move(-1);
    else if (dir === "down") move(1);
    else if (dir === "left") back();
    else if (dir === "right") activate(model(cur()).items[cur().sel]);
  }
}

// ---------------------------------------------------------------- physical presses
const press = { a: 0, b: 0, home: 0, sound: 0, dpad: 0 };
const pressTarget = { a: 0, b: 0, home: 0, sound: 0, dpad: 0 };
let dpadDir = null;
const knobState = { x: P.knobOff };
function pressStart(btn, dir) {
  if (btn === "power") { input("power"); return; }
  pressTarget[btn] = 1;
  if (btn === "dpad") dpadDir = dir;
  sfx.press();
  input(btn, dir);
}
function pressEnd(btn) {
  if (!btn || btn === "power") return;
  if (pressTarget[btn]) sfx.release();
  pressTarget[btn] = 0;
}
function animatePresses(dt) {
  for (const k in press) {
    const tgt = pressTarget[k];
    press[k] += (tgt - press[k]) * Math.min(1, dt * (tgt ? 45 : 16));
  }
  btnA.position.z = -press.a * 0.09;
  btnB.position.z = -press.b * 0.09;
  btnHome.position.z = 0.03 - press.home * 0.05;
  btnSound.position.z = 0.03 - press.sound * 0.05;
  const r = press.dpad * 0.17;
  dpad.rotation.set(dpadDir === "up" ? -r : dpadDir === "down" ? r : 0, dpadDir === "right" ? r : dpadDir === "left" ? -r : 0, 0);
  dpad.position.z = -press.dpad * 0.03;
  const on = os.phase === "on" || os.phase === "boot";
  const kt = on ? P.knobOn : P.knobOff;
  knobState.x += (kt - knobState.x) * (reduce ? 1 : Math.min(1, dt * 18));
  knob.position.x = knobState.x;
}

// ---------------------------------------------------------------- pointer input
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const pickables = [screen, knob.userData.hit, ...knob.children.filter((c) => c.userData.btn), ...dpad.children.filter((c) => c.userData.btn), btnA, btnB, btnHome, btnSound];
function pick(e, list = pickables) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(list, false)[0];
}
const ptr = new Map();
const tmpV = new THREE.Vector3();
canvas.addEventListener("pointerdown", (e) => {
  ensureAudio();
  const hit = pick(e);
  if (!hit) return;
  const obj = hit.object;
  canvas.setPointerCapture(e.pointerId);
  if (obj === screen) {
    const cx = hit.uv.x * SW, cy = (1 - hit.uv.y) * SH;
    ptr.set(e.pointerId, { kind: "screen", cx, cy, lastY: cy, acc: 0, moved: false });
    return;
  }
  const btn = obj.userData.btn;
  let dir = null;
  if (btn === "dpad") {
    tmpV.copy(hit.point); dpad.worldToLocal(tmpV);
    if (Math.hypot(tmpV.x, tmpV.y) < 0.18) dir = null;
    else dir = Math.abs(tmpV.x) > Math.abs(tmpV.y) ? (tmpV.x > 0 ? "right" : "left") : (tmpV.y > 0 ? "up" : "down");
    if (!dir) { dpadDir = null; pressTarget.dpad = 1; sfx.press(); ptr.set(e.pointerId, { kind: "btn", btn }); return; }
  }
  ptr.set(e.pointerId, { kind: "btn", btn });
  pressStart(btn, dir);
});
canvas.addEventListener("pointermove", (e) => {
  const p = ptr.get(e.pointerId);
  if (p && p.kind === "screen" && isOn()) {
    const hit = pick(e, [screen]);
    if (!hit) return;
    const cy = (1 - hit.uv.y) * SH;
    if (Math.abs(cy - p.cy) > 14) p.moved = true;
    p.acc += cy - p.lastY; p.lastY = cy;
    const rh = model(cur()).rowH || 64;
    while (Math.abs(p.acc) > rh * 0.8) {
      const d = p.acc > 0 ? -1 : 1; p.acc += d * rh * 0.8;
      const f = cur(); const n = model(f).items.length;
      const ns = clamp(f.sel + d, 0, n - 1);
      if (ns !== f.sel) { f.sel = ns; sfx.tick(); }
    }
  }
  if (e.pointerType === "mouse" && !p) {
    const hit = pick(e);
    canvas.classList.toggle("pointer", !!hit && (hit.object !== screen || isOn()));
  }
});
function endPointer(e) {
  const p = ptr.get(e.pointerId);
  if (!p) return;
  ptr.delete(e.pointerId);
  if (p.kind === "btn") pressEnd(p.btn);
  else if (p.kind === "screen" && !p.moved && e.type === "pointerup") {
    if (!isOn()) { if (os.phase === "off") nudgeHint(); return; }
    for (let i = os.hits.length - 1; i >= 0; i--) {
      const h = os.hits[i];
      if (p.cx >= h.x && p.cx <= h.x + h.w && p.cy >= h.y && p.cy <= h.y + h.h) { h.fn(); return; }
    }
  }
}
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);

// parallax (mouse only, so taps don't swing the console)
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  tilt.ty = ((e.clientX / innerWidth) * 2 - 1) * 0.26;
  tilt.tx = ((e.clientY / innerHeight) * 2 - 1) * 0.14;
});
document.addEventListener("pointerleave", () => { tilt.tx = 0; tilt.ty = 0; });

// keyboard
const KEYS = {
  ArrowUp: ["dpad", "up"], ArrowDown: ["dpad", "down"], ArrowLeft: ["dpad", "left"], ArrowRight: ["dpad", "right"],
  Enter: ["a"], " ": ["a"], z: ["a"], a: ["a"], Escape: ["b"], Backspace: ["b"], x: ["b"], b: ["b"],
  h: ["home"], m: ["sound"], p: ["power"],
};
addEventListener("keydown", (e) => {
  const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!k || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest && e.target.closest("button") && (e.key === "Enter" || e.key === " ")) return;
  e.preventDefault();
  ensureAudio();
  if (e.repeat && k[0] !== "dpad") return;
  if (e.repeat) { input("dpad", k[1]); sfx.tick(); return; }
  pressStart(k[0], k[1]);
});
addEventListener("keyup", (e) => {
  const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (k) pressEnd(k[0]);
});

// HTML chrome
const hint = $("#hint");
hint.addEventListener("click", () => { ensureAudio(); togglePower(); });
function nudgeHint() {
  if (os.phase !== "off") return;
  hint.classList.remove("gone", "nudge"); void hint.offsetWidth; hint.classList.add("nudge");
}
$("#mute").addEventListener("click", () => {
  const fresh = !actx;
  ensureAudio();
  if (fresh) { if (!soundOn) setSound(true); }
  else setSound(!soundOn);
  if (soundOn) sfx.tick();
});

// ---------------------------------------------------------------- layout + loop
const view = { center: -0.7 };
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const aspect = w / h;
  const halfH = Math.max(7.0, 3.62 / aspect);
  const fovR = THREE.MathUtils.degToRad(camera.fov / 2);
  const dist = halfH / Math.tan(fovR);
  const elev = 0.1;
  view.center = aspect < 0.75 ? -0.35 : -0.7;
  camera.position.set(0, view.center + Math.sin(elev) * dist, Math.cos(elev) * dist);
  camera.lookAt(0, view.center, 0);
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const hintPos = new THREE.Vector3();
let last = performance.now();
const t0 = last;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = (now - t0) / 1000;

  // ambient float + parallax
  let floatY = 0;
  if (!reduce) {
    floatY = Math.sin(t * 0.75) * 0.16;
    root.position.y = floatY;
    tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 2.5);
    tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 2.5);
    root.rotation.set(0.04 + tilt.x + Math.sin(t * 0.55) * 0.02, -0.16 + tilt.y + Math.sin(t * 0.33) * 0.06, Math.sin(t * 0.5) * 0.015);
  } else {
    root.rotation.set(0.04, -0.16, 0);
  }
  shadow.scale.setScalar(1 - floatY * 0.25);
  shadow.material.opacity = 0.8 - floatY * 0.6;

  animatePresses(dt);
  updateScreen(now, dt);

  const b = brightness(now);
  const lit = os.phase !== "off";
  M.led.emissiveIntensity += ((lit ? 3 : 0) - M.led.emissiveIntensity) * Math.min(1, dt * 20);
  ledGlow.material.opacity = Math.min(0.9, M.led.emissiveIntensity / 3.3);
  pool.material.opacity = b * 0.35;

  // keep the "press power" hint pinned to the switch
  if (!hint.classList.contains("gone")) {
    hintPos.set(P.slot.x, P.screen.y + P.screen.h / 2 - 0.05, 0.2);
    device.localToWorld(hintPos).project(camera);
    hint.style.left = ((hintPos.x + 1) / 2) * innerWidth + "px";
    hint.style.top = ((1 - hintPos.y) / 2) * innerHeight + "px";
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

async function start() {
  try {
    await Promise.race([
      Promise.all(["400", "500", "600", "700"].map((w) => document.fonts.load(`${w} 40px "Space Grotesk"`))),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch {}
  drawPrint();
  bezelPrint();
  requestAnimationFrame((n) => { last = n; frame(n); $("#loading").remove(); });
  setTimeout(() => { if (os.phase === "off") hint.classList.remove("gone"); }, reduce ? 0 : 900);
  // ?on boots straight to the menu (handy for screenshots and for returning visitors later)
  if (new URLSearchParams(location.search).has("on")) { os.phase = "on"; hint.classList.add("gone"); }
}
start();
