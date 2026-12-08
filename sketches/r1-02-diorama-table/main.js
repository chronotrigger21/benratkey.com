import * as THREE from "three";

/* ============================================================
   r1-02 Diorama on a table
   One papercraft island on a cutting mat. Buildings are sections.
   ============================================================ */

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;

// ---------- content (real names only; prose goes in copy slots) ----------
const SITES = {
  projects: {
    name: "The Workshop", section: "Projects", tag: "Workshop",
    items: [
      ["Memex", "media tracker"], ["Hard 17", "blackjack trainer"], ["Mosswick", "game"],
      ["Monoco", "tasks"], ["Lumiere", "personal CRM"], ["Flight award tracker", "for a friend"],
      ["Personal AI agent", "home server"], ["Time Travel", "Claude skill"], ["Unciv controller support", "fork"],
    ],
    slot: "One line: what comes out of the workshop",
  },
  writing: {
    name: "The Telegraph Office", section: "Writing", tag: "Telegraph",
    sub: "What Hath God Wrought",
    items: [
      ["Weekly round up #03: AI and tech", "Jun 24, 2026"],
      ["Weekly round up #02: Games and emulation", "Jun 11, 2026"],
      ["Weekly round up #01: Personal updates from Oregon", "May 27, 2026"],
      ["books I read in 2023", "Jan 17, 2024"],
      ["advice to my past self", "Jul 13, 2023"],
      ["All dispatches", "→"],
    ],
    slot: "One line: what the blog is for",
  },
  guestbook: {
    name: "The Inn", section: "Guestbook", tag: "Inn",
    items: [["Sign the guestbook", "pen on a string"], ["Read the register", "→"]],
    slot: "One line: a welcome for visitors",
    note: "Visitor entries would hang here.",
  },
  about: {
    name: "The Cottage", section: "About", tag: "Cottage",
    items: [["About", "→"], ["Friends & neighbors", "→"]],
    slot: "Two lines: who you are, what you're into",
  },
  contact: {
    name: "The Post Box", section: "Contact", tag: "Post box",
    items: [["Email", "→"], ["GitHub", "chronotrigger21"]],
    slot: "One line: how you like to be reached",
  },
  colophon: {
    name: "The Lighthouse", section: "Colophon", tag: "Lighthouse",
    items: [["How this site was built", "→"], ["Version archive", "every design"], ["2023 · Courier New site", "v1"]],
    slot: "One line: how this site was made",
  },
};
const ORDER = ["projects", "writing", "guestbook", "about", "contact", "colophon"];

