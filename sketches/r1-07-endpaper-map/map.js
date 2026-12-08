// r1-07 Endpaper map: an engraved map of the Ratkey Lands, drawn procedurally into SVG.
// Coastlines are hand-placed polygons roughened by seeded midpoint displacement;
// hills, trees and mountains are scattered with a seeded RNG, so the map is the same every visit.

const NS = "http://www.w3.org/2000/svg";
const MW = 2000, MH = 1400;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- seeded randomness ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(1707);
const rr = (a, b) => a + (b - a) * rng();
const f1 = (n) => Math.round(n * 10) / 10;

// ---------- geography ----------
const CONTINENT = [
  [470, 300], [560, 262], [680, 238], [800, 210], [920, 222], [1040, 196], [1160, 220], [1280, 204],
  [1400, 244], [1500, 236], [1580, 272], [1640, 262], [1700, 296], [1655, 350], [1590, 400], [1600, 480],
  [1630, 560], [1650, 650], [1625, 760], [1660, 870], [1610, 970], [1540, 1040], [1520, 1082],
  [1478, 1066], [1436, 1092], [1446, 1150], [1380, 1180], [1290, 1190], [1200, 1212], [1100, 1185],
  [1000, 1205], [880, 1175], [780, 1195], [680, 1160], [600, 1110], [520, 1100], [440, 1062],
  [452, 1010], [520, 980], [540, 900], [545, 830], [600, 800], [670, 760], [705, 690], [672, 615],
  [590, 575], [520, 580], [455, 545], [470, 470], [420, 410], [430, 340],
];
function blob(cx, cy, r, n = 9, wob = 0.3) {
  const pts = [];
  const off = rng() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2;
    const k = r * (1 - wob / 2 + rng() * wob);
    pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k * 0.8]);
  }
  return pts;
}
function fractalize(poly, iters, rough) {
  let pts = poly;
  for (let it = 0; it < iters; it++) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      const d = (rng() - 0.5) * len * rough;
      out.push(a, [(a[0] + b[0]) / 2 - (dy / len) * d, (a[1] + b[1]) / 2 + (dx / len) * d]);
    }
    pts = out;
  }
  return pts;
}

const landmasses = [
  fractalize(CONTINENT, 4, 0.42),
  fractalize(blob(205, 455, 36), 3, 0.45), // Oregon Isle
  fractalize(blob(290, 352, 27), 3, 0.45), // Emulation Isle
  fractalize(blob(372, 268, 21, 8), 3, 0.45), // Silicon Isle
  fractalize(blob(318, 660, 13, 7), 3, 0.5), // Beast Rock
  fractalize(blob(1815, 1030, 22), 3, 0.45),
  fractalize(blob(1752, 1118, 11, 7), 3, 0.5),
  fractalize(blob(1862, 590, 15, 7), 3, 0.5),
];
const allCoast = landmasses.flat();
const polyPath = (pts) => "M" + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L") + "Z";
const coastD = landmasses.map(polyPath).join("");

function inPoly(x, y, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const onLand = (x, y) => landmasses.some((p) => inPoly(x, y, p));
function coastDist(x, y) {
  let m = Infinity;
  for (const p of allCoast) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < m) m = d; }
  return Math.sqrt(m);
}

