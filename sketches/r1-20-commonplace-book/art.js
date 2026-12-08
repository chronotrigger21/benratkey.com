// Drawn bits: flat UI "screenshot" placeholders, pencil scrawl marks, the leaf, the isometric doodle.
const F = `font-family="Space Grotesk, sans-serif"`;
const svg = (body, vb = "0 0 160 120") =>
  `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;

function hexGrid() {
  const r = 11, out = [], cols = ["#a3ae8a", "#c9a878", "#6f7446", "#b9c39a", "#dcc199", "#8c9a78"];
  let k = 0;
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 10; col++) {
      const cx = col * r * 1.732 + (row % 2 ? r * 0.866 : 0), cy = row * r * 1.5;
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + (i * Math.PI) / 3;
        pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
      }
      k = (k * 7 + 3 + row * 5 + col) % cols.length;
      out.push(`<polygon points="${pts.join(" ")}" fill="${cols[Math.abs(k)]}" stroke="#2f3b26" stroke-opacity=".35" stroke-width=".8"/>`);
    }
  }
  return out.join("");
}

export const THUMBS = {
  mosswick: svg(`
    <rect width="160" height="120" fill="#c8d3ad"/>
    <circle cx="128" cy="36" r="12" fill="#efe6d2" opacity=".7"/>
    <path d="M0 86 Q 40 74 80 84 T 160 80 V120 H0Z" fill="#6f7446"/>
    <path d="M0 98 Q 50 90 90 98 T 160 96 V120 H0Z" fill="#2f3b26" opacity=".5"/>
    <rect x="36" y="70" width="8" height="18" rx="3" fill="#efe6d2"/><path d="M27 73 Q40 52 53 73Z" fill="#7a2e28"/>
    <circle cx="36" cy="66" r="2" fill="#efe6d2"/><circle cx="45" cy="68" r="1.5" fill="#efe6d2"/>
    <rect x="104" y="60" width="10" height="27" rx="4" fill="#efe6d2"/><path d="M90 64 Q109 36 128 64Z" fill="#c9a878"/>
    <circle cx="102" cy="55" r="2.4" fill="#efe6d2"/><circle cx="114" cy="51" r="2" fill="#efe6d2"/>
    <rect x="70" y="78" width="5" height="9" rx="2" fill="#efe6d2"/><path d="M65 80 Q72.5 70 80 80Z" fill="#a3ae8a"/>
    <circle cx="60" cy="50" r="1.2" fill="#efe6d2"/><circle cx="84" cy="42" r="1" fill="#efe6d2"/><circle cx="140" cy="62" r="1.2" fill="#efe6d2"/>
    <rect width="160" height="14" fill="#2f3b26"/><circle cx="10" cy="7" r="3" fill="#e8963c"/>
    <rect x="18" y="5" width="34" height="4" rx="2" fill="#a3ae8a"/><rect x="122" y="4" width="32" height="6" rx="3" fill="#ece3cc"/>
    <rect x="48" y="104" width="64" height="12" rx="6" fill="#ece3cc"/>
    <circle cx="62" cy="110" r="3" fill="#6f7446"/><circle cx="80" cy="110" r="3" fill="#7a2e28"/><circle cx="98" cy="110" r="3" fill="#c9a878"/>`),

  hard17: svg(`
    <rect width="160" height="120" fill="#2f4a33"/>
    <ellipse cx="80" cy="0" rx="96" ry="78" fill="none" stroke="#ece3cc" stroke-opacity=".22" stroke-width="1.2"/>
    <text x="80" y="62" text-anchor="middle" ${F} font-size="6" letter-spacing="1.2" fill="#ece3cc" fill-opacity=".45">DEALER HITS SOFT 17</text>
    <rect x="62" y="12" width="17" height="24" rx="2" fill="#fbf8f0"/><text x="66" y="21" ${F} font-size="7" font-weight="700" fill="#7a2e28">A</text>
    <rect x="81" y="12" width="17" height="24" rx="2" fill="#7a2e28" stroke="#fbf8f0" stroke-width="1"/>
    <g transform="translate(64 68) rotate(-6)"><rect width="18" height="25" rx="2" fill="#fbf8f0"/><text x="4" y="9" ${F} font-size="7" font-weight="700" fill="#2b2a2e">9</text></g>
    <g transform="translate(78 67) rotate(5)"><rect width="18" height="25" rx="2" fill="#fbf8f0"/><text x="4" y="9" ${F} font-size="7" font-weight="700" fill="#7a2e28">7</text></g>
    <rect x="12" y="99" width="40" height="14" rx="4" fill="#ece3cc"/><text x="32" y="108.5" text-anchor="middle" ${F} font-size="6.5" font-weight="700" fill="#2f3b26">HIT</text>
    <rect x="60" y="99" width="40" height="14" rx="4" fill="#a3ae8a"/><text x="80" y="108.5" text-anchor="middle" ${F} font-size="6.5" font-weight="700" fill="#2f3b26">STAND</text>
    <rect x="108" y="99" width="40" height="14" rx="4" fill="#ece3cc"/><text x="128" y="108.5" text-anchor="middle" ${F} font-size="6.5" font-weight="700" fill="#2f3b26">DOUBLE</text>
    <rect x="128" y="8" width="24" height="9" rx="4.5" fill="#e8963c"/><text x="140" y="14.5" text-anchor="middle" ${F} font-size="5.5" font-weight="700" fill="#2f3b26">12 due</text>`),

  memex: svg(`
    <rect width="160" height="120" fill="#efe6d2"/>
    <rect width="28" height="120" fill="#2f3b26"/>
    <rect x="7" y="10" width="14" height="4" rx="2" fill="#a3ae8a"/><rect x="7" y="22" width="14" height="4" rx="2" fill="#ece3cc" opacity=".5"/>
    <rect x="7" y="32" width="14" height="4" rx="2" fill="#ece3cc" opacity=".5"/><rect x="7" y="42" width="14" height="4" rx="2" fill="#ece3cc" opacity=".5"/>
    <rect x="36" y="7" width="116" height="10" rx="5" fill="#e2d5b8"/>
    ${[["#c9a878", "#6f7446", "#7a2e28", "#a3ae8a"], ["#2f3b26", "#dcc199", "#a68456", "#8f7fb0"]]
      .map((row, j) => row.map((c, i) => `<rect x="${36 + i * 30}" y="${25 + j * 46}" width="24" height="33" rx="2" fill="${c}"/>
        <rect x="${36 + i * 30}" y="${61 + j * 46}" width="20" height="2.5" rx="1" fill="#2a2a22" opacity=".55"/>
        <rect x="${36 + i * 30}" y="${65.5 + j * 46}" width="13" height="2" rx="1" fill="#2a2a22" opacity=".3"/>`).join("")).join("")}`),

  monoco: svg(`
    <rect width="160" height="120" fill="#d6d2cb"/>
    <rect width="160" height="18" fill="#6c5a8e"/>
    <text x="10" y="12.5" ${F} font-size="8" font-weight="700" fill="#ece3cc">Today</text>
    <circle cx="146" cy="9" r="4" fill="#8f7fb0"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="9" y="${25 + i * 17}" width="142" height="13" rx="3" fill="#ebe8e2"/>
      <rect x="14" y="${28.5 + i * 17}" width="6.5" height="6.5" rx="1.5" fill="${i === 1 ? "#6c5a8e" : "none"}" stroke="#6c5a8e" stroke-width="1"/>
      ${i === 1 ? `<path d="M15.2 ${31.8 + i * 17} l1.6 1.6 l2.6 -3" stroke="#ece3cc" stroke-width="1" fill="none"/>` : ""}
      <rect x="26" y="${30 + i * 17}" width="${[70, 52, 88, 40, 64][i]}" height="3" rx="1.5" fill="#2b2a2e" opacity="${i === 1 ? 0.25 : 0.6}"/>
      ${i === 2 ? `<circle cx="143" cy="${31.5 + i * 17}" r="2.5" fill="#c2443a"/>` : ""}`).join("")}
    <circle cx="140" cy="106" r="9" fill="#c2443a"/><path d="M140 102 v8 M136 106 h8" stroke="#ece3cc" stroke-width="1.6"/>`),

  lumiere: svg(`
    <rect width="160" height="120" fill="#ece3cc"/>
    <g stroke="#6f7446" stroke-opacity=".55" stroke-width="1.1">
      <line x1="80" y1="60" x2="36" y2="30"/><line x1="80" y1="60" x2="128" y2="28"/><line x1="80" y1="60" x2="30" y2="88"/>
      <line x1="80" y1="60" x2="120" y2="92"/><line x1="36" y1="30" x2="30" y2="88"/><line x1="128" y1="28" x2="146" y2="62"/>
      <line x1="120" y1="92" x2="146" y2="62"/><line x1="80" y1="60" x2="80" y2="104"/></g>
    <circle cx="80" cy="60" r="10" fill="#e8963c"/>
    <circle cx="36" cy="30" r="6" fill="#2f3b26"/><circle cx="128" cy="28" r="6" fill="#7a2e28"/><circle cx="30" cy="88" r="6" fill="#a3ae8a"/>
    <circle cx="120" cy="92" r="6" fill="#6f7446"/><circle cx="146" cy="62" r="4.5" fill="#c9a878"/><circle cx="80" cy="104" r="4.5" fill="#2f3b26"/>
    <rect x="44" y="27" width="22" height="3" rx="1.5" fill="#2a2a22" opacity=".4"/><rect x="92" y="57" width="26" height="3" rx="1.5" fill="#2a2a22" opacity=".5"/>
    <rect x="38" y="85" width="20" height="3" rx="1.5" fill="#2a2a22" opacity=".4"/>`),

  flight: svg(`
    <rect width="160" height="120" fill="#efe6d2"/>
    <rect width="160" height="13" fill="#2f3b26"/><rect x="8" y="4.5" width="30" height="4" rx="2" fill="#ece3cc"/>
    <rect x="8" y="18" width="144" height="50" rx="3" fill="#dcd3bd"/>
    <path d="M14 52 q 14 -8 30 -2 t 30 -6 M90 30 q 20 -6 50 4" stroke="#a3ae8a" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>
    <path d="M26 56 Q 80 6 134 46" stroke="#7a2e28" stroke-width="1.3" fill="none" stroke-dasharray="3 3"/>
    <circle cx="26" cy="56" r="3" fill="#2f3b26"/><circle cx="134" cy="46" r="3" fill="#2f3b26"/>
    <path d="M78 30 l8 -2 l-3 4 z" fill="#2f3b26"/>
    ${[0, 1, 2].map((i) => `<rect x="8" y="${75 + i * 14}" width="${[60, 48, 54][i]}" height="3.5" rx="1.5" fill="#2a2a22" opacity=".6"/>
      <rect x="112" y="${73 + i * 14}" width="40" height="9" rx="4.5" fill="${["#a3ae8a", "#e2d5b8", "#a3ae8a"][i]}"/>
      <rect x="120" y="${76.5 + i * 14}" width="24" height="2.5" rx="1" fill="#2f3b26" opacity=".7"/>`).join("")}`),

  agent: svg(`
    <rect width="160" height="120" fill="#141a14"/>
    <rect width="160" height="12" fill="#1e271d"/>
    <circle cx="8" cy="6" r="2.2" fill="#7a2e28"/><circle cx="15" cy="6" r="2.2" fill="#e8963c"/><circle cx="22" cy="6" r="2.2" fill="#8c9a78"/>
    <text x="10" y="26" ${F} font-size="7" font-weight="600" fill="#e8963c">&gt;</text><rect x="18" y="21.5" width="62" height="3.5" rx="1.5" fill="#ece3cc"/>
    <rect x="18" y="32" width="96" height="3" rx="1.5" fill="#8c9a78" opacity=".8"/><rect x="18" y="40" width="74" height="3" rx="1.5" fill="#8c9a78" opacity=".8"/>
    <rect x="18" y="48" width="104" height="3" rx="1.5" fill="#8c9a78" opacity=".5"/>
    <rect x="18" y="58" width="120" height="16" rx="2" fill="none" stroke="#8c9a78" stroke-opacity=".5"/>
    <rect x="23" y="64" width="60" height="3" rx="1.5" fill="#ece3cc" opacity=".7"/>
    <text x="10" y="88" ${F} font-size="7" font-weight="600" fill="#e8963c">&gt;</text><rect x="18" y="83.5" width="40" height="3.5" rx="1.5" fill="#ece3cc"/>
    <rect x="62" y="82" width="5" height="7" fill="#e8963c"/>
    <rect x="8" y="104" width="144" height="9" rx="2" fill="#1e271d"/><rect x="12" y="107" width="30" height="3" rx="1.5" fill="#8c9a78" opacity=".6"/>`),

  timetravel: svg(`
    <rect width="160" height="120" fill="#e2d5b8"/>
    <text x="148" y="30" text-anchor="end" ${F} font-size="22" font-weight="700" fill="#7a2e28" letter-spacing="-0.5">1850</text>
    <text x="148" y="40" text-anchor="end" ${F} font-size="6" letter-spacing="1.4" fill="#2a2a22" opacity=".6">CE · YOU ARRIVE AT DUSK</text>
    <path d="M0 64 h14 v-10 h6 v-6 h4 v6 h8 v10 h10 v-16 l6 -6 l6 6 v16 h10 v-8 h12 v-4 h4 v4 h10 v8 h14 v-12 h8 v12 h38 V68 H0z" fill="#a68456"/>
    <rect y="64" width="160" height="4" fill="#6f7446" opacity=".6"/>
    <rect x="10" y="74" width="92" height="14" rx="7" fill="#fbf8f0"/><rect x="18" y="79.5" width="64" height="3" rx="1.5" fill="#2a2a22" opacity=".5"/>
    <rect x="58" y="94" width="92" height="14" rx="7" fill="#6f7446"/><rect x="66" y="99.5" width="56" height="3" rx="1.5" fill="#ece3cc" opacity=".85"/>`),

  unciv: svg(`
    ${hexGrid()}
    <circle cx="66" cy="56" r="6" fill="#7a2e28" stroke="#ece3cc" stroke-width="1.5"/>
    <path d="M90 44 l6 -10 l6 10z" fill="#2f3b26"/>
    <g transform="translate(108 86)"><rect width="44" height="24" rx="12" fill="#2b2a2e"/>
      <path d="M10 12 h8 M14 8 v8" stroke="#d6d2cb" stroke-width="2"/><circle cx="31" cy="9" r="2.4" fill="#c2443a"/><circle cx="35" cy="14" r="2.4" fill="#8f7fb0"/></g>
    <rect x="6" y="6" width="44" height="10" rx="3" fill="#2f3b26" opacity=".85"/><rect x="10" y="9.5" width="30" height="3" rx="1.5" fill="#ece3cc"/>`),
};

