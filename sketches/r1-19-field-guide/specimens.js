// Engraved specimens, one per project, built from each project's own UI motifs.
// Every specimen is drawn in a 300x300 box. parts: [pointX, pointY, side L|R, labelY, label]

export const C = {
  ink: "#2a2a22", parch: "#f4eddc", t1: "#dcc199", kraft: "#c9a878", sage: "#a3ae8a",
  olive: "#6f7446", forest: "#2f3b26", ox: "#7a2e28", lamp: "#e8963c",
};
const H = "url(#fg-h)", H2 = "url(#fg-h2)", HX = "url(#fg-hx)", ST = "url(#fg-st)";

export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<pattern id="fg-h" patternUnits="userSpaceOnUse" width="3.2" height="3.2" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3.2" stroke="${C.ink}" stroke-width=".6"/></pattern>
<pattern id="fg-h2" patternUnits="userSpaceOnUse" width="2.4" height="2.4" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="2.4" stroke="${C.ink}" stroke-width=".55"/></pattern>
<pattern id="fg-hx" patternUnits="userSpaceOnUse" width="3.6" height="3.6" patternTransform="rotate(45)"><path d="M0 0V3.6M0 0H3.6" stroke="${C.ink}" stroke-width=".5"/></pattern>
<pattern id="fg-st" patternUnits="userSpaceOnUse" width="4" height="4"><circle cx="1" cy="1" r=".5" fill="${C.ink}"/><circle cx="3" cy="3" r=".42" fill="${C.ink}"/></pattern>
</defs></svg>`;

const f = (n) => Math.round(n * 10) / 10;
const mirror = (s) => `<g transform="matrix(-1 0 0 1 300 0)">${s}</g>`;
function star(cx, cy, r, fill) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    p.push(`${f(cx + rr * Math.cos(a))},${f(cy + rr * Math.sin(a))}`);
  }
  return `<polygon points="${p.join(" ")}" fill="${fill}" stroke-width=".7"/>`;
}
function heartD(x, y, s) {
  return `M${x},${f(y - 0.15 * s)} C${f(x - 0.1 * s)},${f(y - 0.5 * s)} ${f(x - 0.55 * s)},${f(y - 0.45 * s)} ${f(x - 0.5 * s)},${f(y - 0.05 * s)} C${f(x - 0.45 * s)},${f(y + 0.25 * s)} ${f(x - 0.1 * s)},${f(y + 0.35 * s)} ${x},${f(y + 0.55 * s)} C${f(x + 0.1 * s)},${f(y + 0.35 * s)} ${f(x + 0.45 * s)},${f(y + 0.25 * s)} ${f(x + 0.5 * s)},${f(y - 0.05 * s)} C${f(x + 0.55 * s)},${f(y - 0.45 * s)} ${f(x + 0.1 * s)},${f(y - 0.5 * s)} ${x},${f(y - 0.15 * s)}Z`;
}
const heart = (x, y, s, fill) => `<path d="${heartD(x, y, s)}" fill="${fill}" stroke-width=".8"/>`;
const spade = (x, y, s, fill) =>
  `<g transform="translate(0 ${2 * y}) scale(1 -1)"><path d="${heartD(x, y, s)}" fill="${fill}" stroke-width=".8"/></g><path d="M${x},${f(y + 0.2 * s)} L${f(x - 0.2 * s)},${f(y + 0.75 * s)} L${f(x + 0.2 * s)},${f(y + 0.75 * s)}Z" fill="${fill}" stroke-width=".8"/>`;
const txt = (x, y, s, t, fill = C.ink, w = 600, anchor = "middle") =>
  `<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" text-anchor="${anchor}" fill="${fill}" stroke="none">${t}</text>`;

