// r1-12 Papercraft overworld: an SVG world built from cut card, a traveler token on a stick,
// shortest-route walking between towns, drifting paper clouds and a turning windmill.

const W = 1600, H = 1200;
const NS = "http://www.w3.org/2000/svg";
const $ = (s) => document.querySelector(s);
const RM = matchMedia("(prefers-reduced-motion: reduce)");
let reduced = RM.matches;

// ---------- palette ----------
const C = {
  sea: "#9fb2ac", seaLine: "#b9c8c0", shallows: "#b4c4bb",
  cliff: "#8d7550", beach: "#dcc199", grass: "#b5bd92", grass2: "#a7b083",
  high: "#9ea77c", highEdge: "#76805a",
  road: "#ece0c4", roadEdge: "#b39466", roadDash: "#cdb68c",
  river: "#a3b7b1", riverEdge: "#7f948d",
  wall: "#efe6d2", side: "#d3c4a2",
  oxblood: "#7a2e28", oxDark: "#5c221d", kraft: "#c9a878", kraftDark: "#a68456", kraftLight: "#dcc199",
  olive: "#6f7446", oliveDark: "#555a34", forest: "#2f3b26", tree1: "#55683c", tree2: "#3f4f2d", tree3: "#6f7446",
  purple: "#8f7fb0", purpleDark: "#6c5a8e", ink: "#2a2a22", parchment: "#efe6d2", lamp: "#e8963c",
};

// ---------- towns (site sections) ----------
const NODES = {
  home: { x: 800, y: 880, name: "About", kind: "Home cottage", tag: [0, -78],
    items: ["Pepper the dachshund", "Two cats", "/now", "/uses"], slot: "One line: who you are", enter: "Step inside" },
  market: { x: 870, y: 580, name: "Projects", kind: "Market town", tag: [0, -118],
    items: ["Memex", "Hard 17", "Mosswick", "Monoco", "Lumiere", "Flight award tracker", "Personal AI agent", "Time Travel", "Unciv controller support"],
    slot: "One line: what you make", enter: "Walk the market" },
  press: { x: 380, y: 480, name: "Writing", kind: "Printing-press village", sub: "What Hath God Wrought", tag: [0, -92], list: true,
    items: [["Weekly round up #03: AI and tech", "Jun 24, 2026"], ["Weekly round up #02: Games and emulation", "Jun 11, 2026"],
      ["Weekly round up #01: Personal updates from Oregon", "May 27, 2026"], ["books I read in 2023", "Jan 17, 2024"], ["advice to my past self", "Jul 13, 2023"]],
    slot: "One line: what the blog is about", enter: "Read the press" },
  inn: { x: 1140, y: 700, name: "Guestbook", kind: "The inn", tag: [0, -84],
    items: ["Sign the register", "Read past signatures"], slot: "A short welcome for travelers", enter: "Come in" },
  post: { x: 480, y: 930, name: "Contact", kind: "Post office", tag: [14, -84],
    items: ["Email", "Elsewhere online"], slot: "How you like to be reached", enter: "Post a letter" },
  village: { x: 1300, y: 250, name: "Friends", kind: "Neighboring village", tag: [0, -80],
    items: ["Neighbors' sites", "Webring"], slot: "One line: who lives next door", enter: "Visit the neighbors" },
  lighthouse: { x: 215, y: 215, name: "Colophon", kind: "Lighthouse", tag: [70, -40],
    items: ["How this site was built, with Claude", "Version archive", "2023: the Courier New site", "Sketch round 1"],
    slot: "One line: why build it by hand", enter: "Climb the stairs" },
};

// Roads: waypoints from node to node (Catmull-Rom smoothed).
const EDGES = [
  ["home", "market", [[820, 780], [860, 690]]],
  ["home", "post", [[700, 922], [590, 948]]],
  ["home", "inn", [[930, 852], [1040, 785]]],
  ["market", "press", [[760, 545], [640, 520], [520, 498]]],
  ["market", "inn", [[985, 618], [1065, 678]]],
  ["market", "village", [[935, 470], [1035, 385], [1150, 318]]],
  ["press", "lighthouse", [[335, 395], [270, 310]]],
  ["inn", "village", [[1290, 625], [1372, 470], [1362, 342]]],
];
const BRIDGE = { x: 640, y: 520 };
const RIVER = [[835, 105], [770, 225], [700, 350], [650, 445], [640, 520], [618, 615], [565, 715], [485, 778], [405, 815], [330, 838]];
const ISLAND = [[200, 115], [450, 78], [720, 52], [1000, 66], [1280, 96], [1452, 176], [1515, 350], [1495, 545], [1435, 725],
  [1362, 885], [1222, 1012], [1000, 1084], [760, 1108], [570, 1086], [448, 1040], [385, 985], [402, 922], [380, 872],
  [312, 858], [240, 846], [168, 806], [118, 640], [102, 450], [118, 278]];
const HIGHLANDS = [[800, 150], [900, 110], [1060, 120], [1200, 150], [1290, 200], [1250, 330], [1300, 450], [1270, 540], [1160, 540], [1080, 460], [990, 420], [900, 400], [820, 300]];
const HEADLAND = [[140, 160], [220, 140], [300, 175], [300, 250], [230, 275], [150, 250]];

