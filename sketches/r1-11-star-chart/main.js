// r1-11 Star chart: a die-cut planisphere. Canvas 2D, no libraries.
// Disc coordinates: angle phi in degrees (0 = +x, clockwise on screen), r as a fraction of disc radius R.

const DEG = Math.PI / 180;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const C = {
  sky: "#0c120d", sky2: "#111a12", cream: "#ece3cc", sage: "#8c9a78", lamp: "#e8963c",
  ink: "#2f3b26", card: "#26311f", cardDark: "#1c2518",
};

// ---------- content ----------
const CONSTS = [
  { id: "games", name: "Games", phi: 0, lp: 8 },
  { id: "ai", name: "AI", phi: 72, lp: 76 },
  { id: "tools", name: "Tools", phi: 144, lp: 146 },
  { id: "writing", name: "Writing", phi: 224, lp: 218 },
  { id: "home", name: "Home", phi: 300, lp: 291 },
];
// kind: project | section | page | post | figure (unnamed figure star)
// project magnitude: public + live brightest, private tools dimmer. post magnitude: newer = brighter.
const STARS = [
  { id: "mosswick", c: "games", name: "Mosswick", kind: "project", phi: -20, r: 0.58, mag: 0.6 },
  { id: "hard17", c: "games", name: "Hard 17", kind: "project", phi: 14, r: 0.7, mag: 0.8 },
  { id: "unciv", c: "games", name: "Unciv controller support", kind: "project", phi: 24, r: 0.4, mag: 1.9 },
  { id: "p02", c: "games", name: "Weekly round up #02: Games and emulation", kind: "post", date: "Jun 11, 2026", phi: -3, r: 0.3, mag: 3.1 },
  { id: "g5", c: "games", kind: "figure", phi: -27, r: 0.34, mag: 4.2 },

  { id: "agent", c: "ai", name: "Personal AI agent", kind: "project", phi: 58, r: 0.64, mag: 1.4 },
  { id: "timetravel", c: "ai", name: "Time Travel", kind: "project", phi: 86, r: 0.5, mag: 1.5 },
  { id: "p03", c: "ai", name: "Weekly round up #03: AI and tech", kind: "post", date: "Jun 24, 2026", phi: 66, r: 0.3, mag: 3.0 },
  { id: "a4", c: "ai", kind: "figure", phi: 96, r: 0.72, mag: 3.9 },

  { id: "memex", c: "tools", name: "Memex", kind: "project", phi: 124, r: 0.6, mag: 0.7 },
  { id: "monoco", c: "tools", name: "Monoco", kind: "project", phi: 152, r: 0.7, mag: 1.2 },
  { id: "lumiere", c: "tools", name: "Lumiere", kind: "project", phi: 166, r: 0.45, mag: 1.4 },
  { id: "flight", c: "tools", name: "Flight award tracker", kind: "project", phi: 134, r: 0.32, mag: 2.0 },

  { id: "whgw", c: "writing", name: "What Hath God Wrought", kind: "section", phi: 224, r: 0.54, mag: 1.0 },
  { id: "p01", c: "writing", name: "Weekly round up #01: Personal updates from Oregon", kind: "post", date: "May 27, 2026", phi: 204, r: 0.7, mag: 3.1 },
  { id: "books", c: "writing", name: "books I read in 2023", kind: "post", date: "Jan 17, 2024", phi: 246, r: 0.7, mag: 3.4 },
  { id: "advice", c: "writing", name: "advice to my past self", kind: "post", date: "Jul 13, 2023", phi: 258, r: 0.48, mag: 3.6 },
  { id: "philly", c: "writing", name: "Philadelphia and Vibecamp", kind: "post", date: "Jun 12, 2023", phi: 238, r: 0.32, mag: 3.7 },
  { id: "letter", c: "writing", name: "an open letter to jesus christ", kind: "post", date: "Jan 30, 2022", phi: 210, r: 0.36, mag: 4.0 },
  { id: "deepfates", c: "writing", name: "worldview interview with deepfates", kind: "post", date: "Dec 15, 2021", phi: 190, r: 0.52, mag: 4.2 },
  { id: "beast", c: "writing", name: "worldview interview with BEAST", kind: "post", date: "Oct 30, 2021", phi: 188, r: 0.27, mag: 4.3 },

  { id: "guestbook", c: "home", name: "Guestbook", kind: "page", phi: 284, r: 0.55, mag: 2.2 },
  { id: "about", c: "home", name: "About", kind: "page", phi: 302, r: 0.66, mag: 2.1 },
  { id: "contact", c: "home", name: "Contact", kind: "page", phi: 320, r: 0.54, mag: 2.4 },
  { id: "friends", c: "home", name: "Friends", kind: "page", phi: 302, r: 0.4, mag: 2.6 },
  { id: "colophon", c: "home", name: "Colophon", kind: "page", phi: 286, r: 0.74, mag: 2.9 },
];
const LINES = [
  ["unciv", "hard17"], ["hard17", "mosswick"], ["mosswick", "g5"], ["g5", "p02"], ["p02", "unciv"],
  ["agent", "timetravel"], ["timetravel", "p03"], ["p03", "agent"], ["timetravel", "a4"],
  ["flight", "memex"], ["memex", "monoco"], ["monoco", "lumiere"], ["lumiere", "flight"],
  ["whgw", "p01"], ["whgw", "books"], ["books", "advice"], ["advice", "philly"], ["philly", "whgw"],
  ["whgw", "letter"], ["letter", "deepfates"], ["letter", "beast"],
  ["guestbook", "about"], ["about", "contact"], ["contact", "friends"], ["friends", "guestbook"], ["guestbook", "colophon"],
];
const byId = Object.fromEntries(STARS.map((s) => [s.id, s]));
const constById = Object.fromEntries(CONSTS.map((c) => [c.id, c]));