// ---------- I. Memex: a moth with wings of stacked media cards ----------
function memex() {
  const card = (x, y, w, h, rot, cx, cy, hatched, extra = "") => {
    const pw = h * 0.5;
    let lines = "";
    for (let i = 0; i < 3; i++) lines += `<line x1="${x + pw + 12}" y1="${y + 12 + i * 9}" x2="${x + w - 8 - i * 9}" y2="${y + 12 + i * 9}" stroke-width=".8"/>`;
    return `<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${C.parch}"/>${hatched ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${H}" stroke="none"/>` : ""}<rect x="${x + 6}" y="${y + 6}" width="${pw}" height="${h - 12}" rx="1.5" fill="${C.sage}"/><rect x="${x + 6}" y="${y + 6}" width="${pw}" height="${h - 12}" rx="1.5" fill="${H2}" stroke="none" opacity=".5"/>${lines}${extra}</g>`;
  };
  let ant = `<path d="M146,93 C140,72 126,54 106,40"/>`;
  for (let i = 1; i < 9; i++) {
    const t = i / 9, x = 146 - 40 * t, y = 93 - 53 * t + 6 * Math.sin(Math.PI * t);
    ant += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 6)}" y2="${f(y + 2)}" stroke-width=".7"/>`;
  }
  const stars = star(98, 182, 4.5, C.ox) + star(110, 182, 4.5, C.ox) + star(122, 182, 4.5, C.ox) + star(134, 182, 4.5, C.parch);
  const wing =
    card(52, 92, 92, 52, -30, 146, 118, true) + card(52, 92, 92, 52, -17, 146, 118, false) + card(52, 92, 92, 52, -4, 146, 118, false) +
    card(84, 152, 62, 42, 26, 146, 150, true) + `<g transform="rotate(12 146 150)"><rect x="84" y="160" width="62" height="40" rx="4" fill="${C.t1}"/><rect x="88" y="164" width="54" height="32" rx="2" fill="none" stroke-width=".6"/>${stars}</g>` + ant;
  const body =
    `<ellipse cx="150" cy="176" rx="9" ry="34" fill="${C.t1}"/>` +
    [156, 165, 174, 183, 192, 201].map((y) => `<path d="M142,${y} Q150,${y + 4} 158,${y}" stroke-width=".8"/>`).join("") +
    `<ellipse cx="150" cy="124" rx="12" ry="19" fill="${C.t1}"/><path d="M150,105 A12,19 0 0 1 150,143Z" fill="${H}" stroke="none"/>` +
    `<circle cx="150" cy="99" r="9" fill="${C.parch}"/><circle cx="145.5" cy="97.5" r="2.4" fill="${C.ink}"/><circle cx="154.5" cy="97.5" r="2.4" fill="${C.ink}"/>`;
  return {
    svg: wing + mirror(wing) + body,
    parts: [[70, 84, "L", 66, "media-card wing"], [105, 41, "L", 30, "search antenna"], [110, 182, "L", 200, "rating ocelli"], [158, 192, "R", 232, "log segments"]],
  };
}

// ---------- II. Hard 17: a beetle, chip carapace, card elytra ----------
function hard17() {
  const legs = `<polyline points="128,112 100,100 88,74 82,70"/><polyline points="118,165 86,170 66,152 60,150"/><polyline points="120,205 92,222 84,252 79,257"/>` +
    `<path d="M145,68 Q136,42 120,30"/><circle cx="119" cy="29" r="2.4" fill="${C.ink}"/><path d="M143,70 Q128,58 138,44" stroke-width="2.2"/>`;
  let notches = "";
  for (let k = 0; k < 8; k++) notches += `<rect x="146" y="78" width="8" height="9" rx="1" fill="${C.parch}" stroke-width=".8" transform="rotate(${k * 45 + 22.5} 150 106)"/>`;
  const left = `<g transform="rotate(-3 149 134)"><rect x="111" y="134" width="38" height="96" rx="4" fill="${C.parch}"/><rect x="111.5" y="134.5" width="9" height="95" fill="${H}" stroke="none"/>${txt(130, 151, 11, "10")}${spade(130, 186, 18, C.ink)}${txt(130, 222, 9, "10")}</g>`;
  const right = `<g transform="rotate(3 151 134)"><rect x="151" y="134" width="38" height="96" rx="4" fill="${C.parch}"/><rect x="179.5" y="134.5" width="9" height="95" fill="${H}" stroke="none"/>${txt(170, 151, 11, "7", C.ox)}${heart(170, 186, 18, C.ox)}${txt(170, 222, 9, "7", C.ox)}</g>`;
  return {
    svg: legs + mirror(legs) +
      `<path d="M130,226 Q150,252 170,226Z" fill="${C.t1}"/><path d="M136,80 Q150,58 164,80Z" fill="${C.t1}"/>` +
      left + right + `<line x1="150" y1="136" x2="150" y2="230" stroke-width=".7"/>` +
      `<circle cx="150" cy="106" r="30" fill="${C.ox}"/>${notches}<circle cx="150" cy="106" r="17" fill="${C.parch}"/><circle cx="150" cy="106" r="13.5" class="dash" stroke-dasharray="2 2" stroke-width=".7"/>${txt(150, 110.5, 12, "17", C.ink, 700)}`,
    parts: [[172, 88, "R", 70, "chip pronotum"], [137, 47, "L", 46, "mandibles"], [124, 200, "L", 190, "elytron: 10"], [176, 205, "R", 196, "elytron: 7"], [60, 150, "L", 140, "tarsus"]],
  };
}