// ---------- helpers ----------
const f = (n) => Math.round(n * 10) / 10;
function crPath(pts, closed = false) {
  const n = pts.length;
  const get = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2), t = 1 / 6;
    d += ` C${f(p1[0] + (p2[0] - p0[0]) * t)},${f(p1[1] + (p2[1] - p0[1]) * t)} ${f(p2[0] - (p3[0] - p1[0]) * t)},${f(p2[1] - (p3[1] - p1[1]) * t)} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry(1212);
function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function polyDist(x, y, pts) { let m = Infinity; for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, segDist(x, y, ...pts[i], ...pts[i + 1])); return m; }
const edgePts = EDGES.map(([a, b, w]) => [[NODES[a].x, NODES[a].y], ...w, [NODES[b].x, NODES[b].y]]);
const nearRoad = (x, y, m) => edgePts.some((p) => polyDist(x, y, p) < m);
const nearTown = (x, y, m) => Object.values(NODES).some((n) => Math.hypot(n.x - x, n.y - y) < m);
function insetPoly(pts, d) {
  return pts.map((p, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const l = Math.hypot(nx, ny); nx /= l; ny /= l;
    if (!inPoly(p[0] + nx * 4, p[1] + ny * 4, pts)) { nx = -nx; ny = -ny; }
    return [p[0] + nx * d, p[1] + ny * d];
  });
}
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k)))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); };

// ---------- papercraft pieces (3/4 view: front faces plus a receding right side) ----------
function house(x, y, o = {}) {
  const { w = 30, h = 20, g = 12, d = 14, wall = C.wall, side = C.side, roof = C.oxblood, door = true, chimney = false, windows = 1 } = o;
  const dx = d, dy = -d * 0.55;
  const roofL = shade(roof, 1.18), roofR = shade(roof, 0.82);
  let s = `<g>`;
  if (chimney) s += `<rect x="${x + w * 0.62 + dx * 0.5}" y="${y - h - g - 4 + dy * 0.5}" width="6" height="13" fill="${C.kraftDark}"/>`;
  s += `<path d="M${x},${y - h} L${x + w / 2},${y - h - g} L${x + w / 2 + dx},${y - h - g + dy} L${x + dx},${y - h + dy}Z" fill="${roofL}"/>`;
  s += `<path d="M${x},${y} L${x + w},${y} L${x + w},${y - h} L${x + w / 2},${y - h - g} L${x},${y - h}Z" fill="${wall}"/>`;
  s += `<path d="M${x + w},${y} L${x + w + dx},${y + dy} L${x + w + dx},${y - h + dy} L${x + w},${y - h}Z" fill="${side}"/>`;
  s += `<path d="M${x + w / 2},${y - h - g} L${x + w},${y - h} L${x + w + dx},${y - h + dy} L${x + w / 2 + dx},${y - h - g + dy}Z" fill="${roofR}"/>`;
  if (chimney) s += `<rect x="${x + w * 0.62 + dx * 0.5}" y="${y - h - g - 4 + dy * 0.5}" width="6" height="5" fill="${C.kraftDark}"/>`;
  if (door) s += `<rect x="${x + w / 2 - 4}" y="${y - 11}" width="8" height="11" rx="3.5" fill="${C.oliveDark}"/>`;
  if (windows >= 1) s += `<rect x="${x + 4}" y="${y - h + 5}" width="6" height="6" fill="${C.kraftDark}"/>`;
  if (windows >= 2) s += `<rect x="${x + w - 10}" y="${y - h + 5}" width="6" height="6" fill="${C.kraftDark}"/>`;
  s += `<path d="M${x + w + dx * 0.3},${y - h * 0.55 + dy * 0.3} l${dx * 0.4},${dy * 0.4} v6 l${-dx * 0.4},${-dy * 0.4}z" fill="${shade(side, 0.8)}"/>`;
  return s + `</g>`;
}
function conifer(x, y, k = 1, c = C.tree2) {
  const w = 22 * k, h = 40 * k;
  return `<g><rect x="${x - 2 * k}" y="${y - 7 * k}" width="${4 * k}" height="${7 * k}" fill="${C.kraftDark}"/>
    <path d="M${x - w / 2},${y - 6 * k} L${x},${y - h * 0.62} L${x + w / 2},${y - 6 * k}Z" fill="${c}"/>
    <path d="M${x - w * 0.4},${y - h * 0.36} L${x},${y - h} L${x + w * 0.4},${y - h * 0.36}Z" fill="${shade(c, 1.15)}"/>
    <path d="M${x},${y - h} L${x + w * 0.4},${y - h * 0.36} L${x},${y - h * 0.36}Z M${x},${y - h * 0.62} L${x + w / 2},${y - 6 * k} L${x},${y - 6 * k}Z" fill="${shade(c, 0.82)}"/></g>`;
}
function roundTree(x, y, k = 1, c = C.tree1) {
  const r = 11 * k;
  return `<g><rect x="${x - 1.8 * k}" y="${y - 12 * k}" width="${3.6 * k}" height="${12 * k}" fill="${C.kraftDark}"/>
    <circle cx="${x}" cy="${y - 12 * k - r * 0.8}" r="${r}" fill="${c}"/>
    <path d="M${x},${y - 12 * k - r * 1.8} A${r},${r} 0 0 1 ${x},${y - 12 * k + r * 0.2}Z" fill="${shade(c, 0.84)}"/></g>`;
}
function mountain(x, y, w, h, px = 0) {
  const pk = [x + px, y - h], mid = x + px * 0.4 + w * 0.08;
  const sL = [x + px - w * 0.17, y - h * 0.72], sR = [x + px + w * 0.15, y - h * 0.7], sM = [x + px + w * 0.02, y - h * 0.78];
  return `<g><path d="M${x - w / 2},${y} L${pk} L${mid},${y}Z" fill="#ddd0b2"/>
    <path d="M${mid},${y} L${pk} L${x + w / 2},${y}Z" fill="#b29f78"/>
    <path d="M${pk} L${sL} L${x + px - w * 0.07},${y - h * 0.76} L${sM} L${x + px + w * 0.07},${y - h * 0.74} L${sR}Z" fill="#f4ede0"/>
    <path d="M${pk} L${x + px + w * 0.07},${y - h * 0.74} L${sR}Z" fill="#d9d0bf"/></g>`;
}
const groundText = []; // text lives in the labels layer: the ground becomes a static image
function stall(x, y, label, color) {
  const w = 30;
  let stripes = "";
  for (let i = 0; i < 5; i++) if (i % 2 === 0) stripes += `<path d="M${x - w / 2 + i * w / 5},${y - 22} l${w / 5},0 l${1},8 l${-w / 5 - 2},0z" fill="${C.parchment}"/>`;
  const fs = 8.5, tw = label.length * fs * 0.56 + 8;
  groundText.push(`<rect x="${x - tw / 2 + 1.5}" y="${y - 35}" width="${tw}" height="12" rx="1.5" fill="#28200f" opacity=".2"/><rect x="${x - tw / 2}" y="${y - 37}" width="${tw}" height="12" rx="1.5" fill="${C.parchment}" stroke="${C.kraftDark}" stroke-width=".7"/>
    <text x="${x}" y="${y - 28.3}" font-size="${fs}" font-weight="600" text-anchor="middle" fill="${C.forest}">${label}</text>`);
  return `<g><rect x="${x - w / 2 + 2}" y="${y - 22}" width="2" height="22" fill="${C.kraftDark}"/><rect x="${x + w / 2 - 4}" y="${y - 22}" width="2" height="22" fill="${C.kraftDark}"/>
    <rect x="${x - w / 2}" y="${y - 10}" width="${w}" height="10" fill="${C.kraft}"/><rect x="${x - w / 2}" y="${y - 10}" width="${w}" height="2.5" fill="${C.kraftLight}"/>
    <path d="M${x - w / 2 - 3},${y - 14} L${x + w / 2 + 3},${y - 14} L${x + w / 2},${y - 23} L${x - w / 2},${y - 23}Z" fill="${color}"/>${stripes}
    <rect x="${x - 0.6}" y="${y - 30}" width="1.2" height="8" fill="${C.kraftDark}"/></g>`;
}
function lighthouse(x, y) {
  const hgt = 92, b = 15, t = 9;
  let bands = "";
  for (let i = 1; i <= 3; i++) {
    const y0 = y - (hgt * i) / 4.2, y1 = y0 - 11, w0 = b - ((b - t) * (y - y0)) / hgt, w1 = b - ((b - t) * (y - y1)) / hgt;
    bands += `<path d="M${x - w0},${y0} L${x + w0},${y0} L${x + w1},${y1} L${x - w1},${y1}Z" fill="${C.oxblood}"/>`;
  }
  return `<g><path d="M${x - b},${y} L${x + b},${y} L${x + t},${y - hgt} L${x - t},${y - hgt}Z" fill="${C.wall}"/>${bands}
    <path d="M${x + 2},${y} L${x + b},${y} L${x + t},${y - hgt} L${x + 1},${y - hgt}Z" fill="#000" opacity=".1"/>
    <rect x="${x - t - 4}" y="${y - hgt - 3}" width="${2 * t + 8}" height="4" fill="${C.forest}"/>
    <rect x="${x - 7}" y="${y - hgt - 17}" width="14" height="14" fill="${C.lamp}"/><rect x="${x - 2}" y="${y - hgt - 17}" width="3" height="14" fill="${C.forest}" opacity=".6"/>
    <path d="M${x - 10},${y - hgt - 17} L${x},${y - hgt - 30} L${x + 10},${y - hgt - 17}Z" fill="${C.oxblood}"/><path d="M${x},${y - hgt - 30} L${x + 10},${y - hgt - 17} L${x},${y - hgt - 17}Z" fill="${C.oxDark}"/></g>`;
}
function windmillBody(x, y) {
  return `<g><path d="M${x - 15},${y} L${x + 15},${y} L${x + 9},${y - 56} L${x - 9},${y - 56}Z" fill="${C.kraftLight}"/>
    <path d="M${x + 3},${y} L${x + 15},${y} L${x + 9},${y - 56} L${x + 2},${y - 56}Z" fill="${C.kraft}"/>
    <path d="M${x - 12},${y - 56} L${x},${y - 70} L${x + 12},${y - 56}Z" fill="${C.olive}"/>
    <rect x="${x - 4}" y="${y - 12}" width="8" height="12" rx="3.5" fill="${C.oliveDark}"/></g>`;
}
function dog(x, y) { // Pepper, a paper dachshund
  return `<g><rect x="${x - 9}" y="${y - 7}" width="18" height="5.5" rx="2.7" fill="#7b4a2a"/>
    <rect x="${x - 7}" y="${y - 2.5}" width="2" height="2.5" fill="#5c3720"/><rect x="${x + 5}" y="${y - 2.5}" width="2" height="2.5" fill="#5c3720"/>
    <path d="M${x + 7},${y - 6} l4,-4 l5,2 l-1,2.5 l-5,1z" fill="#7b4a2a"/><path d="M${x + 10},${y - 9.5} l-1.5,5 l2,0z" fill="#4e2e1a"/>
    <path d="M${x - 9},${y - 6} l-4,-3" stroke="#7b4a2a" stroke-width="1.6" stroke-linecap="round"/></g>`;
}
function cat(x, y, c) {
  return `<g><path d="M${x - 4},${y} Q${x - 5},${y - 9} ${x},${y - 9} Q${x + 5},${y - 9} ${x + 4},${y}Z" fill="${c}"/>
    <circle cx="${x}" cy="${y - 11}" r="3.4" fill="${c}"/><path d="M${x - 3},${y - 13} l0.6,-3.5 l1.8,2.2z M${x + 3},${y - 13} l-0.6,-3.5 l-1.8,2.2z" fill="${c}"/>
    <path d="M${x + 4},${y - 1} q5,0 4,-6" stroke="${c}" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`;
}
function fence(x, y, n) {
  let s = `<rect x="${x}" y="${y - 7}" width="${n * 7}" height="1.6" fill="${C.kraftDark}"/><rect x="${x}" y="${y - 3.5}" width="${n * 7}" height="1.6" fill="${C.kraftDark}"/>`;
  for (let i = 0; i <= n; i++) s += `<rect x="${x + i * 7 - 1}" y="${y - 10}" width="2.2" height="10" fill="${C.kraft}"/>`;
  return s;
}

// ---------- build the static world ----------
const ground = $("#ground"), live = $("#live"), labels = $("#labels");
for (const s of [ground, live, labels]) { s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.setAttribute("width", W); s.setAttribute("height", H); }

const objs = []; // {y, svg} depth sorted
const add = (y, svg) => objs.push({ y, svg });

// Towns
// About: home cottage with garden, Pepper and two cats
add(862, house(760, 862, { w: 34, h: 22, roof: C.olive, chimney: true, windows: 2 }));
add(868, fence(812, 868, 5));
add(892, dog(842, 892));
add(866, cat(752, 870, "#3b3a36"));
add(872, cat(744, 878, C.kraftDark));
add(850, roundTree(735, 850, 1.1, C.tree1));
// Windmill and fields
add(965, windmillBody(1010, 965));
// Projects: market square ringed by stalls
const stallColors = [C.oxblood, C.olive, C.purple, C.kraftDark, C.oxblood, C.olive, C.purpleDark, C.kraftDark, C.oxblood];
const stallAngles = [-146, -118, -88, -28, 2, 42, 78, 128, 160];
NODES.market.items.forEach((p, i) => {
  const a = (stallAngles[i] * Math.PI) / 180;
  const sx = 870 + Math.cos(a) * 122, sy = 590 + Math.sin(a) * 70;
  add(sy, stall(sx, sy, p, stallColors[i]));
});
add(452, house(812, 452, { w: 28, h: 20, roof: C.kraftDark }));
// Writing: printing press village
add(462, house(388, 462, { w: 56, h: 30, g: 14, roof: C.oxblood, chimney: true, windows: 2, d: 18 }));
add(448, house(326, 450, { w: 28, h: 20, roof: C.kraftDark }));
add(520, house(330, 532, { w: 26, h: 18, roof: C.olive }));
add(505, (() => { // drying line with fresh sheets
  let s = `<rect x="430" y="485" width="2" height="22" fill="${C.kraftDark}"/><rect x="480" y="485" width="2" height="22" fill="${C.kraftDark}"/><path d="M431,487 Q456,494 481,487" stroke="${C.ink}" stroke-width=".8" fill="none"/>`;
  for (let i = 0; i < 4; i++) s += `<rect x="${436 + i * 11}" y="${489 + (i === 1 || i === 2 ? 1.5 : 0.5)}" width="8" height="11" fill="#fbf7ec" stroke="#d8ccb0" stroke-width=".5"/><path d="M${437 + i * 11},${492 + (i === 1 || i === 2 ? 1.5 : 0.5)} h6 M${437 + i * 11},${494.5 + (i === 1 || i === 2 ? 1.5 : 0.5)} h5" stroke="#9a9078" stroke-width=".6"/>`;
  return s;
})());
// Guestbook: the inn with a hanging sign and a well
add(690, house(1100, 690, { w: 58, h: 28, g: 14, roof: C.kraftDark, chimney: true, windows: 2, d: 18 }));
add(694, `<g><rect x="1086" y="652" width="2" height="30" fill="${C.forest}"/><rect x="1086" y="652" width="16" height="2" fill="${C.forest}"/><rect x="1090" y="656" width="16" height="11" fill="${C.oxblood}"/></g>`);
groundText.push(`<text x="1098" y="664.5" font-size="7" font-weight="700" fill="${C.parchment}" text-anchor="middle">INN</text>`);
add(724, `<g><ellipse cx="1190" cy="716" rx="10" ry="4" fill="${C.kraftDark}"/><rect x="1180" y="706" width="20" height="10" fill="${C.kraft}"/><ellipse cx="1190" cy="706" rx="10" ry="4" fill="#5d6f6a"/><rect x="1181" y="690" width="2" height="16" fill="${C.kraftDark}"/><rect x="1197" y="690" width="2" height="16" fill="${C.kraftDark}"/><path d="M1178,692 L1190,684 L1202,692Z" fill="${C.oxblood}"/></g>`);
// Contact: post office on the harbor
add(915, house(490, 915, { w: 44, h: 24, roof: C.oxblood, windows: 2 }));
add(918, `<g><rect x="470" y="901" width="7" height="14" rx="3" fill="${C.oxblood}"/><rect x="471" y="905" width="5" height="1.5" fill="${C.oxDark}"/></g>`);
add(908, `<g><rect x="497" y="868" width="30" height="9" rx="1" fill="${C.parchment}" stroke="${C.oxblood}" stroke-width=".8"/></g>`);
groundText.push(`<text x="512" y="875" font-size="6.5" font-weight="700" text-anchor="middle" fill="${C.oxblood}">POST</text>`);
add(925, `<g><rect x="436" y="912" width="10" height="9" fill="${C.kraft}"/><rect x="436" y="912" width="10" height="2" fill="${C.kraftLight}"/><rect x="446" y="916" width="8" height="7" fill="${C.kraftDark}"/></g>`);
// Friends: neighboring village with purple roofs
add(240, house(1262, 240, { w: 28, h: 20, roof: C.purple }));
add(258, house(1318, 262, { w: 30, h: 20, roof: C.purpleDark, chimney: true }));
add(286, house(1240, 290, { w: 24, h: 18, roof: C.purple }));
add(232, `<g><rect x="1350" y="190" width="2" height="44" fill="${C.forest}"/></g>`);
// Colophon: lighthouse and keeper's library
add(210, lighthouse(205, 205));
add(230, house(232, 232, { w: 26, h: 18, roof: C.forest, windows: 1 }));

// Mountains and the pass
[[880, 262, 120, 130, -8], [995, 198, 120, 120, 6], [1120, 205, 150, 165, -10], [940, 388, 150, 160, 10], [1040, 300, 140, 150, -6],
 [1205, 490, 140, 150, 8], [1268, 408, 105, 110, -4], [1150, 530, 90, 80, 0]].forEach(([x, y, w, h, p]) => add(y, mountain(x, y, w, h, p)));

// Trees: forest by the press road, plus scattered groves
const riverPts = RIVER;
function treeOK(x, y) {
  return inPoly(x, y, ISLAND) && !nearRoad(x, y, 26) && !nearTown(x, y, 64) && polyDist(x, y, riverPts) > 22 &&
    !inPoly(x, y + 6, HIGHLANDS) && !(x > 880 && x < 1180 && y > 860 && y < 1040) && Math.hypot(x - 215, y - 215) > 70;
}
let tries = 0, placed = 0;
while (placed < 95 && tries < 4000) {
  tries++;
  const x = 130 + rnd() * 470, y = 170 + rnd() * 300;
  const inForest = ((x - 360) / 230) ** 2 + ((y - 330) / 140) ** 2 < 1 || ((x - 560) / 120) ** 2 + ((y - 250) / 90) ** 2 < 1;
  if (!inForest || !treeOK(x, y)) continue;
  placed++;
  add(y, rnd() < 0.72 ? conifer(x, y, 0.8 + rnd() * 0.45, [C.tree2, C.tree1, C.forest][Math.floor(rnd() * 3)]) : roundTree(x, y, 0.8 + rnd() * 0.3, C.tree1));
}
placed = 0; tries = 0;
while (placed < 45 && tries < 4000) {
  tries++;
  const x = 150 + rnd() * 1320, y = 150 + rnd() * 920;
  if (!treeOK(x, y)) continue;
  placed++;
  add(y, rnd() < 0.5 ? roundTree(x, y, 0.75 + rnd() * 0.35, [C.tree1, C.tree3, "#7d8a55"][Math.floor(rnd() * 3)]) : conifer(x, y, 0.7 + rnd() * 0.3, C.tree1));
}

// Bridge over the river
add(530, (() => {
  const { x, y } = BRIDGE;
  return `<g transform="translate(${x} ${y}) rotate(10)">
    <path d="M-40,-9 L40,-9 L40,6 L-40,6Z" fill="${C.kraftLight}"/>
    <path d="M-40,6 L40,6 L40,16 L-40,16Z M-22,16 Q0,-1 22,16Z" fill="${C.kraftDark}" fill-rule="evenodd"/>
    <path d="M-40,-9 L40,-9" stroke="${C.kraftDark}" stroke-width="2"/>
    <path d="M-38,-9 v-8 M-19,-9 v-8 M0,-9 v-8 M19,-9 v-8 M38,-9 v-8 M-38,-15 H38" stroke="${C.oliveDark}" stroke-width="1.6"/>
    <path d="M-38,4 v-6 M-19,4 v-6 M0,4 v-6 M19,4 v-6 M38,4 v-6 M-38,-1 H38" stroke="${C.oliveDark}" stroke-width="1.6"/></g>`;
})());

objs.sort((a, b) => a.y - b.y);

// Fields (flat paper patches)
let fields = "";
const fieldCols = ["#d8c48e", "#c3b47c", "#b9b783", "#d2be8a", "#a9ae78"];
for (let i = 0; i < 6; i++) {
  const fx = 880 + (i % 3) * 92, fy = 900 + Math.floor(i / 3) * 62;
  if (Math.hypot(fx + 40 - 1010, fy + 25 - 965) < 40) continue;
  const col = fieldCols[i % fieldCols.length];
  let furrows = "";
  for (let k = 8; k < 52; k += 7) furrows += `<path d="M${fx + 4},${fy + k} l76,-6" stroke="${shade(col, 0.88)}" stroke-width="1.4"/>`;
  fields += `<g transform="rotate(-4 ${fx} ${fy})"><rect x="${fx}" y="${fy}" width="84" height="54" rx="2" fill="${col}"/>${furrows}</g>`;
}

// Waves on the sea
let waves = "";
for (let i = 0; i < 70; i++) {
  const x = rnd() * W, y = rnd() * H;
  if (inPoly(x, y, ISLAND) || polyDist(x, y, [...ISLAND, ISLAND[0]]) < 50) continue;
  waves += `<path d="M${f(x)},${f(y)} q6,-5 12,0 q6,-5 12,0" stroke="${C.seaLine}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
}