// ---------- helpers ----------
function rng(seed) { // mulberry32
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(1702);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- renderer / scene ----------
const canvas = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const ROOM = new THREE.Color("#3a3126");
scene.background = ROOM;
scene.fog = new THREE.Fog(ROOM, 20, 60);

const camera = new THREE.PerspectiveCamera(30, 1, 0.3, 160);

// lights: a warm desk lamp (key) + soft room fill
const hemi = new THREE.HemisphereLight("#fff3dc", "#5d4a33", 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight("#fff0d4", 2.6);
sun.position.set(-5.5, 10, 4.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 30 });
sun.shadow.radius = 3;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.015;
scene.add(sun);

// ---------- paper fibre texture ----------
function paperTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const img = g.createImageData(256, 256);
  const r = rng(9);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 236 + r() * 19;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.07; g.strokeStyle = "#000";
  for (let i = 0; i < 70; i++) { // fibres
    const x = r() * 256, y = r() * 256, a = r() * Math.PI, l = 6 + r() * 16;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const PAPER = paperTexture();
const matCache = new Map();
function M(color, extra = {}) {
  const k = color + JSON.stringify(extra);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshLambertMaterial({ color, map: PAPER, flatShading: true, ...extra }));
  return matCache.get(k);
}

const C = {
  parchment: "#efe6d2", parchmentDeep: "#e2d5b8", cream: "#f6efdf",
  sage: "#a3ae8a", sageLight: "#bcc5a2", olive: "#6f7446", forest: "#2f3b26", forestMid: "#4c5a39",
  oxblood: "#7a2e28", oxLight: "#9a4a3c", ink: "#2a2a22",
  kraft: "#c9a878", kraftLight: "#dcc199", kraftDark: "#a68456",
  sea: "#bccbc4", seaEdge: "#e4ebe4", lamp: "#e8963c", window: "#3d4436",
};

function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// ---------- table, cutting mat ----------
async function buildTable() {
  // wooden table: canvas grain
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#7c5a3a"; g.fillRect(0, 0, 512, 512);
  const r = rng(44);
  for (let i = 0; i < 160; i++) {
    const y = r() * 512, amp = 2 + r() * 6, f = 0.004 + r() * 0.01;
    g.strokeStyle = r() > 0.5 ? "rgba(50,30,15,.18)" : "rgba(170,125,80,.14)";
    g.lineWidth = 0.5 + r() * 2.2;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x * f + i) * amp);
    g.stroke();
  }
  for (let i = 0; i < 6; i++) { // plank seams
    g.fillStyle = "rgba(30,18,8,.45)"; g.fillRect(0, i * 85 + 40, 512, 2);
  }
  const wood = new THREE.CanvasTexture(c);
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(5, 5); wood.colorSpace = THREE.SRGBColorSpace; wood.anisotropy = 8;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshLambertMaterial({ map: wood }));
  table.rotation.x = -Math.PI / 2; table.position.y = -0.06; table.receiveShadow = true;
  scene.add(table);

  // self-healing cutting mat with grid + ruler numbers
  try { await document.fonts.load('600 22px "Space Grotesk"'); } catch {}
  const W = 13, D = 10, px = 90;
  const mc = document.createElement("canvas"); mc.width = W * px; mc.height = D * px;
  const mg = mc.getContext("2d");
  mg.fillStyle = "#34432f"; mg.fillRect(0, 0, mc.width, mc.height);
  for (let i = 0; i <= W * 4; i++) {
    const x = (i * px) / 4;
    mg.strokeStyle = i % 4 === 0 ? "rgba(214,226,190,.42)" : "rgba(214,226,190,.13)"; mg.lineWidth = i % 4 === 0 ? 2 : 1;
    mg.beginPath(); mg.moveTo(x, 0); mg.lineTo(x, mc.height); mg.stroke();
  }
  for (let i = 0; i <= D * 4; i++) {
    const y = (i * px) / 4;
    mg.strokeStyle = i % 4 === 0 ? "rgba(214,226,190,.42)" : "rgba(214,226,190,.13)"; mg.lineWidth = i % 4 === 0 ? 2 : 1;
    mg.beginPath(); mg.moveTo(0, y); mg.lineTo(mc.width, y); mg.stroke();
  }
  mg.strokeStyle = "rgba(214,226,190,.2)"; mg.lineWidth = 1.5; // 45° guides
  mg.beginPath(); mg.moveTo(0, 0); mg.lineTo(mc.height, mc.height); mg.moveTo(mc.width, 0); mg.lineTo(mc.width - mc.height, mc.height); mg.stroke();
  mg.fillStyle = "rgba(226,234,204,.75)"; mg.font = '600 22px "Space Grotesk", sans-serif'; mg.textAlign = "center";
  for (let i = 1; i < W; i++) { mg.fillText(String(i), i * px, 30); mg.fillText(String(i), i * px, mc.height - 14); }
  mg.textAlign = "left";
  for (let i = 1; i < D; i++) mg.fillText(String(i), 10, i * px + 8);
  mg.font = '500 18px "Space Grotesk", sans-serif'; mg.fillStyle = "rgba(226,234,204,.5)";
  mg.fillText("SELF-HEALING · BENRATKEY.COM · SHEET 01", mc.width - 470, mc.height - 44);
  const matTex = new THREE.CanvasTexture(mc); matTex.colorSpace = THREE.SRGBColorSpace; matTex.anisotropy = 8;
  const matEdge = M("#2a3626");
  const mat = new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, D), [matEdge, matEdge, new THREE.MeshLambertMaterial({ map: matTex }), matEdge, matEdge, matEdge]);
  mat.position.set(0.4, -0.03, 0.2); mat.rotation.y = -0.06; mat.receiveShadow = true;
  scene.add(mat);

  // pencil lying on the mat
  const pencil = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.6, 6), M("#c98f3e"));
  shaft.rotation.z = Math.PI / 2; pencil.add(shaft);
  const wood2 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 6), M(C.kraftLight));
  wood2.rotation.z = -Math.PI / 2; wood2.position.x = 1.44; pencil.add(wood2);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 6), M(C.ink));
  lead.rotation.z = -Math.PI / 2; lead.position.x = 1.62; pencil.add(lead);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 6), M("#b9b4ab")); ferrule.rotation.z = Math.PI / 2; ferrule.position.x = -1.38; pencil.add(ferrule);
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 6), M("#c98a80")); eraser.rotation.z = Math.PI / 2; eraser.position.x = -1.53; pencil.add(eraser);
  pencil.traverse((m) => { m.castShadow = true; m.receiveShadow = true; });
  pencil.position.set(4.9, 0.075, 2.9); pencil.rotation.y = 0.55;
  scene.add(pencil);

  // paper offcuts
  for (const [x, z, ry, w, d, col] of [[-5.0, 3.2, 0.4, 0.9, 0.5, C.kraftLight], [-4.6, 3.5, -0.3, 0.6, 0.35, C.sageLight], [5.1, -3.0, 0.9, 0.7, 0.4, C.parchment]]) {
    const s = box(w, 0.012, d, M(col), x, 0.006, z, scene); s.rotation.y = ry;
  }
}

// ---------- island layers (stacked card) ----------
function blob(cx, cz, R, seed, amp = 0.1) {
  const r = rng(seed);
  const a1 = r() * 6.28, a2 = r() * 6.28, a3 = r() * 6.28;
  const rAt = (t) => R * (1 + amp * Math.sin(3 * t + a1) + amp * 0.6 * Math.sin(5 * t + a2) + amp * 0.35 * Math.sin(8 * t + a3));
  const pts = [];
  const N = 44;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const rr = rAt(t);
    pts.push(new THREE.Vector2(cx + Math.cos(t) * rr, -(cz + Math.sin(t) * rr)));
  }
  const contains = (x, z, inset = 0) => {
    const dx = x - cx, dz = z - cz;
    return Math.hypot(dx, dz) < rAt(Math.atan2(dz, dx)) - inset;
  };
  return { pts, rAt, contains, cx, cz };
}
const LAYERS = [];
function addLayer(b, y0, thick, top, side) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(b.pts), { depth: thick, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, [M(top), M(side)]);
  m.position.y = y0; m.castShadow = m.receiveShadow = true;
  scene.add(m);
  LAYERS.push({ b, top: y0 + thick });
  return m;
}