// ---------- III. Mosswick: a mushroom with a candle wick ----------
function mosswick() {
  const tuft = (x) => `<path d="M${x - 13},250 Q${x - 9},234 ${x - 2},238 Q${x + 4},228 ${x + 13},250Z" fill="${C.sage}"/><path d="M${x - 13},250 Q${x - 9},234 ${x - 2},238 L${x - 2},250Z" fill="${H}" stroke="none"/>`;
  let gills = "";
  for (let i = -8; i <= 8; i++) {
    const x2 = 150 + i * 7.6, y2 = 150 + 10 * Math.sqrt(Math.max(0, 1 - ((i * 7.6) / 70) ** 2)) * 0.85;
    gills += `<line x1="${f(150 + i * 1.6)}" y1="146" x2="${f(x2)}" y2="${f(y2)}" stroke-width=".6"/>`;
  }
  return {
    svg:
      `<g stroke-width=".8" class="dash" stroke-dasharray="3 2.5"><path class="dash" d="M150,252 C140,265 110,270 78,284"/><path class="dash" d="M150,252 C162,268 192,272 226,282"/><path class="dash" d="M150,252 L147,292"/><path class="dash" d="M120,270 C116,280 104,288 96,292"/><path class="dash" d="M190,272 C196,282 206,290 214,293"/></g>` +
      `<path d="M28,251 Q150,245 272,251"/>` + [52, 82, 204, 248].map(tuft).join("") +
      `<path d="M138,250 C140,215 141,180 140,150 L160,150 C159,180 160,215 164,250Z" fill="${C.parch}"/><path d="M154,150 L160,150 C159,180 160,215 164,250 L156,250 C155,215 154,180 154,150Z" fill="${H}" stroke="none"/>` +
      `<path d="M138,172 Q150,188 162,172 Q150,179 138,172Z" fill="${C.t1}"/>` +
      `<ellipse cx="150" cy="150" rx="70" ry="10" fill="${C.t1}"/>${gills}` +
      `<path d="M80,150 C80,95 115,62 150,62 C185,62 220,95 220,150 Q150,138 80,150Z" fill="${C.ox}"/>` +
      `<path d="M82,148 C82,98 112,66 146,62 C118,74 100,102 100,146Z" fill="${H2}" stroke="none" opacity=".6"/>` +
      [[120, 95, 7], [158, 80, 6], [186, 106, 8], [140, 118, 5], [203, 132, 4], [104, 128, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.parch}" stroke-width=".8"/>`).join("") +
      `<path d="M230,250 C231,240 231,234 230,228 L238,228 C237,234 237,240 240,250Z" fill="${C.parch}"/><path d="M222,229 C222,214 246,212 247,229Z" fill="${C.ox}"/>` +
      `<line x1="150" y1="62" x2="150" y2="45" stroke-width="1.8"/><path class="flame" d="M150,44 C143,36 146,28 150,18 C154,28 157,36 150,44Z" fill="${C.lamp}" stroke-width=".9"/>`,
    parts: [[196, 92, "R", 80, "pileus"], [112, 154, "L", 160, "lamellae"], [153, 30, "R", 30, "wick (lit)"], [100, 278, "L", 276, "mycelium"], [244, 244, "R", 236, "moss"]],
  };
}

// ---------- IV. Monoco: a plant with checkbox leaves, a calendar flower ----------
function monoco() {
  const box = (cx, cy, rot, checked, s = 24) =>
    `<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="3" fill="${checked ? C.sage : C.parch}" stroke-width="1.4"/>` +
    (checked ? `<path d="M${cx - 6},${cy} l4.5,5.5 l9,-12" stroke="${C.forest}" stroke-width="2.6"/>` : `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="3" fill="${H}" stroke="none" opacity=".45"/>`) + `</g>`;
  let petals = "";
  for (let k = 0; k < 8; k++) petals += `<ellipse cx="150" cy="38" rx="11" ry="26" transform="rotate(${k * 45} 150 68)" fill="${k % 2 ? C.t1 : C.parch}"/>`;
  let grid = "";
  for (let c = 1; c < 4; c++) grid += `<line x1="${118 + c * 16}" y1="55" x2="${118 + c * 16}" y2="96" stroke-width=".6"/>`;
  for (let r = 1; r < 3; r++) grid += `<line x1="118" y1="${55 + r * 13.7}" x2="182" y2="${55 + r * 13.7}" stroke-width=".6"/>`;
  return {
    svg:
      `<path d="M58,263 Q150,257 242,263"/><g stroke-width=".8"><path d="M150,262 C148,275 140,282 128,290"/><path d="M150,262 L151,294"/><path d="M150,262 C155,276 166,282 176,288"/></g>` +
      `<path d="M150,262 C146,220 156,180 150,140 C146,120 150,105 150,96" stroke="${C.forest}" stroke-width="2.4"/>` +
      `<g stroke="${C.forest}" stroke-width="1.3"><path d="M149,240 Q136,236 124,230"/><path d="M152,212 Q166,206 178,205"/><path d="M151,186 Q138,182 122,178"/><path d="M150,160 Q166,154 178,151"/><path d="M150,142 Q134,140 118,132"/></g>` +
      box(112, 228, -12, true) + box(190, 205, 10, true) + box(110, 178, -8, false) + box(190, 150, 14, true) + box(110, 130, -20, false, 15) +
      petals + `<rect x="118" y="42" width="64" height="54" rx="4" fill="${C.parch}"/><rect x="118" y="42" width="64" height="13" rx="3" fill="${C.ox}"/>` + grid +
      `<rect x="150.5" y="69.2" width="15" height="12.7" fill="${C.sage}" stroke="none"/><circle cx="142" cy="89" r="6" stroke="${C.ox}" stroke-width="1.4"/>` +
      `<line x1="132" y1="38" x2="132" y2="48" stroke-width="2.4"/><line x1="168" y1="38" x2="168" y2="48" stroke-width="2.4"/>`,
    parts: [[180, 56, "R", 44, "calendar corolla"], [198, 205, "R", 214, "ticked leaf"], [104, 130, "L", 120, "open bud"], [100, 178, "L", 184, "unticked leaf"], [140, 282, "L", 284, "taproot"]],
  };
}

// ---------- V. Lumiere: a dandelion clock of contacts ----------
function lumiere() {
  const cx = 150, cy = 118, n = 13, nodes = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2 + 0.2, r = 62 + ((i * 37) % 13);
    nodes.push([f(cx + r * Math.cos(a)), f(cy + r * Math.sin(a)), 5 + ((i * 7) % 4)]);
  }
  const rays = nodes.map(([x, y]) => `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke-width=".6"/>`).join("");
  const edges = [[0, 3], [3, 7], [7, 11], [1, 5], [5, 9], [9, 12], [2, 8], [4, 10]]
    .map(([a, b]) => { const [x1, y1] = nodes[a], [x2, y2] = nodes[b]; const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; return `<path class="dash" d="M${x1},${y1} Q${f(mx + (mx - cx) * 0.5)},${f(my + (my - cy) * 0.5)} ${x2},${y2}" stroke="${C.ox}" stroke-width=".8" stroke-dasharray="2.5 2"/>`; }).join("");
  const person = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x}" cy="${f(y - r * 0.25)}" r="${f(r * 0.3)}" fill="${C.ink}" stroke="none"/><path d="M${f(x - r * 0.55)},${f(y + r * 0.55)} Q${x},${f(y - 0.05 * r)} ${f(x + r * 0.55)},${f(y + r * 0.55)}" stroke-width=".8"/>`;
  const nodeSvg = nodes.map(([x, y, r], i) => person(x, y, r, i === 4 ? C.ox : i % 3 === 0 ? C.sage : C.parch)).join("");
  const leaf = `<path d="M150,280 L128,272 L134,265 L110,260 L118,252 L92,248 L101,241 L78,238 Q112,252 150,278Z" fill="${C.sage}"/><path d="M150,280 L128,272 L134,265 L110,260 L118,252 L92,248 L101,241 L78,238 Q120,262 150,280Z" fill="${H}" stroke="none"/>`;
  const drift = `<path class="dash" d="M${nodes[2][0]},${nodes[2][1]} C232,60 248,48 262,40" stroke-dasharray="1.5 3" stroke-width=".8"/>` + `<line x1="262" y1="40" x2="270" y2="56" stroke-width=".7"/>` + person(262, 40, 6, C.parch) +
    `<path class="dash" d="M${nodes[3][0]},${nodes[3][1]} C246,108 262,92 278,84" stroke-dasharray="1.5 3" stroke-width=".8"/>` + `<line x1="278" y1="84" x2="283" y2="99" stroke-width=".7"/>` + person(278, 84, 4.5, C.parch);
  return {
    svg: leaf + mirror(leaf) + `<path d="M150,280 C153,240 146,200 150,126" stroke="${C.olive}" stroke-width="2.4"/>` + edges + rays + drift + nodeSvg + `<circle cx="${cx}" cy="${cy}" r="7" fill="${C.t1}"/><circle cx="${cx}" cy="${cy}" r="7" fill="${ST}" stroke="none"/>`,
    parts: [[nodes[10][0], nodes[10][1], "L", 70, "contact (achene)"], [nodes[4][0] + 6, nodes[4][1], "R", 176, "a close one"], [262, 34, "R", 22, "drifting seed"], [96, 246, "L", 250, "basal rosette"], [118, 150, "L", 148, "shared thread"]],
  };
}