const islandD = crPath(ISLAND, true);
const roadsD = edgePts.map((p) => crPath(p));
ground.innerHTML = `
<defs>
  <filter id="shLand" x="-5%" y="-5%" width="112%" height="118%"><feDropShadow dx="6" dy="14" stdDeviation="10" flood-color="#28200f" flood-opacity=".35"/></filter>
  <filter id="shStep" x="-5%" y="-5%" width="115%" height="120%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="#28200f" flood-opacity=".3"/></filter>
  <filter id="shFlat" x="-5%" y="-5%" width="115%" height="120%"><feDropShadow dx="2" dy="3" stdDeviation="1.4" flood-color="#28200f" flood-opacity=".25"/></filter>
  <filter id="shObj" x="-5%" y="-5%" width="115%" height="120%"><feDropShadow dx="5" dy="4" stdDeviation="2.4" flood-color="#28200f" flood-opacity=".38"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="${C.sea}"/>
${waves}
<path d="${islandD}" fill="none" stroke="${C.shallows}" stroke-width="56" stroke-linejoin="round"/>
<g filter="url(#shLand)">
  <path d="${islandD}" fill="${C.cliff}" transform="translate(0 16)"/>
  <path d="${islandD}" fill="${C.beach}"/>
</g>
<path d="${crPath(insetPoly(ISLAND, 20), true)}" fill="${C.grass}" filter="url(#shStep)"/>
<g filter="url(#shStep)">
  <path d="${crPath(HIGHLANDS, true)}" fill="${C.highEdge}" transform="translate(0 10)"/>
  <path d="${crPath(HIGHLANDS, true)}" fill="${C.high}"/>
  <path d="${crPath(HEADLAND, true)}" fill="${C.highEdge}" transform="translate(0 10)"/>
  <path d="${crPath(HEADLAND, true)}" fill="${C.high}"/>
</g>
<g filter="url(#shFlat)">
  ${fields}
  <ellipse cx="870" cy="588" rx="128" ry="72" fill="${C.kraftLight}"/>
  <ellipse cx="870" cy="588" rx="116" ry="62" fill="none" stroke="${C.kraft}" stroke-width="1.5" stroke-dasharray="3 5"/>
  <ellipse cx="380" cy="490" rx="78" ry="38" fill="${C.kraftLight}"/>
  <path d="M405,912 L328,896 L326,908 L403,924Z" fill="${C.kraftDark}"/>
</g>
<path d="${crPath(RIVER)}" fill="none" stroke="${C.riverEdge}" stroke-width="30" stroke-linecap="round" transform="translate(0 3)"/>
<path d="${crPath(RIVER)}" fill="none" stroke="${C.river}" stroke-width="26" stroke-linecap="round"/>
<path d="${crPath(RIVER)}" fill="none" stroke="${C.seaLine}" stroke-width="2" stroke-dasharray="10 26" stroke-linecap="round"/>
${roadsD.map((d) => `<path d="${d}" fill="none" stroke="${C.roadEdge}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 2.5)"/>`).join("")}
${roadsD.map((d) => `<path d="${d}" fill="none" stroke="${C.road}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}
${roadsD.map((d) => `<path d="${d}" fill="none" stroke="${C.roadDash}" stroke-width="1.6" stroke-dasharray="2 8" stroke-linecap="round"/>`).join("")}
<g filter="url(#shObj)">${objs.map((o) => o.svg).join("")}</g>
`;

// Freeze the ground into an SVG image: it never changes, and an image is far cheaper to repaint
// than live filtered SVG while the token and clouds move above it.
(() => {
  const xml = new XMLSerializer().serializeToString(ground);
  const img = new Image(W, H);
  img.id = "ground"; img.alt = ""; img.draggable = false;
  img.src = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  ground.replaceWith(img);
})();

// ---------- labels (tags) on top: tappable towns ----------
labels.innerHTML = `<g aria-hidden="true">${groundText.join("")}</g>` + Object.entries(NODES).map(([id, n]) => {
  const [ox, oy] = n.tag, tx = n.x + ox, ty = n.y + oy;
  const tw = Math.max(n.name.length * 10.5, n.kind.length * 5.6) + 26;
  return `<g class="town" data-town="${id}" tabindex="0" role="button" aria-label="Travel to ${n.name} (${n.kind})">
    <circle cx="${n.x}" cy="${n.y - 20}" r="62" fill="transparent"/>
    <g class="tag">
      <path d="M${tx},${ty + 12} L${tx},${ty + 26}" stroke="${C.kraftDark}" stroke-width="2"/>
      <rect x="${tx - tw / 2 + 3}" y="${ty - 26 + 4}" width="${tw}" height="38" rx="3" fill="#28200f" opacity=".22"/>
      <rect class="tag-card" x="${tx - tw / 2}" y="${ty - 26}" width="${tw}" height="38" rx="3" fill="${C.parchment}" stroke="#cdb991" stroke-width="1"/>
      <circle class="here-dot" cx="${tx - tw / 2 + 10}" cy="${ty - 7}" r="3.5" fill="${C.oxblood}"/>
      <text x="${tx}" y="${ty - 5}" font-size="17" font-weight="700" text-anchor="middle" fill="${C.forest}">${n.name}</text>
      <text x="${tx}" y="${ty + 7}" font-size="8.5" font-weight="500" letter-spacing="1.3" text-anchor="middle" fill="${C.olive}">${n.kind.toUpperCase()}</text>
    </g></g>`;
}).join("");

// ---------- live layer: cloud shadows, boat, blades, token, clouds ----------
function cloudShape(k) {
  const r = rnd;
  let s = "";
  const n = 4 + Math.floor(r() * 3), span = 150 * k;
  for (let i = 0; i < n; i++) {
    const cx = -span / 2 + (span * i) / (n - 1), rr = (22 + r() * 22) * k * (1 - Math.abs(i / (n - 1) - 0.5) * 0.7);
    s += `<circle cx="${f(cx)}" cy="${f(-rr * 0.6)}" r="${f(rr)}"/>`;
  }
  s += `<rect x="${-span / 2 - 14 * k}" y="${-12 * k}" width="${span + 28 * k}" height="${14 * k}" rx="${7 * k}"/>`;
  return s;
}
const clouds = [
  { x: 200, y: 330, k: 1.15, v: 7 }, { x: 900, y: 140, k: 0.9, v: 5 }, { x: 1250, y: 760, k: 1.25, v: 6 }, { x: 560, y: 1010, k: 0.85, v: 8 },
].map((c) => ({ ...c, shape: cloudShape(c.k) }));

live.innerHTML = `
<g id="cloudShadows">${clouds.map((c, i) => `<g id="cs${i}" fill="#28200f" opacity=".13">${c.shape}</g>`).join("")}</g>
<g id="boat"><path d="M-26,0 L26,0 L18,10 L-20,10Z" fill="${C.kraftDark}"/><path d="M-26,0 L26,0 L24,3 L-24,3Z" fill="${C.kraft}"/>
  <rect x="-1" y="-40" width="2" height="40" fill="${C.ink}"/><path d="M2,-38 L22,-4 L2,-4Z" fill="${C.parchment}"/><path d="M-2,-34 L-18,-6 L-2,-6Z" fill="#e2d6bd"/>
  <path d="M1,-40 l10,3 l-10,3z" fill="${C.oxblood}"/></g>