// ---- pencil scrawl ----
const P = (d, extra = "") => `<path pathLength="1" d="${d}" ${extra}/>`;
export const MARKS = {
  arrowR: { w: 58, h: 24, d: [P("M3 15 C 18 6, 34 20, 54 10"), P("M45 5 L55 10 L47 17")] },
  arrowL: { w: 58, h: 24, d: [P("M55 15 C 40 6, 24 20, 4 10"), P("M13 4 L3 10 L11 17")] },
  arrowDR: { w: 52, h: 40, d: [P("M4 4 C 10 22, 26 30, 46 34"), P("M36 28 L47 34 L37 39")] },
  arrowUp: { w: 26, h: 44, d: [P("M14 42 C 6 30, 20 18, 12 4"), P("M5 12 L12 3 L19 11")] },
  arrowDown: { w: 26, h: 44, d: [P("M12 3 C 4 16, 20 26, 13 40"), P("M5 32 L13 41 L20 33")] },
  circle: { w: 64, h: 38, d: [P("M34 5 C 54 3, 62 14, 58 24 C 52 36, 14 37, 6 24 C 0 12, 18 2, 42 7")] },
  under: { w: 100, h: 12, d: [P("M2 7 C 20 2, 30 11, 50 6 S 80 3, 97 7")] },
  under2: { w: 100, h: 14, d: [P("M2 5 C 30 2, 60 7, 97 4"), P("M8 11 C 36 8, 66 12, 92 10")] },
  star: { w: 30, h: 30, d: [P("M15 2 L18.5 11.5 L28 12 L20.5 18 L23.5 28 L15 22 L6.5 28.5 L9.5 18.5 L2 12.5 L12 11 L15.5 3.5")] },
  check: { w: 26, h: 22, d: [P("M3 12 L10 19 L24 3")] },
  bracket: { w: 16, h: 120, d: [P("M12 3 C 4 4, 8 30, 6 58 C 5 62, 2 60, 2 60 C 6 62, 4 90, 5 112 C 6 117, 10 117, 13 117")] },
  plane: { w: 170, h: 90, d: [P("M6 80 C 30 84, 50 60, 40 48 C 30 36, 14 54, 30 62 C 50 72, 80 50, 104 34", 'style="stroke-dasharray:.02 .025"'),
    P("M112 30 L160 8 L132 46 L124 34 Z"), P("M124 34 L160 8"), P("M124 34 L122 44 L130 40")] },
  mushroom: { w: 70, h: 64, d: [P("M8 34 C 10 10, 58 8, 62 34 C 50 38, 20 38, 8 34"), P("M28 36 C 26 46, 26 54, 24 60 L44 60 C 42 52, 42 44, 40 36"),
    P("M22 22 a3 3 0 1 0 0.1 0"), P("M40 16 a2.5 2.5 0 1 0 0.1 0"), P("M2 61 C 20 59, 50 63, 68 60")] },
};