// ---------- VI. Flight award tracker: a swallow-jet ----------
function flight() {
  const wing = `<path d="M180,142 C162,110 136,72 112,44 L96,44 C110,80 126,114 138,142Z" fill="${C.parch}"/><path d="M180,142 C162,110 136,72 112,44 L104,44 C120,80 140,114 160,142Z" fill="${H}" stroke="none"/>` +
    `<g stroke-width=".7"><line x1="132" y1="120" x2="158" y2="118"/><line x1="122" y1="98" x2="146" y2="96"/><line x1="112" y1="76" x2="133" y2="74"/></g>` +
    `<ellipse cx="140" cy="108" rx="5" ry="10" fill="${C.t1}" transform="rotate(-32 140 108)"/>` +
    `<path d="M80,148 L62,128 L55,130 L66,148Z" fill="${C.t1}"/>` +
    `<path class="dash" d="M96,44 L22,40" stroke-dasharray="1 4" stroke-width="1.4"/>`;
  let windows = "";
  for (let x = 116; x <= 220; x += 10) windows += `<circle cx="${x}" cy="150" r="2.2" fill="${C.sage}" stroke-width=".7"/>`;
  return {
    svg: wing + `<g transform="matrix(1 0 0 -1 0 300)">${wing}</g>` +
      `<path d="M60,147 L22,114 L34,140 L50,150 L34,160 L22,186 L60,153Z" fill="${C.t1}"/><path d="M60,147 L22,114 L34,140 L50,150Z" fill="${H}" stroke="none"/>` +
      `<path d="M55,150 C70,138 200,136 240,146 C252,149 252,151 240,154 C200,164 70,162 55,150Z" fill="${C.parch}"/><path d="M60,151 C90,158 200,160 240,154 C200,164 70,162 55,150Z" fill="${H2}" stroke="none"/>` +
      windows + `<path d="M240,146 L264,150 L240,154Z" fill="${C.ox}"/><circle cx="232" cy="148.5" r="2.6" fill="${C.ink}"/>` +
      [30, 46, 62, 78].map((x) => `<text x="${x}" y="36" font-size="7" fill="${C.ox}" stroke="none" text-anchor="middle">+</text>`).join(""),
    parts: [[118, 62, "L", 66, "swept primaries"], [196, 150, "R", 176, "cabin windows"], [30, 128, "L", 120, "forked tail"], [258, 150, "R", 140, "beak (nose cone)"], [50, 40, "L", 26, "points contrail"]],
  };
}