<g id="blades"></g>
<g id="flag"><path d="M0,0 L22,5 L0,11Z" fill="${C.purpleDark}"/></g>
<g id="token">
  <ellipse id="tokShadow" cx="0" cy="0" rx="13" ry="4.5" fill="#28200f" opacity=".3"/>
  <g id="tokBody">
    <ellipse cx="0" cy="0" rx="11" ry="4" fill="${C.kraftDark}"/><ellipse cx="0" cy="-1.5" rx="11" ry="4" fill="${C.kraftLight}"/>
    <rect x="-1.2" y="-16" width="2.4" height="15" fill="${C.kraftDark}"/>
    <g id="tokFig">
      <path d="M-10,-14 Q-11,-36 0,-38 Q11,-36 10,-14Z" fill="${C.oxblood}"/>
      <path d="M2,-36 Q11,-34 10,-14 L4,-14Z" fill="${C.oxDark}"/>
      <rect x="-14" y="-33" width="7" height="12" rx="2" fill="${C.kraft}"/>
      <circle cx="1" cy="-43" r="7" fill="${C.parchment}"/>
      <circle cx="4" cy="-44" r="1.1" fill="${C.ink}"/>
      <path d="M-8,-46 Q1,-56 10,-46 L13,-45 L-9,-44Z" fill="${C.olive}"/>
      <path d="M11,-30 L15,-6" stroke="${C.kraftDark}" stroke-width="2" stroke-linecap="round"/>
      <path d="M-10,-14 Q-11,-36 0,-38 Q11,-36 10,-14Z M-7,-43 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0" fill="none" stroke="#f6f0e2" stroke-width="1.2" opacity=".7"/>
    </g>
  </g>