// ---------- deterministic randomness ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- geometry (fractions of R) ----------
const COVER = 0.86;                       // overlay radius; date band between COVER and 1
const WIN = { cy: 0.1, rx: 0.78, ry: 0.7 }; // die-cut window ellipse (horizon)
const LABEL_R = 0.2;                      // constellation names curve around the rivet

// time scales: theta increases => later. Hours clockwise on holder, midnight at bottom.
const DAY_DEG = 360 / 365.25;
const dateAngle = (d) => -d * DAY_DEG;   // disc coords; Jan 1 at 0
const hourAngle = (h) => 90 + h * 15;    // screen coords
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MSTART = MDAYS.reduce((a, d, i) => (a.push(i ? a[i - 1] + MDAYS[i - 1] : 0), a), []);

const today = new Date();
const d0 = MSTART[today.getMonth()] + today.getDate() - 1;

// ---------- state ----------
const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
let S = 400, R = 160, cx = 200, cy = 200, dpr = 1;
let discBmp = null, overlayBmp = null;
let theta = 0, vel = 0, glide = null;
let selected = null, focus = null;
let dirty = true;

// background starfield (disc coords), deterministic
const rnd = mulberry32(1117);
const BG = [], TWINKLE = [];
for (let i = 0; i < 620; i++) {
  const r = Math.sqrt(rnd()) * COVER, phi = rnd() * 360;
  const m = Math.pow(rnd(), 2.6);           // mostly faint
  const star = { r, phi, size: 0.35 + m * 1.25, a: 0.25 + m * 0.6, warm: rnd() < 0.18 };
  if (i % 11 === 0) { star.tw = rnd() * 6.28; star.sp = 0.6 + rnd() * 1.4; TWINKLE.push(star); }
  else BG.push(star);
}

function nowTheta() {
  const t = new Date();
  return hourAngle(t.getHours() + t.getMinutes() / 60) - dateAngle(d0);
}
theta = nowTheta();

// ---------- sizing ----------
function resize() {
  const box = canvas.parentElement.getBoundingClientRect();
  S = Math.round(box.width);
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(S * dpr);
  canvas.height = Math.round(S * dpr);
  R = S * 0.415; cx = S / 2; cy = S / 2;
  discBmp = buildDisc();
  overlayBmp = buildOverlay();
  dirty = true;
}
new ResizeObserver(resize).observe(canvas.parentElement);

function offscreen(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [c, g];
}

function noisePattern(g, seed, alpha) {
  const n = document.createElement("canvas");
  n.width = n.height = 160;
  const nc = n.getContext("2d");
  const img = nc.createImageData(160, 160);
  const r = mulberry32(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = r() * 255 * alpha;
  }
  nc.putImageData(img, 0, 0);
  // a few fibres
  nc.lineWidth = 0.6;
  for (let i = 0; i < 26; i++) {
    nc.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)";
    const x = r() * 160, y = r() * 160, a = r() * 6.28, l = 6 + r() * 14;
    nc.beginPath(); nc.moveTo(x, y);
    nc.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    nc.stroke();
  }
  return g.createPattern(n, "repeat");
}

