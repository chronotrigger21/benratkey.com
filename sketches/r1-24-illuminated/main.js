// r1-24 Illuminated manuscript: gilded initials, growing vines, marginal drolleries.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NS = "http://www.w3.org/2000/svg";
let uid = 0;

/* ---------------- vellum texture, painted once to canvas ---------------- */
(function vellum() {
  const bg = document.getElementById("leafBg");
  const grain = document.createElement("canvas");
  grain.width = grain.height = 180;
  const g = grain.getContext("2d");
  const id = g.createImageData(180, 180);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = Math.random();
    id.data[i] = 90; id.data[i + 1] = 64; id.data[i + 2] = 30;
    id.data[i + 3] = v > 0.985 ? 60 : v * 22; // fine grain plus the odd hair follicle
  }
  g.putImageData(id, 0, 0);
  const small = document.createElement("canvas");
  small.width = small.height = 14;
  const s = small.getContext("2d");
  for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
    s.fillStyle = `rgba(150,110,55,${(Math.random() * 0.16).toFixed(3)})`;
    s.fillRect(x, y, 1, 1);
  }
  // make it tile: copy edges
  s.drawImage(small, 0, 0, 1, 14, 13, 0, 1, 14); s.drawImage(small, 0, 0, 14, 1, 0, 13, 14, 1);
  const mottle = document.createElement("canvas");
  mottle.width = mottle.height = 520;
  const m = mottle.getContext("2d");
  m.imageSmoothingEnabled = true; m.imageSmoothingQuality = "high";
  m.filter = "blur(18px)";
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) m.drawImage(small, dx * 520, dy * 520, 520, 520);
  bg.style.setProperty("--grain", `url(${grain.toDataURL()})`);
  bg.style.setProperty("--mottle", `url(${mottle.toDataURL()})`);
})();

/* ---------------- content (real names; no prose) ---------------- */
const PROJECTS = [
  ["memex", "Memex"], ["hard17", "Hard 17"], ["mosswick", "Mosswick"], ["monoco", "Monoco"],
  ["lumiere", "Lumiere"], ["flights", "Flight award tracker"], ["agent", "Personal AI agent"],
  ["timetravel", "Time Travel"], ["unciv", "Unciv controller support"],
];
const POSTS = [
  ["Weekly round up #03: AI and tech", "24 Jun 2026"],
  ["Weekly round up #02: Games and emulation", "11 Jun 2026"],
  ["Weekly round up #01: Personal updates from Oregon", "27 May 2026"],
  ["books I read in 2023", "17 Jan 2024"],
  ["advice to my past self", "13 Jul 2023"],
  ["Philadelphia and Vibecamp", "12 Jun 2023"],
  ["an open letter to jesus christ", "30 Jan 2022"],
  ["worldview interview with deepfates", "15 Dec 2021"],
  ["worldview interview with BEAST", "30 Oct 2021"],
];
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"];
const SLIPS = {
  mosswick: ["Mosswick", "Project", "Two lines: what Mosswick is"],
  hard17: ["Hard 17", "Project", "Two lines: what Hard 17 is"],
  writing: ["What Hath God Wrought", "The blog, every entry", "One line: what the blog is"],
  about: ["About", "Section · with Pepper", "A short paragraph: who you are"],
  friends: ["Friends", "Section", "One line: who your neighbors are"],
  contact: ["Contact", "Section", "Two lines: how to reach you"],
  colophon: ["Colophon", "How this leaf was made", "A few lines: how the site was built"],
  email: ["Email", "Contact", "Your address, or a form"],
  github: ["GitHub", "Contact", "Your profile link"],
  rss: ["RSS", "Feed", "One line: what the feed carries"],
};
PROJECTS.forEach(([k, n]) => { SLIPS[k] ||= [n, "Project", `Two lines: what ${n} is`]; });
POSTS.forEach(([t, d], i) => { SLIPS["post" + i] = [t, `What Hath God Wrought · ${d}`, "First lines of the post"]; });