export function markSVG(name, scale = 1) {
  const m = MARKS[name];
  return `<svg class="scrawl" width="${m.w * scale}" height="${m.h * scale}" viewBox="0 0 ${m.w} ${m.h}" aria-hidden="true">${m.d.join("")}</svg>`;
}

export const LEAF = `<svg viewBox="0 0 120 150" aria-hidden="true">
  <path d="M60 128 C 22 104, 14 52, 58 8 C 66 30, 104 46, 96 92 C 92 112, 74 124, 60 128 Z" fill="#878f50" opacity=".92"/>
  <path d="M60 128 C 70 120, 92 110, 96 92 C 98 80, 92 70, 86 64 C 80 90, 70 110, 60 128Z" fill="#9c7a45" opacity=".55"/>
  <path d="M58 8 C 30 40, 26 70, 34 92 C 40 60, 50 30, 58 8Z" fill="#b3b67a" opacity=".5"/>
  <g stroke="#5c6436" stroke-width="1.1" fill="none" opacity=".75" stroke-linecap="round">
    <path d="M61 146 C 60 110, 60 60, 58 12"/>
    <path d="M60 100 L 36 84 M60 86 L 32 66 M59 70 L 34 48 M59 54 L 42 34 M60 100 L 84 86 M60 84 L 88 68 M59 68 L 84 50 M59 52 L 74 36"/>
  </g></svg>`;