const SEA = blob(0, 0.1, 4.25, 3, 0.06);
const BEACH = blob(0, 0, 3.05, 11, 0.1);
const LAND = blob(0.05, -0.05, 2.72, 11, 0.1);
const HILL = blob(-1.45, -1.25, 0.95, 21, 0.12);
const PEAK = blob(-1.5, -1.3, 0.55, 23, 0.1);

function buildIsland() {
  addLayer(SEA, 0, 0.02, C.sea, C.seaEdge);
  addLayer(BEACH, 0.02, 0.12, C.kraftLight, C.cream);
  addLayer(LAND, 0.14, 0.12, C.sage, "#dfe3cf");
  addLayer(HILL, 0.26, 0.12, "#8e9a6c", "#dfe3cf");
  addLayer(PEAK, 0.38, 0.12, C.olive, "#d6d9bf");
}
function groundAt(x, z) {
  let h = 0.02;
  for (const L of LAYERS) if (L.b.contains(x, z)) h = L.top;
  return h;
}

// ---------- building kit ----------
function gabled(w, h, roofH, d, wallMat, roofMat, parent) {
  const g = new THREE.Group();
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(0, h + roofH), new THREE.Vector2(-w / 2, h)]);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const body = new THREE.Mesh(geo, wallMat); body.castShadow = body.receiveShadow = true; g.add(body);
  // two card panels for the roof, with visible thickness + overhang
  const t = 0.028, oh = 0.07;
  const half = w / 2, slope = Math.hypot(half, roofH), a = Math.atan2(roofH, half);
  const L = slope + oh;
  for (const side of [1, -1]) {
    const p = box(L, t, d + oh * 2, roofMat, 0, 0, 0, g);
    const ux = (side * half) / slope, uy = -roofH / slope; // ridge -> eave
    const nx = (side * roofH) / slope, ny = half / slope;  // outward normal
    p.position.set(ux * (L / 2) + nx * (t / 2), h + roofH + uy * (L / 2) + ny * (t / 2), 0);
    p.rotation.z = -side * a;
  }
  parent.add(g);
  return g;
}
function windowsOn(parent, list, z, mat = M(C.window)) {
  for (const [x, y, w = 0.08, h = 0.1] of list) box(w, h, 0.012, mat, x, y, z, parent);
}

// smoke, flags, etc. collected for animation
const SMOKES = [];
const FLAGS = [];
function chimney(parent, x, y, z, h = 0.32) {
  box(0.1, h, 0.1, M(C.oxLight), x, y + h / 2, z, parent);
  box(0.13, 0.03, 0.13, M(C.kraftDark), x, y + h, z, parent);
  return new THREE.Vector3(x, y + h + 0.04, z);
}
function tree(x, z, s = 1, col) {
  const y = groundAt(x, z);
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * s, 0.03 * s, 0.14 * s, 5), M(C.kraftDark));
  trunk.position.y = 0.07 * s; g.add(trunk);
  const tiers = rand() > 0.45 ? 2 : 1;
  for (let i = 0; i < tiers; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry((0.2 - i * 0.05) * s, (0.34 - i * 0.06) * s, 5), M(col));
    cone.position.y = (0.26 + i * 0.16) * s; cone.rotation.y = rand() * 3;
    g.add(cone);
  }
  g.traverse((m) => { m.castShadow = m.receiveShadow = true; });
  g.position.set(x, y, z); g.rotation.y = rand() * 6;
  scene.add(g);
}