// ---------- places (every label is a link) ----------
// t: label style; g: glyph; x,y: glyph position; lx,ly: label anchor; rot: label rotation
const PLACES = [
  { id: "title", t: "title", label: "THE RATKEY LANDS", x: 270, y: 1212, kind: "Map · You are here", what: "benratkey.com, the home page.", slot: "One line: a welcome", go: "Back to the start" },

  // The Projects Reach
  { id: "reach", t: "region big", label: "THE PROJECTS REACH", lx: 1075, ly: 655, kind: "Region · Projects", what: "Everything Ben has built, one town per project.", slot: "One line: what you build, and why", go: "All projects" },
  { id: "memex", t: "place", g: "town", label: "Memex", x: 935, y: 505, kind: "Town · Project", what: "Personal media tracker.", slot: "Two lines: Memex in your words", go: "Visit Memex" },
  { id: "hard17", t: "place", g: "town", label: "Hard 17", x: 1155, y: 490, kind: "Town · Project", what: "Blackjack basic-strategy trainer with spaced repetition.", slot: "Two lines: why blackjack drills", go: "Visit Hard 17" },
  { id: "mosswick", t: "place", g: "town", label: "Mosswick", x: 800, y: 885, kind: "Town · Project", what: "In-browser / PWA mobile game, at mosswick.benratkey.com.", slot: "Two lines: Mosswick in your words", go: "Visit Mosswick" },
  { id: "monoco", t: "place", g: "town", label: "Monoco", x: 1290, y: 770, kind: "Town · Project", what: "Task manager.", slot: "Two lines: Monoco in your words", go: "Visit Monoco" },
  { id: "lumiere", t: "place", g: "town", label: "Lumiere", x: 1105, y: 905, kind: "Town · Project", what: "Personal CRM and social graph.", slot: "Two lines: Lumiere in your words", go: "Visit Lumiere" },
  { id: "flight", t: "feature", g: "pass", label: "Award Flight Pass", x: 1062, y: 318, ly: 352, kind: "Mountain pass · Project", what: "Flight award tracker, built for a friend.", slot: "One line: who it was for", go: "Visit the tracker" },
  { id: "agent", t: "place", g: "keep", label: "The Agent's Keep", x: 1470, y: 520, kind: "Keep · Project", what: "Personal AI agent: Claude Code on a home server.", slot: "Two lines: what the agent does for you", go: "Visit the Keep" },
  { id: "timetravel", t: "feature", g: "ruins", label: "Time Travel Ruins", x: 1330, y: 415, kind: "Ruins · Project", what: "Time Travel: an immersive history-simulation Claude skill.", slot: "One line: your favourite trip so far", go: "Visit the Ruins" },
  { id: "unciv", t: "feature", g: "ford", label: "Unciv Ford", x: 778, y: 588, lx: 800, ly: 630, kind: "Ford · Project", what: "Unciv controller support: a console-style controller fork.", slot: "One line: why a controller", go: "Cross the ford" },
  { id: "range", t: "region", label: "THE TOOLCHAIN RANGE", lx: 1215, ly: 268, kind: "Mountains · /uses", what: "The tools, hardware and setup behind everything here.", slot: "A list: what you use", go: "See /uses" },

  // Guestbook
  { id: "inn", t: "place", g: "inn", label: "Guestbook Inn", x: 1000, y: 742, kind: "Inn · Guestbook", what: "Sign the book and leave a note for Ben.", slot: "One line: an invitation to sign", go: "Sign the guestbook" },

  // Writing
  { id: "coast", t: "region", label: "THE WRITING COAST", lx: 650, ly: 352, rot: -5, kind: "Region · Writing", what: "The blog, What Hath God Wrought.", slot: "One line: what the blog is for", go: "Read the blog" },
  { id: "bay", t: "water small", label: "What Hath God", label2: "Wrought Bay", lx: 590, ly: 676, kind: "Bay · Writing", what: "What Hath God Wrought: every post, newest first.", slot: "One line: why that name", go: "All posts" },
  { id: "drafts", t: "water", label: "THE SEA OF DRAFTS", lx: 135, ly: 790, rot: -90, kind: "Open water · Writing", what: "Posts not yet written.", slot: "One line: what you're writing next", go: "Subscribe" },
  { id: "vibecamp", t: "feature", g: "shoals", label: "Vibecamp Shoals", x: 345, y: 862, kind: "Shoals · Post · Jun 12, 2023", what: "Philadelphia and Vibecamp", slot: "One line: a teaser for the post", go: "Read the post" },
  { id: "deepfates", t: "feature", g: "spring", label: "Deepfates Spring", x: 610, y: 440, kind: "Spring · Post · Dec 15, 2021", what: "worldview interview with deepfates", slot: "One line: a teaser for the post", go: "Read the post" },
  { id: "beast", t: "feature", label: "Beast Rock", x: 318, y: 660, ly: 700, kind: "Rock · Post · Oct 30, 2021", what: "worldview interview with BEAST", slot: "One line: a teaser for the post", go: "Read the post" },
  { id: "letter", t: "feature", g: "chapel", label: "Open Letter Chapel", x: 622, y: 985, kind: "Chapel · Post · Jan 30, 2022", what: "an open letter to jesus christ", slot: "One line: a teaser for the post", go: "Read the post" },
  { id: "pastself", t: "feature", label: "Past Self Point", lx: 420, ly: 1122, kind: "Headland · Post · Jul 13, 2023", what: "advice to my past self", slot: "One line: a teaser for the post", go: "Read the post" },
  { id: "books", t: "feature", g: "reef", label: "Reading Reef ’23", x: 292, y: 1005, kind: "Reef · Post · Jan 17, 2024", what: "books I read in 2023", slot: "One line: a teaser for the post", go: "Read the post" },
  { id: "roundups", t: "water small", label: "THE ROUNDUP ISLES", lx: 250, ly: 205, rot: -8, kind: "Archipelago · Weekly round ups", what: "A weekly round up, one island each.", slot: "One line: what the round ups are", go: "All round ups" },
  { id: "r1", t: "feature", label: "Oregon Isle", lx: 205, ly: 515, kind: "Island · Post · May 27, 2026", what: "Weekly round up #01: Personal updates from Oregon", slot: "One line: a teaser for the post", go: "Read the post" },
  { id: "r2", t: "feature", label: "Emulation Isle", lx: 205, ly: 352, kind: "Island · Post · Jun 11, 2026", what: "Weekly round up #02: Games and emulation", slot: "One line: a teaser for the post", go: "Read the post" },
  { id: "r3", t: "feature", label: "Silicon Isle", lx: 372, ly: 315, kind: "Island · Post · Jun 24, 2026", what: "Weekly round up #03: AI and tech", slot: "One line: a teaser for the post", go: "Read the post" },

  // About
  { id: "about", t: "region", label: "ABOUT HOLLOW", lx: 1330, ly: 1005, kind: "Valley · About", what: "Who Ben is, where he lives, what he's up to.", slot: "A few lines: who you are", go: "About Ben" },
  { id: "pepper", t: "feature", g: "den", label: "Pepper’s Den", x: 1405, y: 1062, kind: "Den · About", what: "Pepper the dachshund, and two cats.", slot: "One line: introduce the animals", go: "Meet them" },
  { id: "now", t: "water small", label: "Now Sound", lx: 1540, ly: 1132, kind: "Inlet · /now", what: "What Ben is doing this month.", slot: "A few lines: what you're up to now", go: "See /now" },

  // Friends
  { id: "friends", t: "region", label: "FRIENDS’ SHORE", lx: 1565, ly: 760, rot: 90, kind: "Coast · Friends", what: "Friends and neighbours on the web.", slot: "One line: who's here and why", go: "Meet the neighbours" },
  { id: "wharf", t: "feature", g: "wharf", label: "Webring Wharf", x: 1652, y: 865, lx: 1690, ly: 905, anchor: "start", kind: "Wharf · Friends", what: "Links out to friends' sites.", slot: "One line: how to get listed", go: "Set sail" },

  // Colophon, archive, contact
  { id: "colophon", t: "place", g: "lighthouse", label: "Colophon Lighthouse", x: 1688, y: 300, lx: 1650, ly: 236, kind: "Lighthouse · Colophon", what: "How this site was built with Claude, and every past design.", slot: "Two lines: how the site was made", go: "Climb the lighthouse" },
  { id: "wreck", t: "feature", g: "wreck", label: "Wreck of the Courier", x: 1795, y: 418, ly: 460, kind: "Wreck · Version archive", what: "The 2023 hand-built site, in Courier New with cyan links.", slot: "One line: what the old site was", go: "Dive the wreck" },
  { id: "contact", t: "place", g: "quay", label: "Contact Quay", x: 1100, y: 1192, ly: 1248, kind: "Quay · Contact", what: "Ways to reach Ben.", slot: "Your contact lines (reuse from the old site)", go: "Send word" },

  // Seas and oddities
  { id: "unwritten", t: "water", label: "THE UNWRITTEN SEA", lx: 1858, ly: 800, rot: 90, kind: "Open water", what: "Projects and posts not yet made.", slot: "One line: what's next", go: "Watch this space" },
  { id: "snake", t: "feature", g: "snake", label: "here be garter snakes", x: 1700, y: 1232, ly: 1284, kind: "Sea serpent · Mostly harmless", what: "A garter snake, small and striped.", slot: "One line: the garter snake story", go: "Say hello" },
  { id: "scale", t: "tiny", label: "SCALE OF COMMITS", lx: 1000, ly: 1296, kind: "Scale bar · Elsewhere", what: "Ben's code on GitHub: chronotrigger21.", slot: "One line: what's on GitHub", go: "Open GitHub" },
];
const byId = Object.fromEntries(PLACES.map((p) => [p.id, p]));
for (const p of PLACES) {
  if (p.lx === undefined) p.lx = p.x;
  if (p.ly === undefined) p.ly = (p.y ?? 0) + (p.g ? 30 : 0);
}

// approximate label boxes for keeping glyphs off the type
const SIZES = { "region big": [31, 0.95], region: [23, 0.9], place: [16, 0.6], feature: [13.5, 0.56], water: [21, 0.85], "water small": [15, 0.66], title: [27, 0.9], tiny: [11, 0.8] };
const exclusions = [];
for (const p of PLACES) {
  const [sz, k] = SIZES[p.t];
  const w = p.label.length * sz * k + 16, h = sz * (p.label2 ? 2.6 : 1.5);
  const vert = Math.abs(p.rot || 0) === 90;
  const bw = vert ? h : w, bh = vert ? w : h;
  exclusions.push([p.lx - bw / 2, p.ly - bh * (vert ? 0.5 : 0.75), bw, bh]);
  if (p.g) exclusions.push([p.x - 30, p.y - 32, 60, 50]);
}
const excluded = (x, y, pad = 0) => exclusions.some(([ex, ey, ew, eh]) => x > ex - pad && x < ex + ew + pad && y > ey - pad && y < ey + eh + pad);