// ---------- VII. Personal AI agent: a hermit crab in a tiny home server ----------
function agent() {
  let vents = "";
  for (let x = 196; x <= 248; x += 6) vents += `<line x1="${x}" y1="122" x2="${x}" y2="140" stroke-width=".8"/>`;
  return {
    svg:
      `<path d="M28,256 Q150,250 288,256"/>` +
      `<path d="M280,196 C296,212 286,238 296,250" stroke-width="1.6"/><rect x="290" y="248" width="9" height="7" rx="1" fill="${C.t1}"/>` +
      `<path d="M140,110 L160,92 L280,92 L260,110Z" fill="${C.t1}"/><path d="M260,110 L280,92 L280,202 L260,220Z" fill="${C.parch}"/><path d="M260,110 L280,92 L280,202 L260,220Z" fill="${H}" stroke="none"/>` +
      `<rect x="140" y="110" width="120" height="110" rx="3" fill="${C.parch}"/>` + vents +
      `<circle cx="158" cy="130" r="6"/><path d="M158,126 V130" stroke-width="1.1"/><circle cx="174" cy="130" r="2.2" fill="${C.ox}"/>` +
      `<rect x="152" y="152" width="10" height="5" rx="1"/><rect x="152" y="162" width="10" height="5" rx="1"/><line x1="180" y1="206" x2="248" y2="206" stroke-width=".6"/>` +
      `<g stroke-width="1.6"><polyline points="122,206 106,232 96,256"/><polyline points="134,210 126,236 120,256"/><polyline points="146,210 150,234 152,256"/></g>` +
      `<ellipse cx="124" cy="192" rx="30" ry="22" fill="${C.kraft}"/><path d="M98,184 A30,22 0 0 0 124,214 L124,192Z" fill="${H}" stroke="none"/>` +
      `<line x1="112" y1="174" x2="100" y2="134"/><line x1="126" y1="172" x2="122" y2="128"/>` +
      `<rect x="86" y="120" width="26" height="17" rx="3" fill="${C.forest}"/>${txt(99, 132, 9, "&gt;_", C.sage, 700)}` +
      `<rect x="110" y="113" width="26" height="17" rx="3" fill="${C.forest}"/>${txt(123, 125, 9, "&gt;_", C.sage, 700)}` +
      `<polyline points="100,196 72,204 60,190" stroke-width="2.4"/>` +
      `<path d="M62,192 C46,168 26,182 36,202 C42,212 56,210 62,200Z" fill="${C.ox}"/><path d="M58,200 C48,210 34,212 30,204" stroke-width="1.4"/>` +
      `<polyline points="106,208 86,222 78,214" stroke-width="2"/><path d="M80,215 C72,206 64,212 68,220 C72,226 80,222 80,215Z" fill="${C.ox}"/>`,
    parts: [[232, 100, "R", 80, "server shell"], [92, 122, "L", 112, "prompt eyes"], [34, 196, "L", 190, "chela"], [174, 130, "R", 140, "status lamp"], [294, 232, "R", 236, "tether"]],
  };
}