const el = (tag, attrs = {}, html = "") => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (html) e.innerHTML = html;
  return e;
};

const pList = document.getElementById("projectList");
PROJECTS.forEach(([k, n], i) => {
  pList.append(el("li", {}, `<span class="pil" aria-hidden="true">¶</span><a href="#" data-slip="${k}">${n}</a><span class="filler" aria-hidden="true"></span><span class="meta">fol. ${ROMAN[i]}</span>`));
});
const postList = document.getElementById("postList");
POSTS.forEach(([t, d], i) => {
  postList.append(el("li", {}, `<span class="pil" aria-hidden="true">¶</span><a href="#" data-slip="post${i}" title="${t}">${t}</a><span class="filler" aria-hidden="true"></span><span class="meta">${d}</span>`));
});

/* ---------------- gilded letters ---------------- */
// Gold is burnished and muted; the sheen is a soft band whose position follows the light.
function goldDefs(id, size) {
  return `
    <linearGradient id="${id}-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}">
      <stop offset="0" stop-color="#6c5124"/><stop offset=".2" stop-color="#a3803d"/>
      <stop offset=".38" stop-color="#c6a462"/><stop offset=".55" stop-color="#8f6f35"/>
      <stop offset=".74" stop-color="#b8954f"/><stop offset="1" stop-color="#66491f"/>
    </linearGradient>
    <linearGradient id="${id}-sheen" class="sheen" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}">
      <stop offset="0" stop-color="#fff3d6" stop-opacity="0"/>
      <stop offset=".34" stop-color="#fff3d6" stop-opacity="0"/>
      <stop offset=".44" stop-color="#f6e2ae" stop-opacity=".22"/>
      <stop offset=".5" stop-color="#fff6dc" stop-opacity=".78"/>
      <stop offset=".56" stop-color="#f6e2ae" stop-opacity=".22"/>
      <stop offset=".66" stop-color="#fff3d6" stop-opacity="0"/>
      <stop offset="1" stop-color="#fff3d6" stop-opacity="0"/>
    </linearGradient>
    <filter id="${id}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${(uid * 7) % 50}" result="n"/>
      <feColorMatrix in="n" values="0 0 0 0 .25  0 0 0 0 .17  0 0 0 0 .05  0 0 0 .5 0" result="g"/>
      <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge>
    </filter>`;
}