// ---------- SVG helpers ----------
const world = document.getElementById("world");
const defs = document.getElementById("defs");
function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
const INK = "#2a2a22", PAPER = "#efe6d2", OX = "#7a2e28", FOREST = "#2f3b26";

// ---------- defs: patterns, symbols ----------
defs.innerHTML = `
<pattern id="seaHatch" width="12" height="6" patternUnits="userSpaceOnUse">
  <path d="M0 3.5 H12" stroke="${INK}" stroke-width="0.7" opacity="0.55"/>
</pattern>
<mask id="seaBand" maskUnits="userSpaceOnUse" x="0" y="0" width="${MW}" height="${MH}">
  <rect width="${MW}" height="${MH}" fill="black"/>
  <path d="${coastD}" fill="none" stroke="white" stroke-width="150" stroke-linejoin="round"/>
  <path d="${coastD}" fill="none" stroke="#777" stroke-width="210" stroke-linejoin="round" opacity="0.5"/>
</mask>
<radialGradient id="stain" cx="50%" cy="48%" r="70%">
  <stop offset="0.55" stop-color="#fff" stop-opacity="0"/>
  <stop offset="1" stop-color="#b08a4e" stop-opacity="0.45"/>
</radialGradient>
<radialGradient id="fox" r="50%">
  <stop offset="0" stop-color="#a8824a" stop-opacity="0.28"/>
  <stop offset="1" stop-color="#a8824a" stop-opacity="0"/>
</radialGradient>
<symbol id="tree" overflow="visible">
  <path d="M0 2 V-4" stroke="${INK}" stroke-width="1"/>
  <path d="M-5 -5.5 C-6.5 -11 -2 -14.5 0 -14 C3 -14.5 6.5 -11 5 -5.5 C3.5 -3 -3.5 -3 -5 -5.5 Z" fill="${PAPER}" stroke="${INK}" stroke-width="1"/>
  <path d="M2.5 -11 L3.6 -6.2 M1 -9.5 L1.8 -5.2" stroke="${INK}" stroke-width="0.7"/>
</symbol>
<symbol id="pine" overflow="visible">
  <path d="M0 2 V-3" stroke="${INK}" stroke-width="1"/>
  <path d="M0 -16 L-5 -3 H5 Z" fill="${PAPER}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
  <path d="M1.2 -11 L2.6 -4 M0.4 -7.5 L0.8 -4" stroke="${INK}" stroke-width="0.7"/>
</symbol>
<symbol id="hill" overflow="visible">
  <path d="M-16 0 C-10 -12 -4 -15 0 -15 C5 -15 11 -10 16 0" fill="${PAPER}" stroke="${INK}" stroke-width="1.1"/>
  <path d="M3 -13.5 V-3 M6.5 -12 V-3.5 M10 -9 V-3 M13 -5 V-2" stroke="${INK}" stroke-width="0.7"/>
</symbol>
<symbol id="mtn" overflow="visible">
  <path d="M-26 0 L-14 -16 L-9 -12 L0 -36 L8 -22 L12 -26 L26 0" fill="${PAPER}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M0 -36 L3 -14 L1 -4 M8 -22 L6 -10 M12 -26 L13 -12 M3 -30 L7 -12 M5 -26 L10 -6 M16 -18 L17 -4 M19 -13 L20 -3 M10 -20 L14 -3 M22 -7 L22.5 -2" stroke="${INK}" stroke-width="0.75"/>
  <path d="M-14 -16 L-12 -8 M-9 -12 L-6 -6" stroke="${INK}" stroke-width="0.6"/>
</symbol>
<symbol id="house" overflow="visible">
  <path d="M-5 0 V-7 L0 -12 L5 -7 V0 Z" fill="${PAPER}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
  <path d="M1.5 -9.5 L4 -7.2 M-1.5 0 V-3.5 H1.5 V0" stroke="${INK}" stroke-width="0.7" fill="none"/>
</symbol>
<symbol id="wave" overflow="visible">
  <path d="M-9 0 q3 -3.5 6 0 t6 0 t6 0" fill="none" stroke="${INK}" stroke-width="0.8" opacity="0.6"/>
</symbol>
`;

// ---------- paper & frame shadow ----------
for (let i = 3; i >= 1; i--) el("rect", { x: i * 4, y: i * 6, width: MW, height: MH, fill: "#000", opacity: 0.12 }, world);
el("rect", { width: MW, height: MH, fill: PAPER }, world);

// ---------- sea ----------
el("rect", { width: MW, height: MH, fill: "url(#seaHatch)", mask: "url(#seaBand)" }, world);
const waves = el("g", {}, world);
{
  const placed = [];
  for (let i = 0; i < 900 && placed.length < 70; i++) {
    const x = rr(90, MW - 90), y = rr(90, MH - 90);
    if (onLand(x, y) || coastDist(x, y) < 115 || excluded(x, y, 20)) continue;
    if (x < 480 && y > 1130) continue; // cartouche
    if (x > 1720 && y < 270) continue; // compass
    if (placed.some(([a, b]) => Math.hypot(a - x, b - y) < 95)) continue;
    placed.push([x, y]);
    el("use", { href: "#wave", x: f1(x), y: f1(y) }, waves);
    if (rng() < 0.5) el("use", { href: "#wave", x: f1(x + 9), y: f1(y + 7) }, waves);
  }
}
// coastline ripples: alternate ink / paper strokes, widest first
const ripples = el("g", { fill: "none", "stroke-linejoin": "round" }, world);
for (const [d, w, op] of [[30, 0.6, 0.35], [21, 0.7, 0.5], [13.5, 0.8, 0.7], [7, 0.9, 0.85]]) {
  el("path", { d: coastD, stroke: INK, "stroke-width": 2 * d + w, opacity: op }, ripples);
  el("path", { d: coastD, stroke: PAPER, "stroke-width": 2 * d - w }, ripples);
}
// land
el("path", { d: coastD, fill: PAPER, stroke: INK, "stroke-width": 1.9, "stroke-linejoin": "round" }, world);
// inner coast hachure: short strokes just inside the shore
{
  let d = "";
  const pts = landmasses[0];
  for (let i = 0; i < pts.length; i += 3) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len; // polygon is clockwise on screen → this normal points inward
    const k = 4 + rng() * 5;
    d += `M${f1(a[0] + nx * 2.5)} ${f1(a[1] + ny * 2.5)}l${f1(nx * k)} ${f1(ny * k)}`;
  }
  el("path", { d, stroke: INK, "stroke-width": 0.6, opacity: 0.55 }, world);
}