// ---------- VIII. Time Travel: an ammonite coiled like a clock ----------
function timetravel() {
  const cx = 145, cy = 145, b = Math.log(2.1) / (2 * Math.PI), max = 6 * Math.PI, R = 104, a = R / Math.exp(b * max);
  const P = (t) => [f(cx + a * Math.exp(b * t) * Math.cos(t)), f(cy + a * Math.exp(b * t) * Math.sin(t))];
  const pts = (t1, t2, n = 60) => Array.from({ length: n + 1 }, (_, i) => P(t1 + ((t2 - t1) * i) / n).join(","));
  const band = (t1, t2, fill) => `<polygon points="${[...pts(t1, t2), ...pts(t1 - 2 * Math.PI, t2 - 2 * Math.PI).reverse()].join(" ")}" fill="${fill}" stroke="none"/>`;
  let ribs = "";
  for (let t = 2 * Math.PI + 0.3; t < max; t += Math.PI / 7) {
    const [x1, y1] = P(t), [x2, y2] = P(t - 2 * Math.PI), [mx, my] = P(t - 2 * Math.PI + 0.25);
    ribs += `<path d="M${x1},${y1} Q${f((x1 + mx) / 2 + (mx - x2))},${f((y1 + my) / 2 + (my - y2))} ${x2},${y2}" stroke-width=".8"/>`;
  }
  let ticks = "";
  for (let k = 0; k < 12; k++) { const an = (k * Math.PI) / 6; ticks += `<line x1="${f(cx + 9 * Math.cos(an))}" y1="${f(cy + 9 * Math.sin(an))}" x2="${f(cx + 11 * Math.cos(an))}" y2="${f(cy + 11 * Math.sin(an))}" stroke-width=".7"/>`; }
  const numerals = [["XII", -Math.PI / 2], ["III", 0.001], ["VI", Math.PI / 2], ["IX", Math.PI]]
    .map(([t, an]) => txt(f(cx + 118 * Math.cos(an)), f(cy + 118 * Math.sin(an) + 3), 9, t, C.olive, 600)).join("");
  const [ax, ay] = P(max), [bx, by] = P(max - 2 * Math.PI);
  const tent = [0, 1, 2, 3].map((i) => { const x = bx + 8 + i * ((ax - bx - 12) / 3); return `<path d="M${f(x)},${ay + 2} C${f(x - 2)},${ay + 30 + i * 6} ${f(x - 16)},${ay + 40 + i * 4} ${f(x - 12)},${ay + 52 + i * 3} C${f(x - 9)},${ay + 58 + i * 3} ${f(x - 2)},${ay + 54 + i * 3} ${f(x - 5)},${ay + 49 + i * 3}" stroke-width="1.1"/>`; }).join("");
  return {
    svg: tent + band(4 * Math.PI, max, C.t1) + band(2 * Math.PI, 4 * Math.PI, C.parch) + band(4 * Math.PI + 0.4, 5 * Math.PI, H) + band(2 * Math.PI + 0.4, 3 * Math.PI, H2) +
      ribs + `<polyline points="${pts(0.6, max, 260).join(" ")}"/><line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke-width="1.4"/>` +
      `<circle cx="${cx}" cy="${cy}" r="12" fill="${C.parch}"/>${ticks}<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 8}" stroke-width="1.2"/><line x1="${cx}" y1="${cy}" x2="${cx + 5.5}" y2="${cy + 2}" stroke-width="1.2" stroke="${C.ox}"/>` +
      `<circle cx="${f(ax - 10)}" cy="${ay + 10}" r="3" fill="${C.ink}"/>` + numerals,
    parts: [[P(5.2 * Math.PI)[0] + 4, P(5.2 * Math.PI)[1] + 3, "L", 104, "whorl (eras)"], [P(3.3 * Math.PI)[0], P(3.3 * Math.PI)[1], "R", 62, "septum"], [cx + 8, cy - 6, "R", 118, "clock umbo"], [bx + 12, ay + 40, "R", 212, "tentacles"]],
  };
}