function bigInitial(letter) {
  const id = "il" + uid++;
  const S = 200;
  // ivy leaf (local coords, pointing +x)
  const leaf = (x, y, r, c, s = 1) =>
    `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0,0 C2,-6 8,-9 11,-5 C14,-8 18,-4 15,0 C18,4 14,8 11,5 C8,9 2,6 0,0Z" fill="${c}" stroke="#1c2416" stroke-width=".8"/>`;
  const dots = (x, y) => `<g fill="#efe6d2" opacity=".85"><circle cx="${x}" cy="${y}" r="1.3"/><circle cx="${x + 3.2}" cy="${y - 2.4}" r="1.3"/><circle cx="${x + 3.2}" cy="${y + 2.4}" r="1.3"/></g>`;
  const scroll = `M0 0 C 18 2, 30 14, 30 30 C 30 42, 18 46, 12 40 C 7 35, 11 27, 18 29`;
  const corner = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})">
      <path d="${scroll}" fill="none" stroke="#1c2416" stroke-width="5" stroke-linecap="round"/>
      <path d="${scroll}" fill="none" stroke="#a3ae8a" stroke-width="2.6" stroke-linecap="round"/>
      ${leaf(14, 6, -30, "#7a2e28")}${leaf(30, 20, 60, "#6f7446")}
      <circle cx="18" cy="34" r="3" fill="url(#${id}-gold)" stroke="#3b2c12" stroke-width=".6"/>
    </g>`;
  // interlace strand that passes over the stem and under the bowls
  const strand = "M18 176 C 40 158, 30 128, 62 116 C 96 104, 96 82, 118 66 C 140 50, 160 52, 182 22";
  return `<svg viewBox="-4 -4 ${S + 8} ${S + 8}" class="gilded" data-size="${S}">
    <defs>${goldDefs(id, S)}
      <pattern id="${id}-diaper" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="14" height="14" fill="#2f3b26"/>
        <path d="M0 0 H14 M0 0 V14" stroke="#253020" stroke-width="2"/>
        <circle cx="7" cy="7" r="1.1" fill="#56633f"/>
      </pattern>
      <clipPath id="${id}-over"><rect x="40" y="96" width="44" height="40"/><rect x="128" y="20" width="60" height="44"/></clipPath>
      <path id="${id}-frame" fill-rule="evenodd" d="M0 0H200V200H0Z M9 9V191H191V9Z M13 13H187V187H13Z M15.5 15.5V184.5H184.5V15.5Z"/>
      <g id="${id}-bosses">
        <rect x="-6" y="-6" width="24" height="24" transform="rotate(45 6 6)"/>
        <rect x="182" y="-6" width="24" height="24" transform="rotate(45 194 6)"/>
        <rect x="-6" y="182" width="24" height="24" transform="rotate(45 6 194)"/>
        <rect x="182" y="182" width="24" height="24" transform="rotate(45 194 194)"/>
        <circle cx="100" cy="4.5" r="4"/><circle cx="100" cy="195.5" r="4"/><circle cx="4.5" cy="100" r="4"/><circle cx="195.5" cy="100" r="4"/>
      </g>
      <text id="${id}-L" x="104" y="162" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="172">${letter}</text>
    </defs>
    <rect x="13" y="13" width="174" height="174" fill="url(#${id}-diaper)"/>
    ${corner(20, 22, 0)}${corner(180, 178, 180)}${corner(178, 22, 90)}${corner(22, 178, -90)}
    ${dots(30, 100)}${dots(160, 100)}${dots(96, 26)}${dots(96, 176)}
    <path d="${strand}" fill="none" stroke="#1c2416" stroke-width="7" stroke-linecap="round"/>
    <path d="${strand}" fill="none" stroke="#a3ae8a" stroke-width="3.6" stroke-linecap="round"/>
    ${leaf(118, 66, -40, "#7a2e28", 1.1)}${leaf(62, 116, 150, "#6f7446", 1.1)}
    <use href="#${id}-L" fill="none" stroke="#1c140a" stroke-width="7" stroke-linejoin="round" opacity=".9"/>
    <use href="#${id}-L" fill="url(#${id}-gold)" filter="url(#${id}-grain)"/>
    <use href="#${id}-L" fill="url(#${id}-sheen)"/>
    <use href="#${id}-L" fill="none" stroke="#3b2c12" stroke-width="1.1"/>
    <g clip-path="url(#${id}-over)">
      <path d="${strand}" fill="none" stroke="#1c2416" stroke-width="7" stroke-linecap="round"/>
      <path d="${strand}" fill="none" stroke="#a3ae8a" stroke-width="3.6" stroke-linecap="round"/>
    </g>
    <use href="#${id}-frame" fill="url(#${id}-gold)" filter="url(#${id}-grain)" stroke="#3b2c12" stroke-width=".8"/>
    <use href="#${id}-frame" fill="url(#${id}-sheen)"/>
    <use href="#${id}-bosses" fill="url(#${id}-gold)" stroke="#3b2c12" stroke-width="1"/>
    <use href="#${id}-bosses" fill="url(#${id}-sheen)"/>
    <g fill="#7a2e28"><circle cx="6" cy="6" r="3"/><circle cx="194" cy="6" r="3"/><circle cx="6" cy="194" r="3"/><circle cx="194" cy="194" r="3"/></g>
  </svg>`;
}

function versal(letter, field) {
  const id = "vs" + uid++;
  const S = 100;
  const ground = field === "oxblood" ? "#7a2e28" : "#2f3b26";
  const line = field === "oxblood" ? "#5f211c" : "#243020";
  return `<svg viewBox="-2 -2 ${S + 4} ${S + 4}" class="gilded" data-size="${S}">
    <defs>${goldDefs(id, S)}
      <pattern id="${id}-p" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="${ground}"/>
        <path d="M5 1 L9 5 L5 9 L1 5Z" fill="none" stroke="${line}" stroke-width="1"/>
        <circle cx="5" cy="5" r=".9" fill="#efe6d2" opacity=".55"/>
      </pattern>
      <path id="${id}-f" fill-rule="evenodd" d="M0 0H100V100H0Z M5 5V95H95V5Z"/>
      <text id="${id}-L" x="51" y="82" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="88">${letter}</text>
    </defs>
    <rect x="5" y="5" width="90" height="90" fill="url(#${id}-p)"/>
    <use href="#${id}-L" fill="none" stroke="#1c140a" stroke-width="5" stroke-linejoin="round" opacity=".85"/>
    <use href="#${id}-L" fill="url(#${id}-gold)" filter="url(#${id}-grain)"/>
    <use href="#${id}-L" fill="url(#${id}-sheen)"/>
    <use href="#${id}-f" fill="url(#${id}-gold)" stroke="#3b2c12" stroke-width=".7"/>
    <use href="#${id}-f" fill="url(#${id}-sheen)"/>
  </svg>`;
}

document.querySelectorAll(".big-initial").forEach((n) => (n.innerHTML = bigInitial(n.dataset.letter)));
document.querySelectorAll(".versal[data-letter]").forEach((n) => (n.innerHTML = versal(n.dataset.letter, n.dataset.field)));

/* ---------------- sheen: follows pointer, tilt, or scroll ---------------- */
const gilded = () => [...document.querySelectorAll("svg.gilded")];
const state = new WeakMap();
let light = { x: innerWidth * 0.3, y: innerHeight * 0.25 }; // a lamp, upper left
let usingPointer = false;
let tilt = { x: 0, y: 0 };
let raf = 0;

function sheenTarget(svg) {
  const r = svg.getBoundingClientRect();
  const size = +svg.dataset.size;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let lx = light.x, ly = light.y;
  if (!usingPointer) { lx = innerWidth / 2 + tilt.x * innerWidth * 0.5; ly = innerHeight * 0.45 + tilt.y * innerHeight * 0.4; }
  // reflection: band moves opposite to the light, along the diagonal
  const rel = ((cx - lx) + (cy - ly)) / 900;
  return Math.max(-1.1, Math.min(1.1, rel)) * size * 0.9;
}
function apply(svg, d) {
  const g = svg.querySelector("linearGradient.sheen");
  g.setAttribute("gradientTransform", `translate(${d.toFixed(2)} ${d.toFixed(2)})`);
}
function tick() {
  raf = 0;
  let moving = false;
  for (const svg of gilded()) {
    const r = svg.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    const t = sheenTarget(svg);
    const cur = state.get(svg) ?? t;
    const next = cur + (t - cur) * 0.035; // slow, heavy follow
    state.set(svg, next);
    apply(svg, next);
    if (Math.abs(t - next) > 0.15) moving = true;
  }
  if (moving) raf = requestAnimationFrame(tick);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

if (reduce) {
  for (const svg of gilded()) apply(svg, -+svg.dataset.size * 0.28); // a fixed, frozen highlight
} else {
  for (const svg of gilded()) { const t = sheenTarget(svg); state.set(svg, t); apply(svg, t); }
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    usingPointer = true; light = { x: e.clientX, y: e.clientY }; kick();
  }, { passive: true });
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  addEventListener("deviceorientation", (e) => {
    if (e.gamma == null) return;
    tilt = { x: Math.max(-1, Math.min(1, e.gamma / 35)), y: Math.max(-1, Math.min(1, (e.beta - 45) / 35)) };
    if (!usingPointer) kick();
  }, { passive: true });
}

/* ---------------- vine border that grows ---------------- */
const vines = document.getElementById("vines");
const leafEl = document.getElementById("leaf");
let firstBuild = true;

function buildVines() {
  const W = leafEl.offsetWidth, H = leafEl.offsetHeight;
  const cs = getComputedStyle(document.documentElement);
  const phone = innerWidth <= 720;
  const inner = phone ? 30 : W / 9;
  const top = phone ? 56 : W / 8;
  const bottom = phone ? 150 : W / 4.2;
  const amp = phone ? 3.5 : 7;
  const x0 = phone ? 13 : inner * 0.48;
  const yTop = top * (phone ? 0.45 : 0.5);
  const yBot = H - bottom * (phone ? 0.25 : 0.42);
  const R = 26;

  // Path A: corner -> right along the top margin. Path B: corner -> down the inner margin -> along the bottom.
  const pts = (segs) => {
    const out = [];
    let s = 0;
    for (const seg of segs) for (let i = 0; i <= seg.n; i++) out.push(seg.f(i / seg.n, (s += 1)));
    return out;
  };
  const wave = (t, len, period = 90) => Math.sin((t * len) / period * Math.PI * 2) * amp;
  const topLen = (phone ? W * 0.62 : W * 0.56) - x0 - R;
  const downLen = yBot - yTop - 2 * R;
  const botLen = (phone ? W * 0.3 : W * 0.3) - x0 - R;
  const spiral = (cx, cy, r0, dir, startAng) => ({
    n: 30, f: (t) => { const a = startAng + dir * t * Math.PI * 3.2; const r = r0 * (1 - t * 0.8); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; },
  });
  const A = pts([
    { n: 12, f: (t) => { const a = Math.PI + t * Math.PI / 2; return [x0 + R + Math.cos(a) * R, yTop + R + Math.sin(a) * R]; } },
    { n: Math.ceil(topLen / 5), f: (t) => [x0 + R + t * topLen, yTop + wave(t, topLen)] },
  ]);
  const aEnd = A[A.length - 1];
  A.push(...pts([spiral(aEnd[0], aEnd[1] + 11, 11, 1, -Math.PI / 2)]));
  const B = pts([
    { n: Math.ceil(downLen / 5), f: (t) => [x0 + wave(t, downLen, 110), yTop + R + t * downLen] },
    { n: 12, f: (t) => { const a = Math.PI - t * Math.PI / 2; return [x0 + R + Math.cos(a) * R, yBot - R + Math.sin(a) * R]; } },
    { n: Math.ceil(botLen / 5), f: (t) => [x0 + R + t * botLen, yBot - wave(t, botLen)] },
  ]);
  const bEnd = B[B.length - 1];
  B.push(...pts([spiral(bEnd[0], bEnd[1] - 11, 11, -1, Math.PI / 2)]));

  const dOf = (p) => "M" + p.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" L");
  const dur = 7; // seconds: slow
  let html = `<defs>
    <radialGradient id="vg" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#e0c98f"/><stop offset=".45" stop-color="#b8954f"/><stop offset="1" stop-color="#6c5124"/></radialGradient>
  </defs>`;
  // prickings in the outer margin, one per ruled line
  if (!phone) {
    const lh = 28, firstText = document.querySelector(".sect").offsetTop;
    for (let y = firstText + lh; y < yBot - 20; y += lh) html += `<circle class="prick" cx="${W - 14}" cy="${y}" r="1.1"/>`;
  }
  const decor = [];
  const leafD = "M0,0 C2,-6 8,-9 11,-5 C14,-8 18,-4 15,0 C18,4 14,8 11,5 C8,9 2,6 0,0Z";
  const fills = ["#6f7446", "#a3ae8a", "#2f3b26", "#7a2e28"];
  const addTendrils = (P, offsetFrac, spanFrac, side0) => {
    let acc = 0, k = 0;
    for (let i = 2; i < P.length - 34; i++) {
      const [x, y] = P[i], [px, py] = P[i - 1];
      acc += Math.hypot(x - px, y - py);
      if (acc < (phone ? 46 : 58)) continue;
      acc = 0; k++;
      const tx = x - px, ty = y - py, tl = Math.hypot(tx, ty) || 1;
      let sgn = (k + side0) % 2 ? 1 : -1;
      // on a phone the inner margin is narrow: tendrils on the vertical run always curl outward
      if (phone && Math.abs(tx / tl) < 0.5 && (-ty / tl) * sgn > 0) sgn = -sgn;
      const nx = (-ty / tl) * sgn, ny = (tx / tl) * sgn;
      const ux = tx / tl, uy = ty / tl;
      const L = phone ? 12 : 18;
      const ex = x + nx * L + ux * L * 0.6, ey = y + ny * L + uy * L * 0.6;
      const c1x = x + nx * L * 0.6, c1y = y + ny * L * 0.6;
      const frac = offsetFrac + (i / P.length) * spanFrac;
      const delay = frac * dur;
      const curl = `M${x.toFixed(1)} ${y.toFixed(1)} Q${c1x.toFixed(1)} ${c1y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} q${(ux * 6).toFixed(1)} ${(uy * 6).toFixed(1)} ${(-nx * 4).toFixed(1)} ${(-ny * 4).toFixed(1)}`;
      decor.push(`<path class="tendril grow" d="${curl}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${firstBuild && !reduce ? 1 : 0}" style="--dur:.9s;--delay:${delay.toFixed(2)}s"/>`);
      const ang = (Math.atan2(ny, nx) * 180) / Math.PI;
      if (k % 3 === 0) {
        decor.push(`<circle class="bez pop" cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${phone ? 3.2 : 4.6}" fill="url(#vg)" style="--delay:${(delay + 0.7).toFixed(2)}s; transform-box: fill-box; transform-origin: center"/>`);
      } else {
        decor.push(`<path class="leafy pop" d="${leafD}" fill="${fills[k % fills.length]}" transform="translate(${ex.toFixed(1)} ${ey.toFixed(1)}) rotate(${ang.toFixed(0)}) scale(${phone ? 0.75 : 1})" style="--delay:${(delay + 0.7).toFixed(2)}s"/>`);
        // a second, smaller leaf at the joint
        decor.push(`<path class="leafy pop" d="${leafD}" fill="${fills[(k + 1) % fills.length]}" transform="translate(${c1x.toFixed(1)} ${c1y.toFixed(1)}) rotate(${(ang - sgn * 50).toFixed(0)}) scale(${phone ? 0.45 : 0.6})" style="--delay:${(delay + 0.5).toFixed(2)}s"/>`);
      }
    }
  };
  // B is longer; it gets the full duration. A grows in the first ~45%.
  addTendrils(A, 0, 0.45, 0);
  addTendrils(B, 0, 1, 1);

  const stem = (P, d) => `
    <path class="stem grow" d="${dOf(P)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${firstBuild && !reduce ? 1 : 0}" style="--dur:${d}s"/>
    <path class="stem-hi grow" d="${dOf(P)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${firstBuild && !reduce ? 1 : 0}" style="--dur:${d}s;--delay:.25s" transform="translate(-.8 -.8)"/>`;
  html += stem(A, dur * 0.45) + stem(B, dur) + decor.join("");
  // gold bezant at the corner where both stems start
  html += `<circle class="bez pop" cx="${(x0).toFixed(1)}" cy="${yTop.toFixed(1)}" r="${phone ? 5 : 8}" fill="url(#vg)" style="--delay:0s; transform-box: fill-box; transform-origin: center"/>`;

  vines.setAttribute("viewBox", `0 0 ${W} ${H}`);
  vines.innerHTML = html;

  if (firstBuild && !reduce) {
    vines.classList.add("pending");
    vines.getBoundingClientRect(); // commit start state
    requestAnimationFrame(() => requestAnimationFrame(() => {
      vines.classList.remove("pending");
      vines.querySelectorAll(".grow").forEach((p) => p.setAttribute("stroke-dashoffset", "0"));
      vines.querySelectorAll(".grow").forEach((p) => (p.style.strokeDashoffset = "0"));
    }));
  }
  firstBuild = false;
}
// Build after fonts settle so heights are right.
(document.fonts?.ready ?? Promise.resolve()).then(() => { buildVines(); kick(); });
let rt;
let lastW = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === lastW) return; // ignore phone URL-bar height jiggle
  lastW = innerWidth;
  clearTimeout(rt); rt = setTimeout(buildVines, 200);
});
new ResizeObserver(() => { if (!firstBuild) { clearTimeout(rt); rt = setTimeout(buildVines, 200); } }).observe(leafEl);