// ---------- the six places ----------
function buildWorkshop(g) {
  const w = 1.0, h = 0.42, d = 0.68;
  box(w, h, d, M(C.kraftLight), 0, h / 2, 0, g);
  // sawtooth roof: three folded teeth with north lights
  const tw = w / 3, th = 0.2;
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(tw, 0), new THREE.Vector2(tw, th)]);
    const geo = new THREE.ExtrudeGeometry(s, { depth: d + 0.06, bevelEnabled: false });
    geo.translate(-w / 2 + i * tw, h, -(d + 0.06) / 2);
    const m = new THREE.Mesh(geo, [M(C.kraft), M(C.olive)]); m.castShadow = m.receiveShadow = true; g.add(m);
    box(0.012, th * 0.7, d * 0.9, M(C.window), -w / 2 + (i + 1) * tw + 0.001, h + th * 0.4, 0, g);
  }
  box(0.36, 0.3, 0.014, M(C.kraftDark), -0.12, 0.15, d / 2 + 0.002, g); // big doors
  box(0.012, 0.3, 0.02, M(C.ink), -0.12, 0.15, d / 2 + 0.008, g);
  windowsOn(g, [[0.25, 0.24, 0.16, 0.12], [0.42, 0.24, 0.06, 0.12]], d / 2 + 0.003);
  box(0.4, 0.05, 0.12, M(C.oxblood), -0.12, 0.36, d / 2 + 0.06, g); // awning lintel
  // crates + workbench outside
  box(0.14, 0.12, 0.14, M(C.kraft), 0.62, 0.06, 0.2, g);
  box(0.11, 0.1, 0.11, M(C.kraftDark), 0.6, 0.17, 0.2, g).rotation.y = 0.4;
  box(0.12, 0.1, 0.12, M(C.kraft), 0.64, 0.05, 0.38, g).rotation.y = -0.3;
  const top = chimney(g, -0.36, h, -0.18, 0.42);
  return { height: h + 0.45, smoke: [top], focus: 0.95 };
}
function buildTelegraph(g) {
  const w = 0.72, h = 0.72, d = 0.6;
  gabled(w, h, 0.3, d, M(C.parchment), M(C.oxblood), g);
  windowsOn(g, [[-0.2, 0.55, 0.08, 0.12], [0, 0.55, 0.08, 0.12], [0.2, 0.55, 0.08, 0.12], [-0.2, 0.17, 0.12, 0.18], [0.2, 0.17, 0.12, 0.18]], d / 2 + 0.003);
  box(0.12, 0.24, 0.014, M(C.forest), 0, 0.12, d / 2 + 0.003, g); // door
  box(0.66, 0.025, 0.06, M(C.forest), 0, 0.38, d / 2 + 0.03, g); // string course ledge
  // projecting sign, broadsheet-style
  box(0.012, 0.012, 0.16, M(C.ink), -w / 2 - 0.005, 0.44, d / 2 - 0.06, g);
  box(0.16, 0.12, 0.012, M(C.cream), -w / 2 - 0.09, 0.39, d / 2 - 0.0, g);
  box(0.12, 0.012, 0.014, M(C.oxblood), -w / 2 - 0.09, 0.415, d / 2 + 0.002, g);
  windowsOn(g, [[0, 0.88, 0.1, 0.1]], d / 2 + 0.003, M(C.cream)); // gable clock
  // insulator rack on the side wall
  box(0.012, 0.04, 0.24, M(C.ink), w / 2 + 0.006, 0.66, 0, g);
  return { height: h + 0.36, smoke: [], focus: 0.85 };
}
function buildInn(g) {
  const w = 0.9, h = 0.5, d = 0.62;
  gabled(w, h, 0.3, d, M(C.parchmentDeep), M(C.forestMid), g);
  windowsOn(g, [[-0.28, 0.3, 0.12, 0.12], [0.28, 0.3, 0.12, 0.12]], d / 2 + 0.003, M("#7a5a30"));
  box(0.15, 0.24, 0.014, M(C.oxblood), 0, 0.12, d / 2 + 0.003, g);
  // hanging sign
  box(0.016, 0.016, 0.2, M(C.ink), -0.36, 0.42, d / 2 + 0.1, g);
  box(0.012, 0.14, 0.18, M(C.kraft), -0.36, 0.32, d / 2 + 0.12, g);
  // bench
  box(0.3, 0.025, 0.08, M(C.kraftDark), 0.3, 0.08, d / 2 + 0.12, g);
  box(0.02, 0.08, 0.06, M(C.kraftDark), 0.17, 0.04, d / 2 + 0.12, g);
  box(0.02, 0.08, 0.06, M(C.kraftDark), 0.43, 0.04, d / 2 + 0.12, g);
  // flagpole + waving flag
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), M(C.ink));
  pole.position.set(0, h + 0.3 + 0.25, -0.12); pole.castShadow = true; g.add(pole);
  const fgeo = new THREE.PlaneGeometry(0.32, 0.18, 8, 1); fgeo.translate(0.16, 0, 0);
  const flag = new THREE.Mesh(fgeo, M(C.oxblood, { side: THREE.DoubleSide }));
  flag.position.set(0.012, h + 0.3 + 0.41, -0.12); flag.castShadow = true; g.add(flag);
  FLAGS.push({ mesh: flag, base: fgeo.attributes.position.array.slice() });
  return { height: h + 0.36, smoke: [], focus: 0.9 };
}
function buildCottage(g) {
  const w = 0.56, h = 0.32, d = 0.5;
  gabled(w, h, 0.32, d, M(C.kraftLight), M(C.olive), g);
  windowsOn(g, [[-0.16, 0.18, 0.1, 0.1], [0.17, 0.18, 0.1, 0.1]], d / 2 + 0.003, M("#5b5a3c"));
  box(0.11, 0.2, 0.014, M(C.oxblood), 0.0, 0.1, d / 2 + 0.003, g);
  const top = chimney(g, 0.15, h + 0.1, -0.1, 0.32);
  // garden fence
  for (let i = 0; i < 6; i++) box(0.018, 0.08, 0.018, M(C.cream), -0.3 + i * 0.12, 0.04, d / 2 + 0.24, g);
  box(0.62, 0.016, 0.012, M(C.cream), 0, 0.06, d / 2 + 0.24, g);
  // Pepper, a small paper dachshund
  const dog = new THREE.Group();
  box(0.2, 0.05, 0.05, M("#6e4528"), 0, 0.055, 0, dog);
  box(0.06, 0.055, 0.045, M("#6e4528"), 0.12, 0.085, 0, dog);
  box(0.04, 0.025, 0.03, M("#5a371e"), 0.165, 0.075, 0, dog);
  box(0.015, 0.04, 0.012, M("#4d2f19"), 0.11, 0.09, 0.03, dog);
  for (const [lx, lz] of [[-0.08, 0.018], [-0.08, -0.018], [0.07, 0.018], [0.07, -0.018]]) box(0.016, 0.035, 0.016, M("#5a371e"), lx, 0.018, lz, dog);
  box(0.07, 0.012, 0.012, M("#6e4528"), -0.13, 0.08, 0, dog).rotation.z = 0.5;
  dog.position.set(0.3, 0, d / 2 + 0.1); dog.rotation.y = -0.5;
  g.add(dog);
  return { height: h + 0.6, smoke: [top], focus: 0.7 };
}
function buildPostbox(g) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 6), M(C.kraftDark));
  post.position.y = 0.13; post.castShadow = true; g.add(post);
  box(0.14, 0.1, 0.22, M(C.oxblood), 0, 0.31, 0, g);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 8, 1, false, 0, Math.PI), M(C.oxblood));
  cap.rotation.order = "ZYX";
  cap.rotation.set(Math.PI / 2, 0, Math.PI / 2); cap.position.y = 0.36; cap.castShadow = true; g.add(cap);
  box(0.11, 0.09, 0.008, M(C.ink), 0, 0.32, 0.112, g);
  const flag = box(0.012, 0.11, 0.025, M(C.lamp), 0.077, 0.38, -0.04, g);
  // the paper path to the post box
  for (let i = 0; i < 5; i++) box(0.16, 0.012, 0.1, M(C.parchment), -0.05 - i * 0.12, 0.006, -0.2 - i * 0.14, g).rotation.y = 0.5 + i * 0.1;
  return { height: 0.48, smoke: [], focus: 0.42, postFlag: flag };
}
function buildLighthouse(g) {
  const bands = [C.parchment, C.oxblood, C.parchment, C.oxblood];
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const r0 = 0.21 - i * 0.022, r1 = r0 - 0.022;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 0.19, 8), M(bands[i]));
    m.position.y = y + 0.095; m.castShadow = m.receiveShadow = true; g.add(m); y += 0.19;
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 8), M(C.forest)); deck.position.y = y + 0.015; deck.castShadow = true; g.add(deck);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.13, 8), new THREE.MeshLambertMaterial({ color: "#f3c27a", emissive: "#e8963c", emissiveIntensity: 0.55, flatShading: true }));
  lamp.position.y = y + 0.095; g.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 8), M(C.forest)); roof.position.y = y + 0.23; roof.castShadow = true; g.add(roof);
  box(0.08, 0.12, 0.012, M(C.forest), 0, 0.06, 0.205, g);
  return { height: y + 0.32, smoke: [], focus: 0.7 };
}