// ---------- IX. Unciv controller support: a gamepad tortoise with a hex map shell ----------
function unciv() {
  const s = 12.5, r3 = Math.sqrt(3), inDome = (x, y) => y <= 172 && ((x - 150) / 88) ** 2 + ((y - 174) / 110) ** 2 <= 1;
  let hexes = "", city = null;
  const fills = [C.sage, C.t1, C.parch, C.sage, C.olive, C.parch, C.t1];
  for (let q = 0; q < 15; q++) for (let r = 0; r < 9; r++) {
    const x = 62 + q * 1.5 * s, y = 70 + r * r3 * s + (q % 2 ? (r3 * s) / 2 : 0);
    const vs = Array.from({ length: 6 }, (_, k) => [x + s * Math.cos((k * Math.PI) / 3), y + s * Math.sin((k * Math.PI) / 3)]);
    if (!vs.every(([vx, vy]) => inDome(vx, vy))) continue;
    const pts = vs.map(([vx, vy]) => `${f(vx)},${f(vy)}`).join(" "), h = (q * 7 + r * 13) % 7;
    hexes += `<polygon points="${pts}" fill="${fills[h]}" stroke-width=".8"/>` + (h === 4 ? `<polygon points="${pts}" fill="${H}" stroke="none"/>` : "") + (h === 1 && (q + r) % 3 === 0 ? `<polygon points="${pts}" fill="${ST}" stroke="none"/>` : "");
    if (!city && q === 7 && r >= 2) city = [f(x), f(y)];
  }
  const [qx, qy] = city || [150, 110];
  const cityG = `<rect x="${qx - 5}" y="${qy - 4}" width="10" height="8" fill="${C.ox}" stroke-width=".8"/><path d="M${qx - 6},${qy - 4} L${qx},${qy - 10} L${qx + 6},${qy - 4}Z" fill="${C.ox}" stroke-width=".8"/>`;
  let scutes = "";
  for (let x = 68; x < 236; x += 12) scutes += `<line x1="${x}" y1="175" x2="${x}" y2="185" stroke-width=".7"/>`;
  return {
    svg:
      `<path d="M28,247 Q150,242 272,247"/>` +
      `<path d="M62,180 L40,186 L60,190Z" fill="${C.t1}"/>` +
      `<path d="M236,178 C254,170 262,160 268,152" stroke-width="10" stroke="${C.ink}"/><path d="M236,178 C254,170 262,160 268,152" stroke-width="7.4" stroke="${C.t1}"/>` +
      `<ellipse cx="276" cy="148" rx="15" ry="10" fill="${C.t1}" transform="rotate(-15 276 148)"/><circle cx="281" cy="144" r="2.2" fill="${C.ink}"/><path d="M276,155 Q284,155 289,151" stroke-width=".8"/>` +
      `<path d="M70,186 L230,186 C250,186 262,200 262,222 C262,244 248,250 238,246 C226,242 222,228 210,226 L90,226 C78,228 74,242 62,246 C52,250 38,244 38,222 C38,200 50,186 70,186Z" fill="${C.parch}"/>` +
      `<path d="M38,222 C38,200 50,186 70,186 L80,186 C62,196 56,210 58,240 C52,248 38,244 38,222Z" fill="${H}" stroke="none"/>` +
      `<g stroke-width=".9"><line x1="52" y1="247" x2="50" y2="252"/><line x1="58" y1="247" x2="58" y2="252"/><line x1="64" y1="246" x2="66" y2="251"/><line x1="236" y1="246" x2="234" y2="251"/><line x1="242" y1="247" x2="242" y2="252"/><line x1="248" y1="247" x2="250" y2="252"/></g>` +
      `<path d="M66,200 h8 v6 h6 v8 h-6 v6 h-8 v-6 h-6 v-8 h6Z" fill="${C.ink}" stroke="none"/>` +
      `<circle cx="230" cy="200" r="4" fill="${C.ox}"/><circle cx="239" cy="209" r="4" fill="${C.sage}"/><circle cx="230" cy="218" r="4" fill="${C.parch}"/><circle cx="221" cy="209" r="4" fill="${C.t1}"/>` +
      `<circle cx="128" cy="212" r="7" fill="${C.t1}"/><circle cx="128" cy="212" r="2.5"/><circle cx="172" cy="212" r="7" fill="${C.t1}"/><circle cx="172" cy="212" r="2.5"/>` +
      `<path d="M58,175 L242,175 L238,186 L62,186Z" fill="${C.parch}"/>${scutes}` +
      `<path d="M62,175 C62,95 110,64 150,64 C190,64 238,95 238,175Z" fill="${C.kraft}"/>` + hexes + cityG +
      `<path d="M62,175 C62,95 110,64 150,64 C190,64 238,95 238,175Z" fill="none" stroke-width="1.6"/>`,
    parts: [[96, 120, "L", 100, "hex carapace"], [qx + 6, qy - 4, "R", 70, "capital scute"], [70, 210, "L", 214, "d-pad plastron"], [242, 209, "R", 222, "face buttons"], [282, 144, "R", 128, "player-one head"]],
  };
}