// isometric pencil doodle (colophon)
export function isoDoodle() {
  const s = 15, ox = 104, oy = 92;
  let seed = 7;
  const j = () => { seed = (seed * 9301 + 49297) % 233280; return (seed / 233280 - 0.5) * 1.1; };
  const pr = (x, y, z) => [ox + (x - y) * 0.866 * s + j(), oy + (x + y) * 0.5 * s - z * s + j()];
  const poly = (pts) => P("M" + pts.map((p) => pr(...p).map((v) => v.toFixed(1)).join(" ")).join(" L") + " Z");
  const box = (x0, y0, z0, x1, y1, z1) => [
    poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]),
    poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]),
    poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]),
  ].join("");
  const hatch = (x1, y0, y1, z0, z1, n) => {
    let o = "";
    for (let i = 1; i < n; i++) {
      const t = i / n, y = y0 + (y1 - y0) * t;
      const a = pr(x1, y, z0 + 0.08), b = pr(x1, y - 0.25, z1 - 0.08);
      o += P(`M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`, 'style="stroke-width:.8;opacity:.6"');
    }
    return o;
  };
  const dash = (a, b) => { const p = pr(...a), q = pr(...b); return `<path d="M${p[0]} ${p[1]} L${q[0]} ${q[1]}" style="stroke-width:.7;stroke-dasharray:3 3;opacity:.5"/>`; };
  return `<svg class="scrawl" viewBox="0 0 216 190" aria-hidden="true">
    ${box(-3, -2, 0, 3, 2.5, 0.6)}
    ${box(-2, -1.4, 0.6, 1, 1.6, 2.4)}
    ${hatch(1, -1.4, 1.6, 0.6, 2.4, 9)}
    ${box(1.4, -1.2, 0.6, 2.4, -0.2, 1.6)}
    ${hatch(2.4, -1.2, -0.2, 0.6, 1.6, 4)}
    ${box(-1.2, -0.8, 2.4, -0.2, 0.2, 3.3)}
    ${dash([3, 2.5, 0.6], [4.6, 2.5, 0.6])}${dash([3, -2, 0.6], [4.6, -2, 0.6])}
    ${dash([-0.2, 0.2, 3.3], [-0.2, 0.2, 4.8])}
    <text x="168" y="28" font-size="9" fill="currentColor" font-family="Space Grotesk, sans-serif">h = 3.3</text>
  </svg>`;
}

export const POSTMARK = `<svg width="52" height="40" viewBox="0 0 52 40" aria-hidden="true" fill="none" stroke="#3d2f1c" stroke-width="1.2">
  <circle cx="16" cy="20" r="13"/><circle cx="16" cy="20" r="9" stroke-dasharray="2 2"/>
  <path d="M30 12 q5 -3 10 0 t10 0 M30 20 q5 -3 10 0 t10 0 M30 28 q5 -3 10 0 t10 0"/></svg>`;

export const STAMP_ART = `<svg width="26" height="30" viewBox="0 0 26 30" aria-hidden="true">
  <path d="M5 16 C 6 4, 20 4, 21 16 C 16 18, 10 18, 5 16Z" fill="#7a2e28"/><rect x="11" y="16" width="4.5" height="10" rx="2" fill="#efe6d2"/>
  <circle cx="10" cy="11" r="1.3" fill="#efe6d2"/><circle cx="16" cy="9" r="1.1" fill="#efe6d2"/></svg>`;