const PLACES = {
  projects: { x: 1.2, z: -0.5, ry: -0.35, build: buildWorkshop, view: -0.45 },
  writing: { x: -0.25, z: -0.05, ry: 0.12, build: buildTelegraph, view: -0.3 },
  guestbook: { x: 1.3, z: 1.0, ry: -0.55, build: buildInn, view: -0.25 },
  about: { x: -1.3, z: 0.95, ry: 0.5, build: buildCottage, view: 0.2 },
  contact: { x: 0.25, z: 2.0, ry: -0.15, build: buildPostbox, view: 0.4 },
  colophon: { x: -1.5, z: -1.3, ry: 0.4, build: buildLighthouse, view: -0.9 },
};

const hitGroup = new THREE.Group(); // invisible tap targets (not rendered)
function buildPlaces() {
  for (const key of ORDER) {
    const p = PLACES[key];
    const g = new THREE.Group();
    const info = p.build(g);
    g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const y = groundAt(p.x, p.z);
    g.position.set(p.x, y, p.z); g.rotation.y = p.ry;
    scene.add(g);
    Object.assign(p, info, { group: g, baseY: y, lift: 0 });
    const r = Math.max(info.focus * 0.6, 0.3);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(r * 2, info.height + 0.2, r * 2));
    hit.position.set(p.x, y + (info.height + 0.2) / 2, p.z);
    hit.userData.key = key;
    hitGroup.add(hit);
    p.anchor = new THREE.Vector3(p.x, y + info.height + 0.06, p.z);
    p.smokeWorld = info.smoke.map((v) => g.localToWorld(v.clone()));
  }
  hitGroup.updateMatrixWorld(true);

  // telegraph poles + wires from the office toward the back shore
  const poleMat = M(C.kraftDark);
  const tops = [];
  const office = PLACES.writing.group;
  tops.push(office.localToWorld(new THREE.Vector3(0.37, 0.68, 0)));
  for (const [x, z] of [[0.45, -0.85], [0.75, -1.65], [1.05, -2.35]]) {
    const y = groundAt(x, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.72, 5), poleMat);
    pole.position.set(x, y + 0.36, z); pole.castShadow = true; scene.add(pole);
    const bar = box(0.2, 0.018, 0.018, poleMat, x, y + 0.66, z, scene); bar.rotation.y = -0.4;
    tops.push(new THREE.Vector3(x, y + 0.66, z));
  }
  const pts = [];
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i], b = tops[i + 1];
    for (let s = 0; s < 8; s++) {
      const t0 = s / 8, t1 = (s + 1) / 8;
      const p0 = a.clone().lerp(b, t0); p0.y -= Math.sin(Math.PI * t0) * 0.06;
      const p1 = a.clone().lerp(b, t1); p1.y -= Math.sin(Math.PI * t1) * 0.06;
      pts.push(p0, p1);
    }
  }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: C.ink })));

  // a little dock where the path meets the water
  const th = Math.atan2(2.0 - LAND.cz, 0.25 - LAND.cx);
  const edge = BEACH.rAt(th);
  const dock = new THREE.Group();
  for (let i = 0; i < 7; i++) box(0.34, 0.018, 0.09, M(C.kraftDark), 0, 0.17, edge - 0.15 + i * 0.11, dock);
  for (const [x, z] of [[-0.15, edge + 0.3], [0.15, edge + 0.3], [-0.15, edge + 0.6], [0.15, edge + 0.6]]) box(0.035, 0.17, 0.035, M(C.kraft), x, 0.085, z, dock);
  dock.rotation.y = -(th - Math.PI / 2);
  scene.add(dock);
  // a folded paper boat by the dock
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.07, 4, 1), M(C.cream)); hull.scale.set(1, 1, 0.45); hull.rotation.y = Math.PI / 4; hull.position.y = 0.055; boat.add(hull);
  const sail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 3), M(C.cream)); sail.position.y = 0.17; boat.add(sail);
  boat.traverse((m) => { m.castShadow = m.receiveShadow = true; });
  boat.position.set(0.25 + Math.cos(th) * (edge + 0.75) - 0.35, 0.02, Math.sin(th) * (edge + 0.75)); boat.rotation.y = 0.7;
  scene.add(boat);
  WAVES.push({ mesh: boat, y: 0.02, ph: 1.3, rot: true });

  // trees
  const taken = ORDER.map((k) => [PLACES[k].x, PLACES[k].z, PLACES[k].focus * 0.62]);
  taken.push([0.25, 1.4, 0.3], [0.6, -1.0, 0.25], [0.9, -1.8, 0.2]);
  const cols = [C.olive, C.forestMid, "#7f8b58", C.sage, "#5f6b40"];
  let n = 0, guard = 0;
  while (n < 26 && guard++ < 2000) {
    const x = (rand() * 2 - 1) * 2.8, z = (rand() * 2 - 1) * 2.8;
    if (!BEACH.contains(x, z, 0.32)) continue;
    if (taken.some(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) < tr + 0.16)) continue;
    const s = 0.7 + rand() * 0.55;
    tree(x, z, s, cols[Math.floor(rand() * cols.length)]);
    taken.push([x, z, 0.17 * s]);
    n++;
  }
}