</g>
<g id="cloudTops">${clouds.map((c, i) => `<g id="ct${i}"><g fill="#e6dccb" transform="translate(0 4)">${c.shape}</g><g fill="#f8f3e8">${c.shape}</g></g>`).join("")}</g>
<g id="routes" fill="none" stroke="none"></g>`;

// Windmill blades: four card sails
const MILL = { x: 1010, y: 965 - 58 };
$("#blades").innerHTML = `<g id="bladeRot">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})"><rect x="-1.5" y="-42" width="3" height="42" fill="${C.kraftDark}"/><rect x="1.5" y="-40" width="10" height="30" fill="${C.parchment}" stroke="${C.kraftDark}" stroke-width=".8"/><path d="M1.5,-30 h10 M1.5,-20 h10" stroke="${C.kraftDark}" stroke-width=".6"/></g>`).join("")}<circle r="4" fill="${C.oxblood}"/></g>`;
$("#blades").setAttribute("transform", `translate(${MILL.x} ${MILL.y})`);
$("#flag").setAttribute("transform", "translate(1352 192)");

// Route geometry: invisible paths for walking
const routesG = $("#routes");
const adj = {};
for (const id in NODES) adj[id] = [];
EDGES.forEach(([a, b], i) => {
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", roadsD[i]);
  routesG.appendChild(p);
  const len = p.getTotalLength(), pts = edgePts[i];
  adj[a].push({ to: b, path: p, len, rev: false, dir: [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]] });
  const m = pts.length;
  adj[b].push({ to: a, path: p, len, rev: true, dir: [pts[m - 2][0] - pts[m - 1][0], pts[m - 2][1] - pts[m - 1][1]] });
});
function route(from, to) { // Dijkstra over road lengths
  const dist = {}, prev = {}, q = new Set(Object.keys(NODES));
  for (const k of q) dist[k] = Infinity;
  dist[from] = 0;
  while (q.size) {
    let u = null;
    for (const k of q) if (u === null || dist[k] < dist[u]) u = k;
    q.delete(u);
    if (u === to) break;
    for (const e of adj[u]) if (dist[u] + e.len < dist[e.to]) { dist[e.to] = dist[u] + e.len; prev[e.to] = { node: u, edge: e }; }
  }
  const segs = [];
  for (let k = to; k !== from; k = prev[k].node) segs.unshift(prev[k].edge);
  return segs;
}