/* ---------------- snake: pause SMIL under reduced motion ---------------- */
if (reduce) document.querySelectorAll(".snake svg").forEach((s) => { s.pauseAnimations?.(); s.setCurrentTime?.(0); });

/* ---------------- slip (placeholder panel) ---------------- */
const slip = document.getElementById("slip");
const veil = document.getElementById("veil");
let lastFocus = null;
function openSlip(key) {
  const [title, kind, prompt] = SLIPS[key] || [key, "", "Copy goes here"];
  document.getElementById("slipTitle").textContent = title;
  document.getElementById("slipKind").textContent = kind;
  document.getElementById("slipSlot").textContent = prompt;
  const letter = title.trim()[0].toUpperCase();
  document.getElementById("slipVersal").innerHTML = /[A-Z]/.test(letter) ? versal(letter, uid % 2 ? "oxblood" : "forest") : "";
  const sv = slip.querySelector("svg.gilded");
  if (sv) { apply(sv, reduce ? -28 : -90); if (!reduce) setTimeout(() => { state.set(sv, -90); kick(); }, 300); }
  lastFocus = document.activeElement;
  slip.hidden = veil.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => { slip.classList.add("on"); veil.classList.add("on"); }));
  document.getElementById("slipClose").focus({ preventScroll: true });
}
function closeSlip() {
  slip.classList.remove("on"); veil.classList.remove("on");
  setTimeout(() => { slip.hidden = veil.hidden = true; }, reduce ? 0 : 500);
  lastFocus?.focus?.({ preventScroll: true });
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-slip]");
  if (a) { e.preventDefault(); openSlip(a.dataset.slip); return; }
  const s = e.target.closest("[data-action=sign]");
  if (s) { e.preventDefault(); document.getElementById("guestbook").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); showForm(); }
});
document.getElementById("slipClose").addEventListener("click", closeSlip);
document.getElementById("slipGo").addEventListener("click", (e) => { e.preventDefault(); closeSlip(); });
veil.addEventListener("click", closeSlip);
addEventListener("keydown", (e) => { if (e.key === "Escape" && !slip.hidden) closeSlip(); });