// paper waves on the sea sheet
const WAVES = [];
function buildWaves() {
  const geo = new THREE.TorusGeometry(0.22, 0.014, 3, 10, Math.PI * 0.7);
  const mat = M(C.cream);
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2 + rand() * 0.3;
    const r = BEACH.rAt(t) + 0.35 + rand() * 0.5;
    if (r > SEA.rAt(t) - 0.2) continue;
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2; m.rotation.z = t + Math.PI * 0.15;
    m.position.set(Math.cos(t) * r, 0.03, Math.sin(t) * r);
    m.castShadow = true;
    scene.add(m);
    WAVES.push({ mesh: m, y: 0.03, ph: rand() * 6 });
  }
}

// ---------- smoke + bird ----------
const PUFF_GEO = new THREE.IcosahedronGeometry(0.055, 0);
function buildSmoke() {
  for (const key of ORDER) {
    for (const top of PLACES[key].smokeWorld) {
      const puffs = [];
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(PUFF_GEO, M(C.cream)); m.castShadow = true;
        scene.add(m); puffs.push(m);
      }
      SMOKES.push({ top, puffs });
    }
  }
}
let bird;
function buildBird() {
  bird = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 4), M(C.ink));
  body.rotation.x = Math.PI / 2; bird.add(body);
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.06, 0, 0, -0.05, 0.24, 0, -0.03], 3));
  wingGeo.computeVertexNormals();
  const wmat = M(C.ink, { side: THREE.DoubleSide });
  bird.wL = new THREE.Mesh(wingGeo, wmat); bird.add(bird.wL);
  bird.wR = new THREE.Mesh(wingGeo, wmat); bird.wR.scale.x = -1; bird.add(bird.wR);
  bird.traverse((m) => { m.castShadow = true; });
  scene.add(bird);
}

// ---------- camera rig ----------
const rig = { az: 0, el: 0.86, dist: 12, tx: 0, ty: 0.3, tz: 0.15, sx: 0, sy: 0 };
let tween = null;
let userAz = 0;
let focusKey = null;
const par = { x: 0, y: 0, tx: 0, ty: 0 };
let ambientW = 1, ambientTarget = 1;

function tanH() { return Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); }
function isPhone() { return innerWidth <= 700; }

function overviewPose() {
  const asp = camera.aspect;
  const phone = isPhone();
  const d = Math.max((phone ? 3.15 : 3.9) / (tanH() * asp), (phone ? 3.4 : 4.7) / tanH());
  return { az: userAz, el: phone ? 1.02 : 0.86, dist: d, tx: 0, ty: 0.3, tz: isPhone() ? 0.3 : 0.15, sx: 0, sy: 0 };
}
function focusPose(key) {
  const p = PLACES[key];
  const asp = camera.aspect;
  const phone = isPhone();
  const R = p.focus;
  const usableAsp = phone ? asp : asp * 0.62; // card covers part of the screen on desktop
  const d = Math.max((R * (phone ? 1.55 : 1.15)) / (tanH() * usableAsp), (R * (phone ? 2.4 : 1.5)) / tanH());
  return {
    az: p.ry + p.view, el: 0.68, dist: d,
    tx: p.x, ty: p.baseY + p.height * 0.45, tz: p.z,
    sx: phone ? 0 : 0.17, sy: phone ? 0.2 : 0,
  };
}
function wrapTo(from, to) { // shortest angular path
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d;
}
function glideTo(pose, ms = 1900) {
  pose.az = wrapTo(rig.az, pose.az);
  if (reduced) { // short fade, instant cut
    const fade = document.getElementById("fade");
    fade.classList.add("on");
    setTimeout(() => { Object.assign(rig, pose); dirty = true; fade.classList.remove("on"); }, 190);
    return;
  }
  tween = { from: { ...rig }, to: pose, t0: performance.now(), ms };
}