// ---------- paper grain (generated, no network) ----------
(() => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 192;
  const x = cv.getContext("2d"), img = x.createImageData(192, 192), r = mulberry(7);
  for (let i = 0; i < img.data.length; i += 4) { const v = 225 + r() * 30; img.data[i] = v; img.data[i + 1] = v - 2; img.data[i + 2] = v - 8; img.data[i + 3] = 255; }
  x.putImageData(img, 0, 0);
  x.strokeStyle = "rgba(120,100,70,.10)"; x.lineWidth = 0.7;
  for (let i = 0; i < 40; i++) { const a = r() * 192, b = r() * 192; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + r() * 14 - 7, b + r() * 14 - 7, a + r() * 24 - 12, b + r() * 24 - 12); x.stroke(); }
  const g = $("#grain");
  g.style.width = W + "px"; g.style.height = H + "px";
  g.style.background = `url(${cv.toDataURL()})`;
  document.body.style.backgroundImage = `url(${cv.toDataURL()})`;
})();

// ---------- state ----------
const vp = $("#viewport"), world = $("#world");
world.style.width = W + "px"; world.style.height = H + "px";
let current = "home";
let tok = { x: NODES.home.x, y: NODES.home.y };
let segs = [], segPos = 0, walking = false, walkT = 0, traveled = 0, pending = null, destId = null, facing = 1, landT = 1;
const cam = { x: NODES.home.x, y: NODES.home.y - 120 };
let scale = 1, follow = true;