// text that curves along a circle; centered at screen angle `mid` (deg), readable either side
function arcText(g, text, radius, mid, { spacing = 1.2, flipBottom = true } = {}) {
  const chars = [...text];
  const widths = chars.map((ch) => g.measureText(ch).width * spacing);
  const total = widths.reduce((a, b) => a + b, 0);
  const m = ((mid % 360) + 360) % 360;
  const bottom = flipBottom && m > 0 && m < 180;
  const dir = bottom ? -1 : 1;
  let a = mid * DEG - (dir * total) / 2 / radius;
  g.textAlign = "center"; g.textBaseline = bottom ? "top" : "bottom";
  for (let i = 0; i < chars.length; i++) {
    const w = widths[i];
    a += (dir * w) / 2 / radius;
    g.save();
    g.translate(Math.cos(a) * radius, Math.sin(a) * radius);
    g.rotate(bottom ? a - Math.PI / 2 : a + Math.PI / 2);
    g.fillText(chars[i], 0, 0);
    g.restore();
    a += (dir * w) / 2 / radius;
  }
}

// ---------- the star disc (rotates) ----------
function buildDisc() {
  const [c, g] = offscreen(2 * R, 2 * R);
  g.translate(R, R);
  // date band (cream card)
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = C.cream; g.fill();
  g.save(); g.globalCompositeOperation = "source-atop";
  g.fillStyle = noisePattern(g, 7, 0.09); g.fillRect(-R, -R, 2 * R, 2 * R);
  g.restore();
  // sky
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, R * COVER);
  grad.addColorStop(0, C.sky2); grad.addColorStop(1, C.sky);
  g.beginPath(); g.arc(0, 0, R * (COVER + 0.004), 0, 7); g.fillStyle = grad; g.fill();
  g.save(); g.clip();
  // milky way: soft deterministic band
  const mr = mulberry32(42);
  for (let i = 0; i < 260; i++) {
    const t = mr() * 6.28;
    const rr = R * (0.72 + (mr() - 0.5) * 0.18);
    const x = R * 0.34 + Math.cos(t) * rr, y = -R * 0.12 + Math.sin(t) * rr;
    const rad = R * (0.04 + mr() * 0.09);
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(206,212,184,0.045)"); rg.addColorStop(1, "rgba(206,212,184,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // graticule
  g.strokeStyle = C.sage; g.lineWidth = 0.7;
  g.globalAlpha = 0.2;
  for (const f of [0.2, 0.4, 0.6, 0.8]) { g.beginPath(); g.arc(0, 0, R * f, 0, 7); g.stroke(); }
  g.globalAlpha = 0.11;
  for (let i = 0; i < 24; i++) {
    const a = i * 15 * DEG;
    g.beginPath(); g.moveTo(Math.cos(a) * R * 0.1, Math.sin(a) * R * 0.1);
    g.lineTo(Math.cos(a) * R * COVER, Math.sin(a) * R * COVER); g.stroke();
  }
  // ecliptic, dashed
  g.globalAlpha = 0.3; g.setLineDash([3, 4]);
  g.beginPath(); g.arc(R * 0.05, R * 0.14, R * 0.56, 0, 7); g.stroke();
  g.setLineDash([]); g.globalAlpha = 1;
  // RA hour numerals near the rim of the sky, tiny
  g.fillStyle = C.sage; g.globalAlpha = 0.45;
  g.font = `500 ${Math.max(7, R * 0.038)}px ${getFont()}`;
  for (let i = 0; i < 24; i += 2) {
    const a = i * 15 * DEG;
    g.save(); g.translate(Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.82); g.rotate(a + Math.PI / 2);
    g.textAlign = "center"; g.fillText(i + "h", 0, 0); g.restore();
  }
  g.globalAlpha = 1;
  // background stars
  for (const s of BG) {
    const a = s.phi * DEG;
    g.beginPath();
    g.arc(Math.cos(a) * s.r * R, Math.sin(a) * s.r * R, s.size * (R / 200), 0, 7);
    g.fillStyle = s.warm ? `rgba(240,210,170,${s.a})` : `rgba(236,227,204,${s.a})`;
    g.fill();
  }
  g.restore();
  // date band ticks (ink on cream)
  g.strokeStyle = C.ink; g.fillStyle = C.ink;
  g.beginPath(); g.arc(0, 0, R * COVER, 0, 7); g.lineWidth = 1; g.stroke();
  for (let d = 0; d < 365; d++) {
    const a = dateAngle(d) * DEG;
    const isMonth = MSTART.includes(d);
    const dom = d - MSTART[MSTART.filter((m) => m <= d).length - 1];
    const len = isMonth ? 0.075 : dom % 5 === 4 ? 0.035 : 0.018;
    g.lineWidth = isMonth ? 1.1 : 0.6;
    g.beginPath();
    g.moveTo(Math.cos(a) * R * 0.995, Math.sin(a) * R * 0.995);
    g.lineTo(Math.cos(a) * R * (0.995 - len), Math.sin(a) * R * (0.995 - len));
    g.stroke();
  }
  return c;
}

function getFont() { return getComputedStyle(document.body).fontFamily || "sans-serif"; }

// ---------- the printed holder + overlay (static) ----------
function holderPath(g, m) {
  const r = S * 0.05;
  g.beginPath();
  g.roundRect(m, m, S - 2 * m, S - 2 * m, r);
  g.moveTo(cx + R, cy); g.arc(cx, cy, R, 0, Math.PI * 2);
  g.moveTo(cx + R * COVER, cy); g.arc(cx, cy, R * COVER, 0, Math.PI * 2);
  g.moveTo(cx + R * WIN.rx, cy + R * WIN.cy);
  g.ellipse(cx, cy + R * WIN.cy, R * WIN.rx, R * WIN.ry, 0, 0, Math.PI * 2);
}

function buildOverlay() {
  const m = S * 0.018;
  const font = getFont();
  const f = S / 412;
  // layer: card body with paper texture
  const [lay, lg] = offscreen(S, S);
  holderPath(lg, m);
  const bodyGrad = lg.createLinearGradient(0, 0, S * 0.4, S);
  bodyGrad.addColorStop(0, "#2b3724"); bodyGrad.addColorStop(1, "#1f291b");
  lg.fillStyle = bodyGrad; lg.fill("evenodd");
  lg.save(); lg.globalCompositeOperation = "source-atop";
  lg.fillStyle = noisePattern(lg, 3, 0.12); lg.fillRect(0, 0, S, S);
  lg.restore();

  const [c, g] = offscreen(S, S);
  // cast shadow onto the disc and the page
  g.save();
  g.shadowColor = "rgba(0,0,0,0.65)"; g.shadowBlur = S * 0.018; g.shadowOffsetY = S * 0.006;
  g.drawImage(lay, 0, 0, S, S);
  g.restore();
  g.drawImage(lay, 0, 0, S, S);

  // die-cut edges: a faint light bevel
  g.lineWidth = 1;
  g.strokeStyle = "rgba(236,227,204,0.16)";
  g.beginPath(); g.arc(cx, cy, R + 0.5, 0, 7); g.stroke();
  g.beginPath(); g.arc(cx, cy, R * COVER - 0.5, 0, 7); g.stroke();
  g.strokeStyle = "rgba(236,227,204,0.3)";
  g.beginPath(); g.ellipse(cx, cy + R * WIN.cy, R * WIN.rx + 0.5, R * WIN.ry + 0.5, 0, 0, 7); g.stroke();

  g.save(); g.translate(cx, cy);
  // hour scale on the holder rim
  const rOut = S * 0.485, rIn = R + 2;
  g.strokeStyle = C.sage; g.globalAlpha = 0.6;
  g.beginPath(); g.arc(0, 0, rIn + S * 0.016, 0, 7); g.lineWidth = 0.7; g.stroke();
  g.globalAlpha = 1;
  for (let q = 0; q < 96; q++) {
    const h = q / 4, a = hourAngle(h) * DEG;
    const full = q % 4 === 0, half = q % 2 === 0;
    const len = full ? S * 0.016 : half ? S * 0.01 : S * 0.005;
    const night = h >= 18 || h < 6;
    g.strokeStyle = night ? C.cream : C.sage; g.lineWidth = full ? 1.1 : 0.6;
    g.globalAlpha = night ? 0.85 : 0.5;
    g.beginPath(); g.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    g.lineTo(Math.cos(a) * (rIn + len), Math.sin(a) * (rIn + len)); g.stroke();
  }
  g.globalAlpha = 1;
  const hourLabel = (h) => (h === 0 ? "MIDNIGHT" : h === 12 ? "NOON" : h === 6 ? "6 AM" : h === 18 ? "6 PM" : String(h % 12));
  for (let h = 0; h < 24; h++) {
    const night = h >= 18 || h < 6;
    g.fillStyle = night ? C.cream : C.sage;
    g.globalAlpha = night ? 0.95 : 0.6;
    g.font = `${night ? 600 : 400} ${Math.max(7.5, 8.6 * f)}px ${font}`;
    arcText(g, hourLabel(h), rIn + S * 0.027, hourAngle(h), { spacing: hourLabel(h).length > 2 ? 1.25 : 1 });
  }
  g.globalAlpha = 1;

  // printed title on the cover's upper crescent
  g.fillStyle = C.cream; g.globalAlpha = 0.9;
  g.font = `600 ${Math.max(8, 10.5 * f)}px ${font}`;
  arcText(g, "BEN RATKEY · STAR FINDER", R * 0.735, 270, { spacing: 1.45 });
  // compass + horizon prints along the window edge
  g.globalAlpha = 0.7;
  g.font = `500 ${Math.max(6.5, 7.5 * f)}px ${font}`;
  arcText(g, "HORIZON", R * 0.835, 130, { spacing: 1.6 });
  arcText(g, "HORIZON", R * 0.835, 50, { spacing: 1.6 });
  g.globalAlpha = 1;
  g.restore();

  // corner prints
  g.fillStyle = C.sage; g.globalAlpha = 0.75;
  g.font = `500 ${Math.max(7, 8 * f)}px ${font}`;
  const k = S * 0.055;
  g.textBaseline = "top"; g.textAlign = "left"; g.fillText("No. 01", k, k);
  g.textAlign = "right"; g.fillText("LAT 45° N", S - k, k);
  g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillText("benratkey.com", k, S - k);
  g.textAlign = "right"; g.fillText("ROTATE DATE TO HOUR", S - k, S - k);
  g.globalAlpha = 1;

  // rivet
  const rv = S * 0.026;
  g.save(); g.translate(cx, cy);
  g.shadowColor = "rgba(0,0,0,0.7)"; g.shadowBlur = 5; g.shadowOffsetY = 2;
  const mg = g.createRadialGradient(-rv * 0.35, -rv * 0.4, rv * 0.1, 0, 0, rv);
  mg.addColorStop(0, "#f2ead2"); mg.addColorStop(0.45, "#b9b196"); mg.addColorStop(1, "#5b5a48");
  g.beginPath(); g.arc(0, 0, rv, 0, 7); g.fillStyle = mg; g.fill();
  g.shadowColor = "transparent";
  g.strokeStyle = "rgba(30,35,25,0.6)"; g.lineWidth = 1;
  g.beginPath(); g.arc(0, 0, rv * 0.62, 0, 7); g.stroke();
  g.beginPath(); g.arc(0, 0, rv * 0.2, 0, 7); g.fillStyle = "#2a2f24"; g.fill();
  g.restore();
  return c;
}

// ---------- per-frame drawing ----------
function starPos(s) {
  const a = (s.phi + theta) * DEG;
  return [cx + Math.cos(a) * s.r * R, cy + Math.sin(a) * s.r * R];
}
function starSize(s) { return Math.max(1.1, (4.4 - 0.95 * s.mag)) * (R / 170); }
function inWindow(x, y, pad = 0) {
  const dx = (x - cx) / (R * WIN.rx - pad), dy = (y - cy - R * WIN.cy) / (R * WIN.ry - pad);
  return dx * dx + dy * dy < 1;
}

function draw(t) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, S, S);
  const f = S / 412;
  const font = getFont();

  // rotating disc bitmap + twinklers
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(theta * DEG);
  ctx.drawImage(discBmp, -R, -R, 2 * R, 2 * R);
  for (const s of TWINKLE) {
    const a = s.phi * DEG;
    const tw = reduced ? 0.6 : 0.5 + 0.45 * Math.sin(t * 0.001 * s.sp + s.tw);
    ctx.globalAlpha = Math.max(0.05, s.a * tw + 0.15);
    ctx.fillStyle = C.cream;
    ctx.beginPath(); ctx.arc(Math.cos(a) * s.r * R, Math.sin(a) * s.r * R, s.size * (R / 200) * 1.1, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // month names on the date band (flip to stay readable), and today's mark
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = C.ink;
  ctx.font = `600 ${Math.max(7.5, 8.8 * f)}px ${font}`;
  for (let i = 0; i < 12; i++) {
    const mid = dateAngle(MSTART[i] + MDAYS[i] / 2) + theta;
    arcText(ctx, MONTHS[i].toUpperCase(), R * 0.935, mid, { spacing: 1.25 });
  }
  const ta = (dateAngle(d0) + theta) * DEG;
  ctx.fillStyle = C.lamp;
  ctx.save(); ctx.rotate(ta);
  ctx.beginPath(); ctx.moveTo(R * 0.995, 0); ctx.lineTo(R * 0.93, -3.2 * f); ctx.lineTo(R * 0.93, 3.2 * f); ctx.closePath(); ctx.fill();
  ctx.restore();
  // constellation names curving around the rivet
  ctx.font = `600 ${Math.max(7, 8 * f)}px ${font}`;
  for (const c of CONSTS) {
    ctx.fillStyle = focus === c.id ? C.cream : C.sage;
    ctx.globalAlpha = focus === c.id ? 1 : 0.75;
    arcText(ctx, c.name.toUpperCase(), R * LABEL_R, c.lp + theta, { spacing: 1.5 });
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // constellation lines (gapped at stars)
  for (const [a, b] of LINES) {
    const A = byId[a], B = byId[b];
    const on = focus === A.c;
    const [x1, y1] = starPos(A), [x2, y2] = starPos(B);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    const g1 = starSize(A) + 4, g2 = starSize(B) + 4;
    if (L < g1 + g2) continue;
    ctx.strokeStyle = on ? C.cream : C.sage;
    ctx.globalAlpha = on ? 0.8 : 0.5;
    ctx.lineWidth = on ? 1.3 : 0.9;
    ctx.beginPath();
    ctx.moveTo(x1 + (dx / L) * g1, y1 + (dy / L) * g1);
    ctx.lineTo(x2 - (dx / L) * g2, y2 - (dy / L) * g2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // named stars
  const fs = Math.min(15, Math.max(9, 10.2 * f));
  for (const s of STARS) {
    const [x, y] = starPos(s);
    const sz = starSize(s);
    const sel = selected === s.id;
    const halo = sz * (s.mag < 2 ? 4 : 2.6);
    const hg = ctx.createRadialGradient(x, y, 0, x, y, halo);
    const hc = sel ? "232,150,60" : "236,227,204";
    hg.addColorStop(0, `rgba(${hc},${sel ? 0.5 : s.mag < 2 ? 0.28 : 0.14})`);
    hg.addColorStop(1, `rgba(${hc},0)`);
    ctx.fillStyle = hg; ctx.fillRect(x - halo, y - halo, halo * 2, halo * 2);
    ctx.fillStyle = sel ? "#fff4e0" : C.cream;
    ctx.globalAlpha = s.kind === "post" ? 0.85 : 1;
    ctx.beginPath(); ctx.arc(x, y, sz, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    if (s.mag < 2) { // printed 4-point glint on bright stars
      ctx.strokeStyle = sel ? C.lamp : "rgba(236,227,204,0.55)"; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x - sz * 3, y); ctx.lineTo(x + sz * 3, y);
      ctx.moveTo(x, y - sz * 3); ctx.lineTo(x, y + sz * 3); ctx.stroke();
    }
    // label
    if (sel) { // lamp-orange ring, slow breathing
      const p = reduced ? 0 : Math.sin(t * 0.0022) * 0.5 + 0.5;
      ctx.strokeStyle = C.lamp; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y, sz + 7 * f + p * 2, 0, 7); ctx.stroke();
      ctx.globalAlpha = 0.35 + 0.25 * (1 - p); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(x, y, sz + 12 * f + p * 3, 0, 7); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  drawLabels(fs, f, font);

  // the printed holder over everything
  ctx.drawImage(overlayBmp, 0, 0, S, S);
}
// Greedy label placement: selected first, then brightest. Each label tries right, left, above, below
// and is dropped (posts, pages) if every slot overlaps another label, the rivet hub or the window edge.
function drawLabels(fs, f, font) {
  const placed = [];
  let hubR = 0;
  const hits = (r, ignoreDots = false) => {
    for (const q of placed) if ((!ignoreDots || !q.star) && r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y) return true;
    const nx = Math.max(r.x, Math.min(cx, r.x + r.w)), ny = Math.max(r.y, Math.min(cy, r.y + r.h));
    return Math.hypot(nx - cx, ny - cy) < hubR;
  };
  const inside = (r) => inWindow(r.x, r.y, 2) && inWindow(r.x + r.w, r.y, 2) && inWindow(r.x, r.y + r.h, 2) && inWindow(r.x + r.w, r.y + r.h, 2);
  // star dots are obstacles too
  for (const s of STARS) { const [x, y] = starPos(s); const z = starSize(s) + 2; placed.push({ x: x - z, y: y - z, w: 2 * z, h: 2 * z, star: s.id }); }
  const list = STARS.filter((s) => s.name && (s.kind !== "post" || focus === s.c || selected === s.id))
    .map((s) => ({ s, pri: selected === s.id ? -10 : s.mag - (focus === s.c ? 6 : 0) }))
    .sort((a, b) => a.pri - b.pri);
  for (const { s } of list) {
    const sel = selected === s.id, post = s.kind === "post";
    hubR = R * (sel ? 0.12 : 0.235);
    const [x, y] = starPos(s);
    if (!inWindow(x, y, -6)) continue;
    const size = post ? fs * 0.86 : fs;
    ctx.font = `${s.kind === "project" || s.kind === "section" ? 600 : 400} ${size}px ${font}`;
    let label = s.name;
    if (post && !sel && label.length > 26) label = label.slice(0, 24) + "…";
    const w = ctx.measureText(label).width, h = size * 1.15, gap = starSize(s) + 4 * f + (sel ? 9 * f : 0);
    const cands = [
      { x: x + gap, y: y - h / 2 }, { x: x - gap - w, y: y - h / 2 },
      { x: x - w / 2, y: y - gap - h }, { x: x - w / 2, y: y + gap },
      { x: x + gap * 0.7, y: y - gap * 0.7 - h }, { x: x - gap * 0.7 - w, y: y - gap * 0.7 - h },
      { x: x + gap * 0.7, y: y + gap * 0.7 }, { x: x - gap * 0.7 - w, y: y + gap * 0.7 },
    ].map((r) => ({ ...r, w, h }));
    const own = placed.filter((q) => q.star !== s.id);
    const saved = placed.splice(0, placed.length, ...own);
    let pick = cands.find((r) => inside(r) && !hits(r));
    if (!pick && (focus === s.c || s.mag < 1.6)) pick = cands.find((r) => inside(r) && !hits(r, true));
    placed.splice(0, placed.length, ...saved);
    if (!pick) {
      if (!sel) continue;                          // crowded: leave it unlabelled (still tappable)
      pick = cands.find((r) => inside(r)) || cands[0];
    }
    placed.push(pick);
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = sel ? C.lamp : post ? "rgba(236,227,204,0.78)" : s.kind === "page" ? "rgba(236,227,204,0.88)" : C.cream;
    ctx.fillText(label, pick.x, pick.y + h / 2 + 0.5);
  }
}

function isBottom(deg) { const m = ((deg % 360) + 360) % 360; return m > 0 && m < 180; }

// ---------- readout ----------
const whenEl = document.getElementById("when");
let lastWhen = "";
function updateReadout() {
  const sa = dateAngle(d0) + theta;
  let h = (((sa - 90) / 15) % 24 + 24) % 24;
  let mins = Math.round((h * 60) / 5) * 5 % 1440;
  const hh = Math.floor(mins / 60), mm = mins % 60;
  const ap = hh < 12 ? "AM" : "PM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  const s = `${MONTHS[today.getMonth()]} ${today.getDate()} · ${h12}:${String(mm).padStart(2, "0")} ${ap}`;
  if (s !== lastWhen) { whenEl.textContent = s; lastWhen = s; }
}

// ---------- motion ----------
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function glideTo(target, dur = 1700) {
  vel = 0;
  const delta = ((((target - theta) % 360) + 540) % 360) - 180;
  if (reduced) { theta += delta; glide = null; dirty = true; return; }
  glide = { from: theta, delta, t0: performance.now(), dur: Math.min(2200, dur * (0.55 + Math.abs(delta) / 260)) };
  kick();
}

let lastT = performance.now();
let running = false;
function frame(t) {
  const dt = Math.min(50, t - lastT); lastT = t;
  let moving = false;
  if (glide) {
    const x = Math.min(1, (t - glide.t0) / glide.dur);
    theta = glide.from + glide.delta * easeInOut(x);
    if (x >= 1) glide = null;
    moving = true;
  } else if (!drag && Math.abs(vel) > 0.0015) {
    theta += vel * dt;
    vel *= Math.exp(-dt / 1100); // settles slowly
    moving = true;
  }
  if (!reduced || moving || dirty) { draw(t); updateReadout(); dirty = false; }
  if (!reduced || moving || glide) requestAnimationFrame(frame);
  else running = false;
}
function kick() { if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); } }
function redraw() { dirty = true; kick(); }

// ---------- pointer: drag to rotate, tap to select ----------
let drag = null;
const ang = (x, y) => Math.atan2(y - cy, x - cx) / DEG;
function local(e) { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }

canvas.addEventListener("pointerdown", (e) => {
  const [x, y] = local(e);
  canvas.setPointerCapture(e.pointerId);
  glide = null; vel = 0;
  drag = { id: e.pointerId, x0: x, y0: y, a: ang(x, y), moved: false, samples: [[performance.now(), theta]] };
  canvas.classList.add("dragging");
  kick();
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const [x, y] = local(e);
  if (Math.hypot(x - drag.x0, y - drag.y0) > 6) drag.moved = true;
  const a = ang(x, y);
  if (Math.hypot(x - cx, y - cy) > S * 0.06) {
    const d = ((a - drag.a + 540) % 360) - 180;
    if (drag.moved) theta += d;
  }
  drag.a = a;
  const now = performance.now();
  drag.samples.push([now, theta]);
  while (drag.samples.length > 2 && now - drag.samples[0][0] > 90) drag.samples.shift();
  redraw();
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  canvas.classList.remove("dragging");
  if (!drag.moved) {
    tapAt(...local(e));
  } else if (!reduced) {
    const [t0, th0] = drag.samples[0];
    const dt = performance.now() - t0;
    vel = dt > 8 ? (theta - th0) / dt : 0;
    vel = Math.max(-0.5, Math.min(0.5, vel));
  }
  drag = null;
  kick();
}
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", (e) => { if (drag) { drag.moved = true; endDrag(e); } });

function tapAt(x, y) {
  if (!inWindow(x, y)) return;
  let best = null, bd = Infinity;
  for (const s of STARS) {
    if (!s.name) continue;
    const [sx, sy] = starPos(s);
    if (!inWindow(sx, sy, -4)) continue;
    const d = Math.hypot(sx - x, sy - y);
    if (d < bd) { bd = d; best = s; }
  }
  if (best && bd < Math.max(22, S * 0.045)) select(best.id);
  else { select(null); }
}

canvas.addEventListener("keydown", (e) => {
  const step = e.shiftKey ? 15 : 4;
  if (e.key === "ArrowRight" || e.key === "ArrowUp") { glideTo(theta + step, 300); e.preventDefault(); }
  if (e.key === "ArrowLeft" || e.key === "ArrowDown") { glideTo(theta - step, 300); e.preventDefault(); }
});

// ---------- card, legend, catalogue ----------
const el = (id) => document.getElementById(id);
const KIND = { project: "Project", section: "The blog", page: "Page", post: "Post" };
function select(id) {
  selected = id;
  const body = el("cardBody"), empty = el("cardEmpty");
  if (!id) { body.hidden = true; empty.hidden = false; renderCatalogue(); redraw(); return; }
  const s = byId[id];
  focus = s.c; renderLegend();
  el("cKind").textContent = `${KIND[s.kind]} · mag ${s.mag.toFixed(1)}${s.date ? " · " + s.date : ""}`;
  el("cName").textContent = s.name;
  el("cConst").textContent = `in ${constById[s.c].name}`;
  el("cSlot").textContent =
    s.kind === "project" ? `One line: what ${s.name} is` :
    s.kind === "post" ? "One line: what this post is about" :
    s.kind === "section" ? "One line: what the blog is" : `One line: what's on ${s.name}`;
  el("cOpen").textContent = s.kind === "post" ? "Read →" : `Open ${s.name} →`;
  el("cStub").hidden = true;
  // restart the little card-in animation
  body.hidden = true; void body.offsetWidth; body.hidden = false;
  empty.hidden = true;
  renderCatalogue();
  redraw();
}
el("cOpen").addEventListener("click", (e) => { e.preventDefault(); el("cStub").hidden = false; });

function constGlyph(cid) {
  const stars = STARS.filter((s) => s.c === cid);
  const c = constById[cid];
  const pts = Object.fromEntries(stars.map((s) => {
    const a = (s.phi - c.phi + 90) * DEG; // as seen when brought into the window
    return [s.id, [Math.cos(a) * s.r, Math.sin(a) * s.r]];
  }));
  const xs = Object.values(pts).map((p) => p[0]), ys = Object.values(pts).map((p) => p[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const sc = 18 / Math.max(maxx - minx, maxy - miny);
  const P = (id) => [3 + (pts[id][0] - minx) * sc, 3 + (pts[id][1] - miny) * sc];
  let svg = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">`;
  for (const [a, b] of LINES) if (byId[a].c === cid) {
    const [x1, y1] = P(a), [x2, y2] = P(b);
    svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8c9a78" stroke-width=".8"/>`;
  }
  for (const s of stars) { const [x, y] = P(s.id); svg += `<circle cx="${x}" cy="${y}" r="${Math.max(0.8, 2.2 - s.mag * 0.35)}" fill="#ece3cc"/>`; }
  return svg + "</svg>";
}

function renderLegend() {
  const ul = el("legend");
  ul.innerHTML = "";
  for (const c of CONSTS) {
    const n = STARS.filter((s) => s.c === c.id && s.name).length;
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.setAttribute("aria-pressed", String(focus === c.id));
    b.innerHTML = `${constGlyph(c.id)}<span>${c.name}</span><span class="n">${n}</span>`;
    b.addEventListener("click", () => {
      focus = c.id; renderLegend(); renderCatalogue();
      // bring the constellation's middle down into the window
      glideTo(90 - c.phi);
      redraw();
    });
    li.appendChild(b); ul.appendChild(li);
  }
}
function renderCatalogue() {
  const box = el("catalogue");
  box.innerHTML = "";
  if (!focus) return;
  for (const s of STARS.filter((s) => s.c === focus && s.name)) {
    const b = document.createElement("button");
    b.textContent = s.name;
    if (s.id === selected) b.className = "sel";
    b.addEventListener("click", () => { glideTo(90 - s.phi, 1300); select(s.id); });
    box.appendChild(b);
  }
}

// ---------- keys ----------
function press(btn, fn) {
  btn.addEventListener("click", fn);
}
press(el("plus"), () => glideTo(theta + 15, 600));
press(el("minus"), () => glideTo(theta - 15, 600));
press(el("now"), () => glideTo(nowTheta(), 1400));

renderLegend();
document.fonts.ready.then(() => { if (S) { discBmp = buildDisc(); overlayBmp = buildOverlay(); redraw(); } });
resize();
kick();