function applyCamera(now) {
  if (tween) {
    const k = Math.min(1, (now - tween.t0) / tween.ms);
    const e = ease(k);
    for (const f in tween.to) rig[f] = lerp(tween.from[f], tween.to[f], e);
    if (k >= 1) tween = null;
    dirty = true;
  }
  ambientW += (ambientTarget - ambientW) * 0.03;
  par.x += (par.tx - par.x) * 0.05; par.y += (par.ty - par.y) * 0.05;
  const idle = reduced ? 0 : Math.sin(now * 0.00011) * 0.13 * ambientW;
  const az = rig.az + idle + par.x * 0.07 * ambientW;
  const el = rig.el + par.y * 0.035 * ambientW;
  const ce = Math.cos(el);
  camera.position.set(rig.tx + rig.dist * ce * Math.sin(az), rig.ty + rig.dist * Math.sin(el), rig.tz + rig.dist * ce * Math.cos(az));
  camera.lookAt(rig.tx, rig.ty, rig.tz);
  const w = innerWidth, h = innerHeight;
  if (Math.abs(rig.sx) > 1e-4 || Math.abs(rig.sy) > 1e-4) camera.setViewOffset(w, h, rig.sx * w, rig.sy * h, w, h);
  else camera.clearViewOffset();
  scene.fog.near = rig.dist + 4; scene.fog.far = rig.dist + 34;
}

// ---------- UI: tags, index, card ----------
const tagsEl = document.getElementById("tags");
const tagEls = {};
const indexEl = document.getElementById("index");
const card = document.getElementById("card");
const toast = document.getElementById("toast");
function buildUI() {
  for (const key of ORDER) {
    const s = SITES[key];
    const b = document.createElement("button");
    b.className = "tag";
    b.innerHTML = `<span class="lbl"><i>${s.tag}</i> <b>${s.section}</b></span><span class="stem"></span>`;
    b.setAttribute("aria-label", `${s.tag}: ${s.section}`);
    b.addEventListener("click", () => focus(key));
    b.addEventListener("pointerenter", () => setHover(key));
    b.addEventListener("pointerleave", () => setHover(null));
    tagsEl.appendChild(b); tagEls[key] = b;
    const t = document.createElement("button");
    t.textContent = s.section;
    t.addEventListener("click", () => focus(key));
    indexEl.appendChild(t);
  }
  document.getElementById("hint").textContent = finePointer ? "Click a building · drag to turn the table" : "Tap a building · drag to turn the table";
}
function renderCard(key) {
  const s = SITES[key];
  card.innerHTML = `
    <p class="kicker">${s.section}</p>
    <h2 tabindex="-1">${s.name}</h2>
    ${s.sub ? `<p class="sub">${s.sub}</p>` : ""}
    <div class="copy-slot">${s.slot}</div>
    <ul>${s.items.map(([a, b]) => `<li><a href="#" data-ph>${a}<small>${b}</small></a></li>`).join("")}</ul>
    ${s.note ? `<p class="note">${s.note}</p>` : ""}
    <div class="actions"><button class="press" id="back">← Back to the table</button><span class="esc">or press Esc</span></div>`;
  card.querySelector("#back").addEventListener("click", unfocus);
  card.querySelectorAll("[data-ph]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); showToast(`Placeholder: “${a.firstChild.textContent}” would open here`); }));
}
let toastT;
function showToast(msg) {
  toast.textContent = msg; toast.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("on"), 1800);
}
function focus(key) {
  if (focusKey === key) return;
  focusKey = key;
  renderCard(key);
  document.body.classList.add("focused");
  card.setAttribute("aria-hidden", "false");
  ambientTarget = 0.25;
  setHover(null);
  glideTo(focusPose(key));
  setTimeout(() => card.querySelector("h2")?.focus({ preventScroll: true }), reduced ? 50 : 900);
  if (PLACES.contact.postFlag) postFlagUp = key === "contact";
}
function unfocus() {
  if (!focusKey) return;
  const was = focusKey;
  focusKey = null;
  document.body.classList.remove("focused");
  card.setAttribute("aria-hidden", "true");
  ambientTarget = 1;
  postFlagUp = false;
  glideTo(overviewPose(), 1700);
  tagEls[was]?.focus({ preventScroll: true });
}
addEventListener("keydown", (e) => { if (e.key === "Escape") unfocus(); });