function baseScale() {
  const vw = innerWidth, vh = innerHeight;
  if (vw >= 900) return Math.min(1.05, Math.max(0.5, Math.min(vw / 1480, vh / 1130)));
  return Math.min(1.05, Math.max(vw / W, vh / H, 0.62));
}
function isPhone() { return innerWidth <= 640; }
function cardOffset() { const c = $("#card"); return !c.hidden && isPhone() ? c.offsetHeight / 2 : 0; }
function clampCam(c) {
  const vw = innerWidth, vh = innerHeight, extra = cardOffset() * 2;
  const hw = vw / 2 / scale, hh = vh / 2 / scale;
  c.x = W * scale <= vw ? W / 2 : Math.min(W - hw, Math.max(hw, c.x));
  c.y = H * scale + extra <= vh ? H / 2 + extra / 2 / scale : Math.min(H - hh + extra / scale, Math.max(hh, c.y));
  return c;
}
function applyCam() {
  world.style.transform = `translate(${f(innerWidth / 2 - cam.x * scale)}px, ${f(innerHeight / 2 - cam.y * scale)}px) scale(${scale})`;
}
function followTarget() { return clampCam({ x: tok.x, y: tok.y - 30 + cardOffset() / scale }); }
function snapCam() { Object.assign(cam, followTarget()); applyCam(); }

function setHere() {
  document.querySelectorAll(".town").forEach((t) => {
    t.classList.toggle("here", t.dataset.town === current && !walking);
    t.classList.toggle("dest", t.dataset.town === destId && walking);
  });
  $("#where").textContent = walking ? `On the road to ${NODES[destId].name}` : `${NODES[current].kind} · ${NODES[current].name}`;
}

// ---------- travel ----------
function travelTo(id) {
  hideHint();
  if (walking) { if (id !== destId) { pending = id; destId = id; setHere(); } return; }
  if (id === current) { openCard(id); return; }
  closeCard();
  destId = id;
  if (reduced) { // instant jump
    current = id; tok = { x: NODES[id].x, y: NODES[id].y };
    drawToken(0); setHere(); openCard(id); follow = true; snapCam();
    return;
  }
  segs = route(current, id); segPos = 0; walking = true; walkT = 0; follow = true;
  setHere();
}
function remaining() { let r = -segPos; for (const s of segs) r += s.len; return r; }
function stepWalk(dt) {
  walkT += dt;
  const rem = remaining();
  const v = 118 * Math.min(1, 0.15 + walkT / 0.7, Math.sqrt(Math.max(rem, 0) / 70) + 0.1);
  segPos += v * dt; traveled += v * dt;
  while (segs.length && segPos >= segs[0].len) {
    segPos -= segs[0].len; current = segs[0].to; segs.shift();
    if (pending) { segs = pending === current ? [] : route(current, pending); pending = null; }
  }
  if (!segs.length) {
    walking = false; tok = { x: NODES[current].x, y: NODES[current].y }; landT = 0;
    setHere(); openCard(current);
    return;
  }
  const s = segs[0], d = s.rev ? s.len - segPos : segPos;
  const p = s.path.getPointAtLength(Math.max(0, Math.min(s.len, d)));
  if (Math.abs(p.x - tok.x) > 0.05) facing = p.x > tok.x ? 1 : -1;
  tok = { x: p.x, y: p.y };
}
const tokG = $("#token"), tokBody = $("#tokBody"), tokFig = $("#tokFig"), tokShadow = $("#tokShadow");
function drawToken(t) {
  let hop = 0, tilt = 0, sq = 1;
  if (walking) {
    const ph = (traveled / 26) * Math.PI;
    hop = Math.abs(Math.sin(ph)) * 9; tilt = Math.sin(ph) * 8;
  } else if (!reduced) {
    tilt = Math.sin(t * 1.3) * 2.2;
    if (landT < 1) { sq = 1 - Math.sin(landT * Math.PI) * 0.12; }
  }
  tokG.setAttribute("transform", `translate(${f(tok.x)} ${f(tok.y)})`);
  tokBody.setAttribute("transform", `translate(0 ${f(-hop)}) rotate(${f(tilt)}) scale(${f(2 - sq)} ${f(sq)})`);
  tokFig.setAttribute("transform", `scale(${facing} 1)`);
  const k = 1 - hop / 30;
  tokShadow.setAttribute("transform", `translate(${f(4 + hop * 0.5)} 1) scale(${f(k)})`);
}