// ---------- rivers ----------
function smooth(pts) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
}
function meander(way, iters = 3, rough = 0.35) {
  let pts = way;
  for (let it = 0; it < iters; it++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      const d = (rng() - 0.5) * len * rough;
      out.push([(a[0] + b[0]) / 2 - (dy / len) * d, (a[1] + b[1]) / 2 + (dx / len) * d], b);
    }
    pts = out;
  }
  return pts;
}
const RIVERS = [
  [[985, 355], [920, 430], [880, 470], [835, 540], [778, 588], [740, 640], [705, 690]],
  [[1250, 390], [1300, 470], [1380, 560], [1450, 620], [1550, 640], [1650, 650]],
  [[1050, 985], [1060, 1060], [1085, 1130], [1100, 1185]],
];
const riverG = el("g", { fill: "none", stroke: INK, "stroke-linecap": "round" }, world);
RIVERS.forEach((r) => {
  const d = smooth(meander(r, 3, 0.3));
  el("path", { d, "stroke-width": 3.2 }, riverG);
  el("path", { d, "stroke-width": 1.2, stroke: PAPER }, riverG);
});

// ---------- terrain glyphs: mountains, hills, forests ----------
const glyphs = [];
const taken = [];
const free = (x, y, r) => !taken.some(([a, b, q]) => Math.hypot(a - x, b - y) < Math.max(r, q));
function tryPlace(kind, x, y, r, scale, { coast = 26 } = {}) {
  const top = y - r * 0.9 * scale;
  if (!onLand(x, y) || coastDist(x, y) < coast || excluded(x, y, 4) || excluded(x, top, 4) || excluded(x - r * 0.6, y - r * 0.4, 0) || excluded(x + r * 0.6, y - r * 0.4, 0) || !free(x, y, r)) return false;
  taken.push([x, y, r]);
  glyphs.push({ kind, x, y, scale });
  return true;
}
// river corridor stays clear
const riverPts = RIVERS.flatMap((r) => meander(r, 2, 0));
const nearRiver = (x, y, d) => riverPts.some(([a, b]) => Math.hypot(a - x, b - y) < d);

// the Toolchain Range: a ridge of peaks across the north
for (let i = 0; i < 260; i++) {
  const t = rng();
  const x = 820 + t * 600, y = 300 + Math.sin(t * 3.1) * 22 + rr(-35, 70);
  if (nearRiver(x, y, 22)) continue;
  tryPlace("mtn", x, y, 30, rr(0.75, 1.25), { coast: 40 });
}
// foothills and scattered hills
for (let i = 0; i < 2600; i++) {
  const x = rr(420, 1680), y = rr(220, 1200);
  let p = 0.1;
  if (y < 470 && x > 780 && x < 1480) p = 0.9; // foothills
  const ah = Math.hypot(x - 1330, (y - 1000) * 1.2);
  if (ah > 70 && ah < 170) p = 0.95; // ring round About Hollow
  if (x < 720) p = 0.28; // hilly writing coast
  if (rng() < 0.04) p = 1; // the odd stray
  if (rng() > p || nearRiver(x, y, 16)) continue;
  tryPlace("hill", x, y, 30, rr(0.7, 1.1));
}
// forests
const FORESTS = [[790, 930, 115, "tree"], [1470, 700, 85, "pine"], [560, 500, 70, "pine"], [960, 1070, 70, "tree"], [1230, 1100, 55, "tree"], [700, 1060, 60, "pine"], [1550, 450, 45, "pine"]];
for (const [cx, cy, r, kind] of FORESTS) {
  for (let i = 0; i < 520; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * r;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.75;
    if (nearRiver(x, y, 9)) continue;
    tryPlace(rng() < 0.18 ? (kind === "tree" ? "pine" : "tree") : kind, x, y, 10.5, rr(0.85, 1.1), { coast: 16 });
  }
}
glyphs.sort((a, b) => a.y - b.y);
const terrain = el("g", {}, world);
for (const g of glyphs) {
  el("use", { href: "#" + g.kind, transform: `translate(${f1(g.x)} ${f1(g.y)}) scale(${g.scale.toFixed(2)})` }, terrain);
}

// ---------- roads (oxblood dashed) ----------
const pos = (id) => [byId[id].x ?? byId[id].lx, (byId[id].y ?? byId[id].ly) - 4];
const ROADS = [
  ["colophon", "agent", "timetravel", "hard17", "inn", "memex", "unciv", "deepfates"],
  ["flight", "hard17"],
  ["inn", "monoco", [1310, 930], "pepper", [1250, 1120], "contact"],
  ["inn", "lumiere", [1060, 1000], "contact"],
  ["inn", "mosswick", "letter"],
];
const roadG = el("g", { fill: "none", stroke: OX, "stroke-width": 1.8, "stroke-dasharray": "7 5", "stroke-linecap": "round", opacity: 0.9 }, world);
for (const road of ROADS) {
  const way = road.map((s) => (typeof s === "string" ? pos(s) : s));
  el("path", { d: smooth(meander(way, 2, 0.18)) }, roadG);
}