// ---------- picking + drag ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pick(cx, cy) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(hitGroup.children, false)[0];
  return hit ? hit.object.userData.key : null;
}
let hoverKey = null;
let postFlagUp = false;
function setHover(key) {
  if (hoverKey === key) return;
  if (hoverKey) tagEls[hoverKey]?.classList.remove("hot");
  hoverKey = key;
  if (key && !focusKey) tagEls[key]?.classList.add("hot");
  canvas.classList.toggle("hovering", !!key && !focusKey);
  dirty = true;
}
let down = null;
canvas.addEventListener("pointerdown", (e) => {
  down = { x: e.clientX, y: e.clientY, az: userAz, moved: false, id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") {
    par.tx = (e.clientX / innerWidth) * 2 - 1; par.ty = (e.clientY / innerHeight) * 2 - 1;
    if (!down && !focusKey) setHover(pick(e.clientX, e.clientY));
  }
  if (down && down.id === e.pointerId) {
    const dx = e.clientX - down.x;
    if (!down.moved && Math.hypot(dx, e.clientY - down.y) > 7 && !focusKey) { down.moved = true; canvas.classList.add("dragging"); setHover(null); }
    if (down.moved) {
      userAz = down.az - dx * 0.006;
      if (!tween) rig.az = userAz;
      dirty = true;
    }
  }
});
function endPointer(e) {
  if (!down || down.id !== e.pointerId) return;
  const wasDrag = down.moved;
  down = null; canvas.classList.remove("dragging");
  if (wasDrag || e.type === "pointercancel") return;
  const key = pick(e.clientX, e.clientY);
  if (key) focus(key);
  else if (focusKey) unfocus();
}
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);
canvas.addEventListener("pointerleave", () => { if (!down) { par.tx = par.ty = 0; setHover(null); } });

// ---------- resize ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const pose = focusKey ? focusPose(focusKey) : overviewPose();
  pose.az = wrapTo(rig.az, pose.az);
  if (!tween) Object.assign(rig, pose); else tween.to = pose;
  dirty = true;
}
addEventListener("resize", resize);

// ---------- animation ----------
let dirty = true;
const tmp = new THREE.Vector3();
const wind = new THREE.Vector3(0.35, 0, -0.12);
function animateAmbient(t) {
  // smoke: paper puffs that rise, swell and shrink away
  for (const s of SMOKES) {
    s.puffs.forEach((m, i) => {
      const k = ((t * 0.22 + i / s.puffs.length) % 1);
      m.position.copy(s.top).addScaledVector(wind, k * 1.1);
      m.position.y += k * 0.95 + Math.sin(t * 1.3 + i) * 0.02;
      const sc = (0.5 + k * 1.6) * Math.min(1, k * 6) * (1 - Math.pow(k, 3));
      m.scale.setScalar(Math.max(sc, 0.001));
      m.rotation.set(t * 0.3 + i, t * 0.2 + i * 2, 0);
    });
  }
  // flags
  for (const f of FLAGS) {
    const pos = f.mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = f.base[i * 3];
      pos.array[i * 3 + 2] = Math.sin(x * 22 - t * 4.2) * 0.035 * (x / 0.32) + Math.sin(t * 1.7) * 0.015 * (x / 0.32);
    }
    pos.needsUpdate = true;
  }
  // bird circling the island, gliding between flaps
  const a = t * 0.21;
  const R = 2.7 + Math.sin(t * 0.13) * 0.4;
  bird.position.set(Math.cos(a) * R, 2.0 + Math.sin(t * 0.5) * 0.18, Math.sin(a) * R);
  tmp.set(-Math.sin(a), 0, Math.cos(a));
  bird.rotation.set(0, Math.atan2(tmp.x, tmp.z), 0);
  bird.rotateZ(-0.28);
  const flapping = Math.sin(t * 0.7) > -0.2;
  const flap = flapping ? Math.sin(t * 9) * 0.6 : 0.12;
  bird.wL.rotation.z = flap; bird.wR.rotation.z = -flap;
  // waves bob
  for (const w of WAVES) {
    w.mesh.position.y = w.y + Math.max(0, Math.sin(t * 0.8 + w.ph)) * 0.012;
    if (w.rot) w.mesh.rotation.z = Math.sin(t * 0.9 + w.ph) * 0.05;
  }
}
function staticAmbient() {
  // reduced motion: freeze everything at a pleasant pose
  animateAmbient(2.4);
}

let lastNow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  // hover lift: buildings rise a little, like card being picked up
  for (const key of ORDER) {
    const p = PLACES[key];
    const target = (hoverKey === key && !focusKey) || focusKey === key ? 0.07 : 0;
    const nl = reduced ? target : p.lift + (target - p.lift) * 0.12;
    if (Math.abs(nl - p.lift) > 1e-4) { p.lift = nl; p.group.position.y = p.baseY + nl; dirty = true; }
  }
  if (PLACES.contact.postFlag) {
    const f = PLACES.contact.postFlag;
    const tr = postFlagUp ? -1.2 : 0;
    f.rotation.x += (tr - f.rotation.x) * (reduced ? 1 : 0.06);
  }
  if (!reduced) { animateAmbient(t); dirty = true; }
  applyCamera(now);
  if (!dirty) return;
  dirty = false;
  renderer.render(scene, camera);
  placeTags();
  lastNow = now;
}
function placeTags() {
  const w = innerWidth, h = innerHeight;
  for (const key of ORDER) {
    const p = PLACES[key];
    tmp.copy(p.anchor); tmp.y += p.lift;
    tmp.project(camera);
    const el = tagEls[key];
    const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
}

// ---------- boot ----------
await buildTable();
buildIsland();
buildWaves();
buildPlaces();
buildSmoke();
buildBird();
buildUI();
if (reduced) staticAmbient();
resize();
Object.assign(rig, overviewPose());
requestAnimationFrame(frame);