/* ---------------- guestbook (localStorage, this leaf only) ---------------- */
const KEY = "r1-24-guestbook";
const signList = document.getElementById("signList");
const form = document.getElementById("signForm");
const signBtn = document.getElementById("signBtn");
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
function renderSigns() {
  const list = load();
  signList.innerHTML = "";
  if (!list.length) { signList.append(el("li", {}, `<span class="pil" aria-hidden="true">¶</span><span class="empty">No names yet on this leaf</span>`)); return; }
  list.slice(-6).forEach((s) => {
    const li = el("li");
    li.innerHTML = `<span class="pil" aria-hidden="true">¶</span><span class="who"></span><span class="note"></span>`;
    li.querySelector(".who").textContent = s.name;
    li.querySelector(".note").textContent = s.note ? "· " + s.note : "";
    signList.append(li);
  });
}
function showForm() { form.hidden = false; signBtn.hidden = true; form.querySelector("input").focus({ preventScroll: true }); }
signBtn.addEventListener("click", showForm);
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const name = String(fd.get("name") || "").trim();
  if (!name) return;
  const list = load();
  list.push({ name, note: String(fd.get("note") || "").trim(), at: Date.now() });
  localStorage.setItem(KEY, JSON.stringify(list.slice(-40)));
  form.reset(); form.hidden = true; signBtn.hidden = false;
  renderSigns();
});
renderSigns();