// Arrow keys / WASD: step to the neighbor whose road leaves in that direction
function stepDir(dx, dy) {
  if (walking) return;
  let best = null, bestDot = 0.35;
  for (const e of adj[current]) {
    const l = Math.hypot(...e.dir), dot = (e.dir[0] * dx + e.dir[1] * dy) / l;
    if (dot > bestDot) { bestDot = dot; best = e.to; }
  }
  if (best) travelTo(best);
  else { landT = 0; } // a little shrug
}
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[k] && !e.metaKey && !e.ctrlKey) { e.preventDefault(); stepDir(...dirs[k]); return; }
  if (k === "escape") closeCard();
  if ((k === "enter" || k === " ") && document.activeElement?.dataset?.town) { e.preventDefault(); travelTo(document.activeElement.dataset.town); }
});

// ---------- entry card ----------
const card = $("#card");
function openCard(id) {
  const n = NODES[id];
  $("#cardKind").textContent = n.kind;
  $("#cardName").textContent = n.name;
  $("#cardSub").textContent = n.sub || "";
  const ul = $("#cardItems");
  ul.className = "card-items" + (n.list ? " list" : "");
  ul.innerHTML = n.items.map((it) => Array.isArray(it)
    ? `<li><a href="#" data-ph="${it[0]}">${it[0]}<small>${it[1]}</small></a></li>`
    : `<li><a href="#" data-ph="${it}">${it}</a></li>`).join("");
  $("#cardSlot").textContent = n.slot;
  $("#cardEnter").innerHTML = `${n.enter} <span aria-hidden="true">→</span>`;
  $("#cardEnter").dataset.ph = n.name;
  card.hidden = false;
  card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
  follow = true;
}
function closeCard() { card.hidden = true; }
$("#cardClose").addEventListener("click", closeCard);
card.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-ph]");
  if (!a) return;
  e.preventDefault();
  toast(`Placeholder: “${a.dataset.ph}” would open here`);
});
let toastTimer;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2200); }
function hideHint() { $("#hint").classList.add("gone"); }

// ---------- pan, pinch, tap ----------
const ptrs = new Map();
let gesture = null;
vp.addEventListener("pointerdown", (e) => {
  if (e.button > 0) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  vp.setPointerCapture(e.pointerId);
  if (ptrs.size === 1) gesture = { kind: "pan", target: e.target, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
  else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    gesture = { kind: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y), s0: scale, wx: cam.x + (mx - innerWidth / 2) / scale, wy: cam.y + (my - innerHeight / 2) / scale, moved: true };
  }
});
vp.addEventListener("pointermove", (e) => {
  if (!ptrs.has(e.pointerId) || !gesture) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gesture.kind === "pan" && ptrs.size === 1) {
    const dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
    if (!gesture.moved && Math.hypot(dx, dy) > 7) { gesture.moved = true; follow = false; vp.classList.add("dragging"); }
    if (gesture.moved) { cam.x = gesture.cx - dx / scale; cam.y = gesture.cy - dy / scale; clampCam(cam); applyCam(); }
  } else if (gesture.kind === "pinch" && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    zoomTo(gesture.s0 * Math.hypot(a.x - b.x, a.y - b.y) / gesture.d0, gesture.wx, gesture.wy, mx, my);
  }
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  vp.classList.remove("dragging");
  if (ptrs.size === 0 && gesture) {
    if (gesture.kind === "pan" && !gesture.moved) {
      const t = gesture.target.closest?.("[data-town]");
      if (t) travelTo(t.dataset.town);
    }
    gesture = null;
  } else if (ptrs.size === 1) {
    const [p] = [...ptrs.values()];
    gesture = { kind: "pan", target: vp, sx: p.x, sy: p.y, cx: cam.x, cy: cam.y, moved: true };
  }
}
vp.addEventListener("pointerup", endPtr);
vp.addEventListener("pointercancel", endPtr);
function zoomTo(s, wx, wy, sx, sy) {
  const b = baseScale();
  scale = Math.min(b * 2, Math.max(b * 0.75, s));
  cam.x = wx - (sx - innerWidth / 2) / scale; cam.y = wy - (sy - innerHeight / 2) / scale;
  follow = false; clampCam(cam); applyCam();
}
vp.addEventListener("wheel", (e) => {
  e.preventDefault();
  const wx = cam.x + (e.clientX - innerWidth / 2) / scale, wy = cam.y + (e.clientY - innerHeight / 2) / scale;
  zoomTo(scale * Math.exp(-e.deltaY * 0.0015), wx, wy, e.clientX, e.clientY);
}, { passive: false });
addEventListener("resize", () => { scale = baseScale(); clampCam(cam); applyCam(); });

// ---------- loop ----------
let last = performance.now(), boat = { x: 300, y: 932 };
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (walking) stepWalk(dt);
  if (landT < 1) landT = Math.min(1, landT + dt * 3);
  drawToken(t);

  if (!reduced) {
    clouds.forEach((c, i) => {
      c.x += c.v * dt; if (c.x > W + 260) c.x = -260;
      $("#ct" + i).setAttribute("transform", `translate(${f(c.x)} ${f(c.y)})`);
      $("#cs" + i).setAttribute("transform", `translate(${f(c.x + 70)} ${f(c.y + 120)})`);
    });
    $("#bladeRot").setAttribute("transform", `rotate(${f((t * 22) % 360)})`);
    $("#boat").setAttribute("transform", `translate(${boat.x} ${f(boat.y + Math.sin(t * 0.9) * 1.6)}) rotate(${f(Math.sin(t * 0.7) * 2.5)})`);
    $("#flag").setAttribute("transform", `translate(1352 192) skewY(${f(Math.sin(t * 1.6) * 6)}) scale(${f(1 + Math.sin(t * 2.1) * 0.06)} 1)`);
  }
  if (follow) {
    const tg = followTarget();
    if (reduced) Object.assign(cam, tg);
    else { const k = 1 - Math.exp(-dt * (walking ? 2.2 : 3)); cam.x += (tg.x - cam.x) * k; cam.y += (tg.y - cam.y) * k; }
    applyCam();
  }
  requestAnimationFrame(frame);
}
function staticAmbient() {
  clouds.forEach((c, i) => {
    $("#ct" + i).setAttribute("transform", `translate(${c.x} ${c.y})`);
    $("#cs" + i).setAttribute("transform", `translate(${c.x + 70} ${c.y + 120})`);
  });
  $("#boat").setAttribute("transform", `translate(${boat.x} ${boat.y})`);
  $("#bladeRot").setAttribute("transform", "rotate(20)");
}
RM.addEventListener("change", (e) => { reduced = e.matches; if (reduced) staticAmbient(); });

scale = baseScale();
staticAmbient();
setHere();
snapCam();
requestAnimationFrame(frame);