// ---------- place glyphs ----------
const glyphG = el("g", {}, world);
function houseCluster(g, x, y) {
  el("use", { href: "#house", x: x - 7, y: y + 2 }, g);
  el("use", { href: "#house", x: x + 6, y: y - 1, transform: `scale(1)` }, g);
  el("use", { href: "#house", x: x, y: y + 6 }, g);
  el("circle", { cx: x, cy: y + 13, r: 2.2, fill: OX }, g);
}
const GLYPHS = {
  town: houseCluster,
  inn(g, x, y) {
    el("use", { href: "#house", x: x - 3, y: y + 4, transform: `translate(${x - 3} ${y + 4}) scale(1.35) translate(${-(x - 3)} ${-(y + 4)})` }, g);
    el("path", { d: `M${x + 5} ${y - 6} h9 M${x + 12} ${y - 6} v3`, stroke: INK, "stroke-width": 1, fill: "none" }, g);
    el("rect", { x: x + 9, y: y - 3, width: 6, height: 5, fill: OX }, g);
  },
  keep(g, x, y) {
    el("path", { d: `M${x - 7} ${y + 6} V${y - 14} h3 v3 h3 v-3 h2 v3 h3 v-3 h3 V${y + 6} Z M${x - 2} ${y + 6} v-6 a2 2 0 0 1 4 0 v6 M${x - 1} ${y - 6} h2 v3 h-2 Z`, fill: PAPER, stroke: INK, "stroke-width": 1.1 }, g);
    el("path", { d: `M${x} ${y - 14} V${y - 24} l7 2.5 l-7 2.5`, fill: OX, stroke: INK, "stroke-width": 0.8 }, g);
  },
  ruins(g, x, y) {
    el("path", { d: `M${x - 12} ${y + 4} h24 M${x - 9} ${y + 4} v-14 h4 v10 M${x - 1} ${y + 4} v-8 l2 -2 v10 M${x + 6} ${y + 4} v-17 h4 v17 M${x + 5} ${y - 14} h6 M${x - 10} ${y - 11} h6`, fill: "none", stroke: INK, "stroke-width": 1.1 }, g);
    el("circle", { cx: x - 14, cy: y + 2, r: 1.6, fill: INK }, g);
  },
  ford(g, x, y) {
    el("path", { d: `M${x - 9} ${y - 7} l18 14 M${x - 12} ${y - 3} l18 14`, stroke: OX, "stroke-width": 1.6, fill: "none" }, g);
  },
  pass(g, x, y) {
    el("path", { d: `M${x - 9} ${y - 9} q9 9 0 18 M${x + 9} ${y - 9} q-9 9 0 18`, stroke: INK, "stroke-width": 1.6, fill: "none" }, g);
    el("path", { d: `M${x - 3} ${y - 3} l6 6 M${x + 3} ${y - 3} l-6 6`, stroke: OX, "stroke-width": 1.4 }, g);
  },
  spring(g, x, y) {
    for (const r of [2, 5.5, 9]) el("ellipse", { cx: x, cy: y, rx: r * 1.3, ry: r * 0.7, fill: "none", stroke: INK, "stroke-width": r === 2 ? 2 : 0.8 }, g);
  },
  chapel(g, x, y) {
    el("path", { d: `M${x - 7} ${y + 6} V${y - 3} L${x - 2} ${y - 8} L${x + 3} ${y - 3} V${y + 6} Z M${x + 3} ${y + 6} h7 V${y - 1} h-7`, fill: PAPER, stroke: INK, "stroke-width": 1 }, g);
    el("path", { d: `M${x - 2} ${y - 8} V${y - 16} M${x - 5} ${y - 13} h6`, stroke: INK, "stroke-width": 1.1 }, g);
  },
  shoals(g, x, y) {
    const r = mulberry32(9);
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 34;
      el("circle", { cx: f1(x + Math.cos(a) * d * 1.5), cy: f1(y - 10 + Math.sin(a) * d * 0.6), r: 0.9 + r() * 0.6, fill: INK, opacity: 0.8 }, g);
    }
  },
  reef(g, x, y) {
    const r = mulberry32(4);
    let d = "";
    for (let i = 0; i < 9; i++) {
      const px = x - 40 + i * 10, py = y - 8 + Math.sin(i * 0.9) * 5 + r() * 3;
      d += `M${f1(px - 2.5)} ${f1(py)}h5M${f1(px)} ${f1(py - 2.5)}v5`;
    }
    el("path", { d, stroke: INK, "stroke-width": 1 }, g);
  },
  den(g, x, y) {
    el("path", { d: `M${x - 9} ${y + 4} q9 -16 18 0 Z`, fill: PAPER, stroke: INK, "stroke-width": 1.1 }, g);
    el("path", { d: `M${x - 3.5} ${y + 4} q3.5 -7 7 0`, fill: INK }, g);
  },
  wharf(g, x, y) {
    el("path", { d: `M${x - 6} ${y - 4} h26 v6 h-26 Z`, fill: PAPER, stroke: INK, "stroke-width": 1 }, g);
    el("path", { d: `M${x} ${y + 2} v5 M${x + 8} ${y + 2} v5 M${x + 16} ${y + 2} v5`, stroke: INK, "stroke-width": 1 }, g);
    el("path", { d: `M${x + 30} ${y - 1} l4 -10 l4 10 Z M${x + 27} ${y} q7 5 14 0`, fill: PAPER, stroke: INK, "stroke-width": 0.9 }, g);
  },
  lighthouse(g, x, y) {
    el("path", { d: `M${x - 45} ${y - 30} L${x} ${y - 24} L${x - 45} ${y - 14} Z M${x + 45} ${y - 32} L${x} ${y - 24} L${x + 45} ${y - 16} Z`, fill: OX, opacity: 0.18 }, g);
    el("path", { d: `M${x - 5} ${y + 6} L${x - 3} ${y - 18} H${x + 3} L${x + 5} ${y + 6} Z`, fill: PAPER, stroke: INK, "stroke-width": 1.1 }, g);
    el("path", { d: `M${x - 4.4} ${y - 3} H${x + 4.4} M${x - 3.6} ${y - 11} H${x + 3.6}`, stroke: OX, "stroke-width": 2.4 }, g);
    el("path", { d: `M${x - 4} ${y - 18} V${y - 24} H${x + 4} V${y - 18} M${x - 5} ${y - 24} L${x} ${y - 29} L${x + 5} ${y - 24}`, fill: OX, stroke: INK, "stroke-width": 1 }, g);
  },
  wreck(g, x, y) {
    el("path", { d: `M${x - 20} ${y - 6} Q${x - 4} ${y + 6} ${x + 18} ${y - 2} L${x + 14} ${y + 4} Q${x - 4} ${y + 10} ${x - 17} ${y + 1} Z`, fill: PAPER, stroke: INK, "stroke-width": 1.1, transform: `rotate(-12 ${x} ${y})` }, g);
    el("path", { d: `M${x - 2} ${y} L${x + 6} ${y - 26} M${x + 1} ${y - 18} l12 3`, stroke: INK, "stroke-width": 1.2, fill: "none" }, g);
    el("path", { d: `M${x - 26} ${y + 9} q4 -3 8 0 t8 0 M${x + 14} ${y + 10} q4 -3 8 0 t8 0`, stroke: INK, "stroke-width": 0.8, fill: "none" }, g);
  },
  quay(g, x, y) {
    el("path", { d: `M${x + 6} ${y - 2} h9 v26 h-9 Z`, fill: PAPER, stroke: INK, "stroke-width": 1 }, g);
    el("use", { href: "#house", x: x - 10, y: y - 4 }, g);
    el("path", { d: `M${x + 22} ${y + 18} l4 -12 l4 12 Z M${x + 19} ${y + 19} q7 5 14 0`, fill: PAPER, stroke: INK, "stroke-width": 0.9 }, g);
  },
  snake(g, x, y) {
    // a striped garter snake, loafing in the sea
    const d = `M${x - 46} ${y + 4} C${x - 36} ${y - 14} ${x - 24} ${y - 14} ${x - 16} ${y + 2} S${x + 6} ${y + 18} ${x + 14} ${y + 2} S${x + 32} ${y - 14} ${x + 40} ${y - 2}`;
    el("path", { d, fill: "none", stroke: INK, "stroke-width": 7.5, "stroke-linecap": "round" }, g);
    el("path", { d, fill: "none", stroke: PAPER, "stroke-width": 5, "stroke-linecap": "round" }, g);
    el("path", { d, fill: "none", stroke: OX, "stroke-width": 1.4, "stroke-dasharray": "5 3" }, g);
    el("ellipse", { cx: x + 44, cy: y - 3, rx: 7, ry: 4.5, fill: PAPER, stroke: INK, "stroke-width": 1.2, transform: `rotate(-20 ${x + 44} ${y - 3})` }, g);
    el("circle", { cx: x + 46, cy: y - 5, r: 1.1, fill: INK }, g);
    el("path", { d: `M${x + 51} ${y - 6} l6 -2 m-6 2 l6 1`, stroke: OX, "stroke-width": 0.9 }, g);
    el("path", { d: `M${x - 70} ${y + 12} q4 -3 8 0 t8 0 M${x + 56} ${y + 12} q4 -3 8 0 t8 0`, stroke: INK, "stroke-width": 0.8, fill: "none" }, g);
  },
};