export const SPECIMENS = { memex, hard17, mosswick, monoco, lumiere, flight, agent, timetravel, unciv };

export function specimenSVG(key, { labels = false, narrow = false, title = "" } = {}) {
  const sp = SPECIMENS[key]();
  let vb = "0 0 300 300", lab = "";
  if (labels) {
    vb = narrow ? "-30 -6 360 312" : "-118 4 536 296";
    lab = sp.parts.map(([px, py, side, ly, text], i) => {
      const L = side === "L";
      const lx = L ? (narrow ? -12 : -6) : (narrow ? 312 : 306);
      const ex = L ? lx + 10 : lx - 10;
      const t = narrow ? String.fromCharCode(97 + i) : text;
      return `<g class="lbl"><circle cx="${f(px)}" cy="${f(py)}" r="1.9" fill="${C.ink}"/><polyline points="${f(px)},${f(py)} ${ex},${ly} ${lx},${ly}" fill="none" stroke="${C.ink}" stroke-width=".7"/><text x="${L ? lx - 4 : lx + 4}" y="${ly + 4}" text-anchor="${L ? "end" : "start"}" class="${narrow ? "lbl-k" : "lbl-t"}">${t}</text></g>`;
    }).join("");
  }
  return `<svg viewBox="${vb}" class="specimen" role="img" aria-label="${title}"><g class="sp-body" fill="none" stroke="${C.ink}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${sp.svg}</g>${lab}</svg>`;
}
export const partsOf = (key) => SPECIMENS[key]().parts.map((p) => p[4]);