// ---------- compass rose ----------
function compass(cx, cy, R) {
  const g = el("g", { "aria-hidden": "true" }, world);
  el("circle", { cx, cy, r: R + 8, fill: PAPER, stroke: INK, "stroke-width": 1 }, g);
  el("circle", { cx, cy, r: R + 3, fill: "none", stroke: INK, "stroke-width": 0.6 }, g);
  let ticks = "";
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2, l = i % 8 === 0 ? 6 : 3;
    ticks += `M${f1(cx + Math.cos(a) * (R + 3))} ${f1(cy + Math.sin(a) * (R + 3))}L${f1(cx + Math.cos(a) * (R + 3 + l))} ${f1(cy + Math.sin(a) * (R + 3 + l))}`;
  }
  el("path", { d: ticks, stroke: INK, "stroke-width": 0.7 }, g);
  const point = (ang, len, w, fillL, fillR) => {
    const a = ang - Math.PI / 2;
    const tip = [cx + Math.cos(a) * len, cy + Math.sin(a) * len];
    const l = [cx + Math.cos(a - Math.PI / 2) * w, cy + Math.sin(a - Math.PI / 2) * w];
    const r = [cx + Math.cos(a + Math.PI / 2) * w, cy + Math.sin(a + Math.PI / 2) * w];
    el("path", { d: `M${cx} ${cy}L${f1(tip[0])} ${f1(tip[1])}L${f1(l[0])} ${f1(l[1])}Z`, fill: fillL, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
    el("path", { d: `M${cx} ${cy}L${f1(tip[0])} ${f1(tip[1])}L${f1(r[0])} ${f1(r[1])}Z`, fill: fillR, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
  };
  for (let i = 0; i < 8; i++) point(Math.PI / 4 + (i * Math.PI) / 2, R * 0.55, 5, PAPER, INK);
  for (let i = 0; i < 4; i++) point((i * Math.PI) / 2, R, 9, i === 0 ? OX : PAPER, i === 0 ? PAPER : INK);
  el("circle", { cx, cy, r: 3, fill: PAPER, stroke: INK, "stroke-width": 1 }, g);
  const n = el("text", { x: cx, y: cy - R - 16, "text-anchor": "middle", class: "t-region", style: "font-size:20px;letter-spacing:0" }, g);
  n.textContent = "N";
}

// ---------- border with scale ----------
function border() {
  const g = el("g", { "aria-hidden": "true", fill: "none", stroke: INK }, world);
  el("rect", { x: 18, y: 18, width: MW - 36, height: MH - 36, "stroke-width": 2.6 }, g);
  el("rect", { x: 26, y: 26, width: MW - 52, height: MH - 52, "stroke-width": 0.8 }, g);
  el("rect", { x: 38, y: 38, width: MW - 76, height: MH - 76, "stroke-width": 1.2 }, g);
  // checkered degree band between 26 and 38
  let d = "";
  const step = 50;
  for (let x = 38; x < MW - 38; x += step * 2) d += `M${x} 32H${Math.min(x + step, MW - 38)}M${x} ${MH - 32}H${Math.min(x + step, MW - 38)}`;
  for (let y = 38; y < MH - 38; y += step * 2) d += `M32 ${y}V${Math.min(y + step, MH - 38)}M${MW - 32} ${y}V${Math.min(y + step, MH - 38)}`;
  el("path", { d, "stroke-width": 12 }, g);
  for (const [x, y] of [[18, 18], [MW - 38, 18], [18, MH - 38], [MW - 38, MH - 38]]) el("rect", { x, y, width: 20, height: 20, fill: PAPER, "stroke-width": 1.4 }, g);
  // grid letters
  const lg = el("g", { class: "t-tiny", fill: INK, stroke: "none", "text-anchor": "middle" }, world);
  "ABCDEFGHIJ".split("").forEach((c, i) => {
    const t = el("text", { x: 38 + (i + 0.5) * ((MW - 76) / 10), y: 58, opacity: 0.6 }, lg);
    t.textContent = c;
  });
  for (let i = 0; i < 7; i++) {
    const t = el("text", { x: 54, y: 38 + (i + 0.5) * ((MH - 76) / 7) + 4, opacity: 0.6 }, lg);
    t.textContent = i + 1;
  }
}

// ---------- scale bar ----------
function scaleBar(cx, y) {
  const g = el("g", { "aria-hidden": "true" }, world);
  const seg = 60;
  for (let i = 0; i < 5; i++) el("rect", { x: cx - 150 + i * seg, y, width: seg, height: 7, fill: i % 2 ? PAPER : INK, stroke: INK, "stroke-width": 1 }, g);
  ["0", "100", "200", "300", "400", "500"].forEach((n, i) => {
    const t = el("text", { x: cx - 150 + i * seg, y: y + 22, "text-anchor": "middle", class: "t-tiny", style: "letter-spacing:0.05em" }, g);
    t.textContent = n;
  });
}

// ---------- cartouche ----------
function cartouche(x, y, w, h) {
  const g = el("g", {}, world);
  el("rect", { x: x - 6, y: y - 6, width: w + 12, height: h + 12, fill: PAPER, stroke: OX, "stroke-width": 1 }, g);
  el("rect", { x, y, width: w, height: h, fill: PAPER, stroke: OX, "stroke-width": 2.4 }, g);
  // corner curls
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    el("path", { d: `M${cx} ${cy + sy * 28} q${sx * 14} ${-sy * 2} ${sx * 16} ${-sy * 14} q${sx * 2} ${-sy * 12} ${sx * 12} ${-sy * 14} M${cx + sx * 8} ${cy + sy * 8} m${-sx * 3} 0 a3 3 0 1 0 ${sx * 6} 0 a3 3 0 1 0 ${-sx * 6} 0`, fill: "none", stroke: OX, "stroke-width": 1.2 }, g);
  }
  el("path", { d: `M${x + 40} ${y + 66} H${x + w - 40}`, stroke: OX, "stroke-width": 0.8 }, g);
  const sub = el("text", { x: x + w / 2, y: y + 86, "text-anchor": "middle", class: "t-tiny" }, g);
  sub.textContent = "BENRATKEY.COM";
  // copy slot drawn in the cartouche: Ben's motto goes here
  el("rect", { x: x + 26, y: y + 100, width: w - 52, height: 34, rx: 4, fill: "none", stroke: FOREST, "stroke-width": 1.2, "stroke-dasharray": "5 4", opacity: 0.75 }, g);
  const slot = el("text", { x: x + w / 2, y: y + 121, "text-anchor": "middle", style: "font-size:11.5px;fill:#6f7446;letter-spacing:0.04em" }, g);
  slot.innerHTML = `<tspan style="font-size:8.5px;letter-spacing:0.14em">COPY SLOT · </tspan>a motto for the map`;
}

border();
compass(1820, 175, 62);
scaleBar(1000, 1306);
cartouche(85, 1158, 370, 150);
for (const p of PLACES) if (p.g) GLYPHS[p.g](glyphG, p.x, p.y);

// ---------- labels as links ----------
const labelG = el("g", {}, world);
const links = [];
for (const p of PLACES) {
  const a = el("a", { href: "#" + p.id, class: "lbl", "data-id": p.id, role: "button", "aria-label": `${p.label}${p.label2 ? " " + p.label2 : ""}: ${p.kind}` }, labelG);
  const tf = `translate(${p.lx} ${p.ly})${p.rot ? ` rotate(${p.rot})` : ""}`;
  a.setAttribute("transform", tf);
  const hit = el("rect", { class: "hit" }, a);
  const tx = el("text", { "text-anchor": p.anchor || "middle", class: "t-" + p.t.replace(" ", " ") }, a);
  tx.setAttribute("class", p.t.split(" ").map((c, i) => (i === 0 ? "t-" + c : c)).join(" "));
  tx.textContent = p.label;
  if (p.label2) {
    tx.textContent = "";
    el("tspan", { x: 0, dy: 0 }, tx).textContent = p.label;
    el("tspan", { x: 0, dy: "1.2em" }, tx).textContent = p.label2;
  }
  const ul = el("path", { class: "ul", pathLength: 1 }, a);
  links.push({ p, a, tx, hit, ul });
}

function measureLabels() {
  for (const { tx, hit, ul } of links) {
    const b = tx.getBBox();
    const pad = 7;
    hit.setAttribute("x", f1(b.x - pad));
    hit.setAttribute("y", f1(b.y - pad));
    hit.setAttribute("width", f1(b.width + pad * 2));
    hit.setAttribute("height", f1(b.height + pad * 2));
    const y = b.y + b.height + 1.5;
    const x0 = b.x + 1, x1 = b.x + b.width - 1;
    const w = x1 - x0;
    // a slightly wavering engraved stroke
    ul.setAttribute("d", `M${f1(x0)} ${f1(y)} C${f1(x0 + w * 0.3)} ${f1(y - 1.6)} ${f1(x0 + w * 0.65)} ${f1(y + 1.8)} ${f1(x1)} ${f1(y - 0.4)}`);
  }
}

// paper stain and foxing above everything
const stainG = el("g", { "pointer-events": "none", style: "mix-blend-mode:multiply" }, world);
el("rect", { width: MW, height: MH, fill: "url(#stain)" }, stainG);
for (const [x, y, r] of [[1460, 260, 60], [380, 1240, 40], [1880, 1280, 70], [120, 140, 50], [980, 1060, 26]]) el("circle", { cx: x, cy: y, r, fill: "url(#fox)" }, stainG);

// ---------- camera ----------
const svg = document.getElementById("map");
const cam = { x: MW / 2, y: MH / 2, s: 1 };
let vw = 0, vh = 0, minS = 0.3, maxS = 4;
const isPhone = () => vw < 600;

function resize() {
  const r = svg.getBoundingClientRect();
  vw = r.width; vh = r.height;
  minS = Math.min(vw / (MW + 60), vh / (MH + 60));
  maxS = Math.max(3.2, minS * 6);
}
function clamp() {
  cam.s = Math.max(minS, Math.min(maxS, cam.s));
  const hw = vw / cam.s / 2, hh = vh / cam.s / 2, m = 40;
  cam.x = hw * 2 >= MW + m * 2 ? MW / 2 : Math.max(hw - m, Math.min(MW - hw + m, cam.x));
  cam.y = hh * 2 >= MH + m * 2 ? MH / 2 : Math.max(hh - m, Math.min(MH - hh + m, cam.y));
}
function apply() {
  clamp();
  const w = vw / cam.s, h = vh / cam.s;
  svg.setAttribute("viewBox", `${f1(cam.x - w / 2)} ${f1(cam.y - h / 2)} ${f1(w)} ${f1(h)}`);
  if (activeLink) placeCard();
}
const toMap = (sx, sy) => [cam.x + (sx - vw / 2) / cam.s, cam.y + (sy - vh / 2) / cam.s];

let anim = null;
function glide(tx, ty, ts, dur = 1100) {
  cancelAnimationFrame(anim);
  if (reduced) { cam.x = tx; cam.y = ty; cam.s = ts; apply(); return; }
  const fx = cam.x, fy = cam.y, fs = Math.log(cam.s), lt = Math.log(ts);
  const t0 = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const step = (now) => {
    const t = Math.min(1, (now - t0) / dur), e = ease(t);
    cam.x = fx + (tx - fx) * e; cam.y = fy + (ty - fy) * e; cam.s = Math.exp(fs + (lt - fs) * e);
    apply();
    if (t < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}
function zoomAt(sx, sy, factor) {
  const [mx, my] = toMap(sx, sy);
  const ns = Math.max(minS, Math.min(maxS, cam.s * factor));
  cam.x = mx - (sx - vw / 2) / ns; cam.y = my - (sy - vh / 2) / ns; cam.s = ns;
  apply();
}
const home = () => (isPhone() ? { x: 1075, y: 690, s: 0.72 } : { x: 1010, y: 700, s: Math.max(minS, Math.min(0.85, vw / 1700)) });
const wholeMap = () => glide(MW / 2, MH / 2, minS);

// ---------- pointer: drag, pinch, inertia ----------
const pointers = new Map();
let drag = null, pinch = null, moved = false, vel = [0, 0], lastT = 0, coast = null;
svg.addEventListener("pointerdown", (e) => {
  cancelAnimationFrame(anim); cancelAnimationFrame(coast);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 1) { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; moved = false; vel = [0, 0]; lastT = performance.now(); }
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: cam.s };
    moved = true;
    for (const id of pointers.keys()) try { svg.setPointerCapture(id); } catch {}
  }
  dismissHint();
});
svg.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2 && pinch) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const r = svg.getBoundingClientRect();
    const mx = (a[0] + b[0]) / 2 - r.left, my = (a[1] + b[1]) / 2 - r.top;
    const [wx, wy] = toMap(mx, my);
    cam.s = Math.max(minS, Math.min(maxS, (pinch.s * d) / pinch.d));
    cam.x = wx - (mx - vw / 2) / cam.s; cam.y = wy - (my - vh / 2) / cam.s;
    // pan with midpoint
    if (pinch.mx !== undefined) { cam.x -= (mx - pinch.mx) / cam.s; cam.y -= (my - pinch.my) / cam.s; }
    pinch.mx = mx; pinch.my = my;
    apply();
    return;
  }
  if (!drag) return;
  if (!moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) {
    moved = true;
    svg.classList.add("dragging");
    try { svg.setPointerCapture(e.pointerId); } catch {}
  }
  if (moved) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const now = performance.now(), dt = Math.max(1, now - lastT);
    vel = [0.8 * (dx / dt) + 0.2 * vel[0], 0.8 * (dy / dt) + 0.2 * vel[1]];
    lastT = now;
    cam.x -= dx / cam.s; cam.y -= dy / cam.s;
    apply();
  }
  drag.x = e.clientX; drag.y = e.clientY;
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (pointers.size === 1) { const [p] = pointers.values(); drag = { x: p[0], y: p[1], sx: p[0], sy: p[1] }; vel = [0, 0]; return; }
  if (pointers.size === 0) {
    svg.classList.remove("dragging");
    if (drag && moved && !reduced && performance.now() - lastT < 80) {
      let [vx, vy] = vel;
      const step = () => {
        vx *= 0.93; vy *= 0.93;
        cam.x -= (vx * 16) / cam.s; cam.y -= (vy * 16) / cam.s; apply();
        if (Math.hypot(vx, vy) > 0.02) coast = requestAnimationFrame(step);
      };
      coast = requestAnimationFrame(step);
    }
    drag = null;
  }
}
svg.addEventListener("pointerup", endPointer);
svg.addEventListener("pointercancel", endPointer);
// a drag must never count as a tap on a label
svg.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
svg.addEventListener("wheel", (e) => {
  e.preventDefault();
  cancelAnimationFrame(anim); cancelAnimationFrame(coast);
  const r = svg.getBoundingClientRect();
  const k = e.ctrlKey ? 0.01 : 0.0016;
  zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * k));
  dismissHint();
}, { passive: false });

// ---------- controls ----------
document.getElementById("zoomIn").onclick = () => glide(cam.x, cam.y, Math.min(maxS, cam.s * 1.6), 500);
document.getElementById("zoomOut").onclick = () => glide(cam.x, cam.y, Math.max(minS, cam.s / 1.6), 500);
document.getElementById("whole").onclick = () => { closeCard(); wholeMap(); };
addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest(".card") && e.key !== "Escape") return;
  const k = e.key, pan = 90 / cam.s;
  if (k === "Escape") { if (!card.hidden) { closeCard(true); } return; }
  if (k === "+" || k === "=") glide(cam.x, cam.y, Math.min(maxS, cam.s * 1.4), 400);
  else if (k === "-" || k === "_") glide(cam.x, cam.y, Math.max(minS, cam.s / 1.4), 400);
  else if (k === "0") wholeMap();
  else if (k.startsWith("Arrow")) {
    e.preventDefault();
    const dx = k === "ArrowLeft" ? -pan : k === "ArrowRight" ? pan : 0;
    const dy = k === "ArrowUp" ? -pan : k === "ArrowDown" ? pan : 0;
    glide(cam.x + dx, cam.y + dy, cam.s, 350);
  }
});

// ---------- place card ----------
const card = document.getElementById("card");
const $ = (id) => document.getElementById(id);
const cardEls = { kind: $("cardKind"), name: $("cardName"), what: $("cardWhat"), slot: $("cardSlot"), go: $("cardGo") };
let activeLink = null;
function openCard(link, fromKeyboard) {
  const { p, a } = link;
  if (activeLink) activeLink.a.classList.remove("active");
  activeLink = link;
  a.classList.add("active");
  cardEls.kind.textContent = p.kind;
  cardEls.name.textContent = p.label2 ? `${p.label} ${p.label2}` : p.label.replace(/^THE /, "The ").replace(/^([A-Z’' ]+)$/, (m) => m.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()));
  cardEls.what.textContent = p.what;
  cardEls.slot.textContent = p.slot;
  cardEls.go.textContent = `${p.go} →`;
  cardEls.go.href = "#" + p.id;
  card.hidden = false;
  // bring the place into view, leaving room for the card
  const [px, py] = [p.lx, p.ly];
  const targetS = Math.max(cam.s, isPhone() ? 1 : 0.9);
  const offY = isPhone() ? (vh * 0.18) / targetS : 0;
  glide(px, py + offY, targetS, 900);
  placeCard();
  requestAnimationFrame(() => card.classList.add("open"));
  if (fromKeyboard) cardEls.go.focus({ preventScroll: true });
}
function placeCard() {
  if (card.hidden || !activeLink || isPhone()) return;
  // desktop: the card rides beside its place, flipping sides near the right edge
  const p = activeLink.p;
  const sx = (p.lx - cam.x) * cam.s + vw / 2, sy = (p.ly - cam.y) * cam.s + vh / 2;
  const cw = card.offsetWidth, ch = card.offsetHeight;
  const half = (activeLink.tx.getBBox().width * cam.s) / 2;
  let left = sx + half + 28;
  if (left + cw > vw - 16) left = sx - half - 28 - cw;
  card.style.left = Math.round(Math.max(12, left)) + "px";
  card.style.top = Math.round(Math.max(16, Math.min(vh - ch - 80, sy - ch / 2))) + "px";
}
function closeCard(restoreFocus) {
  if (card.hidden) return;
  card.classList.remove("open");
  const link = activeLink;
  if (activeLink) activeLink.a.classList.remove("active");
  activeLink = null;
  setTimeout(() => { if (!activeLink) card.hidden = true; }, reduced ? 0 : 260);
  if (restoreFocus && link) link.a.focus({ preventScroll: true });
}
document.getElementById("cardClose").onclick = () => closeCard(true);
cardEls.go.addEventListener("click", (e) => e.preventDefault());

for (const link of links) {
  link.a.addEventListener("click", (e) => {
    e.preventDefault();
    if (link.p.id === "title") { closeCard(); const h = home(); glide(h.x, h.y, h.s); }
    openCard(link, e.detail === 0);
  });
  link.a.addEventListener("keydown", (e) => { if (e.key === " ") { e.preventDefault(); openCard(link, true); } });
  // keyboard focus: glide the label into view if it is off screen or near the edge
  link.a.addEventListener("focus", () => {
    const r = link.a.getBoundingClientRect();
    const m = 80;
    if (r.left < m || r.right > vw - m || r.top < m || r.bottom > vh - 90) glide(link.p.lx, link.p.ly, cam.s, 600);
  });
}
// tapping a glyph opens its place
glyphG.style.cursor = "pointer";
glyphG.addEventListener("click", (e) => {
  const [mx, my] = toMap(e.clientX - svg.getBoundingClientRect().left, e.clientY - svg.getBoundingClientRect().top);
  let best = null, bd = 40;
  for (const l of links) if (l.p.g) { const d = Math.hypot(l.p.x - mx, l.p.y - my); if (d < bd) { bd = d; best = l; } }
  if (best) openCard(best, false);
});
// tap on empty map closes the card
svg.addEventListener("click", (e) => { if (!e.target.closest(".lbl") && !e.target.closest("#" + glyphG.id)) closeCard(); });
glyphG.id = "placeGlyphs";

// ---------- hint ----------
const hint = document.getElementById("hint");
let hintGone = false;
function dismissHint() { if (!hintGone) { hintGone = true; setTimeout(() => hint.classList.add("gone"), 1200); } }
setTimeout(dismissHint, 7000);

// ---------- boot ----------
resize();
Object.assign(cam, home());
apply();
addEventListener("resize", () => { resize(); apply(); placeCard(); });
Promise.all([document.fonts.load('500 16px "Space Grotesk"'), document.fonts.load('300 16px "Space Grotesk"'), document.fonts.ready]).then(measureLabels, measureLabels);
