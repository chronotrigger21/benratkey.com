// Project data and flat box-art compositions (SVG strings).
// Each box is printed in two flat inks on its card stock, like a screen-printed sleeve.

const CREAM = "#f4ecda";
export const PROJECTS = [
  { id: "memex", title: "Memex", genre: "Media tracker", url: "memex",
    base: "#efe6d2", paper: "#e9dfc7", a: "#6c5a8e", b: "#7a2e28", spine: "#6c5a8e" },
  { id: "hard17", title: "Hard 17", genre: "Strategy trainer", url: "hard17.benratkey.com",
    base: "#c9a878", paper: "#d4b78b", a: "#2b2a2e", b: "#c2443a", spine: "#2b2a2e" },
  { id: "mosswick", title: "Mosswick", genre: "Mushroom game", url: "mosswick.benratkey.com",
    base: "#efe6d2", paper: "#e6dcc2", a: "#6f7446", b: "#c86a32", spine: "#2f3b26" },
  { id: "monoco", title: "Monoco", genre: "Task manager", url: "monoco",
    base: "#d6d2cb", paper: "#e2ded7", a: "#6c5a8e", b: "#c2443a", spine: "#6c5a8e" },
  { id: "lumiere", title: "Lumiere", genre: "Personal CRM", url: "lumiere",
    base: "#e8dcc0", paper: "#efe5cf", a: "#2b2a2e", b: "#e8963c", spine: "#b9692a" },
  { id: "flight", title: "Flight award tracker", genre: "Award search", url: "flight",
    base: "#c9a878", paper: "#d8bf96", a: "#4f5d6e", b: "#c2443a", spine: "#4f5d6e" },
  { id: "agent", title: "Personal AI agent", genre: "Home-server agent", url: "agent", dark: true,
    base: "#2b2a2e", paper: "#34313a", a: "#a3ae8a", b: "#ece3cc", spine: "#a3ae8a" },
  { id: "timetravel", title: "Time Travel", genre: "History simulation", url: "time-travel",
    base: "#efe6d2", paper: "#e5d9bd", a: "#6f7446", b: "#7a2e28", spine: "#7a2e28" },
  { id: "unciv", title: "Unciv controller support", genre: "Controller fork", url: "unciv",
    base: "#c9a878", paper: "#d6bc92", a: "#6c5a8e", b: "#2f3b26", spine: "#6c5a8e" },
];
PROJECTS.forEach((p, i) => { p.no = i + 1; p.cat = "BR-" + String(i + 1).padStart(3, "0"); });

let uid = 0;
export function art(p) {
  const u = "a" + (++uid);
  const { paper, a, b } = p;
  const ht = (col, r = 1.1, s = 5) =>
    `<pattern id="ht${u}${col.slice(1)}" width="${s}" height="${s}" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="${col}"/></pattern>`;
  const H = (col) => `url(#ht${u}${col.slice(1)})`;
  const defs = `<defs>${ht(a)}${ht(b)}</defs>`;
  let g = "";
  switch (p.id) {
    case "memex": {
      g += `<circle cx="132" cy="66" r="50" fill="${b}"/>`;
      g += `<rect x="0" y="96" width="200" height="54" fill="${H(a)}" opacity=".55"/>`;
      const hs = [62, 84, 54, 92, 70, 80, 58, 88];
      hs.forEach((h, i) => {
        const x = 22 + i * 15;
        const lean = i === 5 ? ` transform="rotate(10 ${x + 6} 124)"` : "";
        g += `<g${lean}><rect x="${x}" y="${124 - h}" width="12" height="${h}" fill="${i % 3 === 1 ? b : a}"/><rect x="${x}" y="${132 - h}" width="12" height="3" fill="${paper}"/></g>`;
      });
      g += `<rect x="14" y="124" width="172" height="5" fill="${a}"/>`;
      break;
    }
    case "hard17": {
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
        const f = (r * 7 + c * 3) % 5;
        g += `<rect x="${118 + c * 12}" y="${14 + r * 12}" width="10" height="10" fill="${f === 0 ? b : a}" opacity="${f === 0 ? 1 : f < 3 ? 0.75 : 0.18}"/>`;
      }
      g += `<g transform="rotate(-12 54 82)"><rect x="24" y="40" width="58" height="84" rx="6" fill="${CREAM}" stroke="${a}" stroke-width="3"/><rect x="31" y="47" width="44" height="70" rx="3" fill="${H(a)}"/></g>`;
      g += `<g transform="rotate(7 90 78)"><rect x="60" y="34" width="62" height="88" rx="6" fill="${CREAM}" stroke="${a}" stroke-width="3"/><text x="91" y="92" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="38" fill="${b}">17</text></g>`;
      g += `<circle cx="160" cy="118" r="18" fill="${b}"/><circle cx="160" cy="118" r="12" fill="none" stroke="${CREAM}" stroke-width="2.5" stroke-dasharray="4 3"/>`;
      break;
    }
    case "mosswick": {
      g += `<circle cx="154" cy="38" r="20" fill="${b}" opacity=".85"/>`;
      g += `<ellipse cx="30" cy="168" rx="96" ry="58" fill="${H(a)}"/>`;
      g += `<ellipse cx="120" cy="176" rx="130" ry="62" fill="${a}"/>`;
      g += `<rect x="88" y="76" width="22" height="42" rx="8" fill="${CREAM}"/>`;
      g += `<path d="M62 84 A37 32 0 0 1 136 84 Z" fill="${b}"/>`;
      g += [[80, 70, 5], [100, 62, 4], [118, 74, 5], [96, 78, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CREAM}"/>`).join("");
      g += `<rect x="150" y="104" width="9" height="16" rx="3" fill="${CREAM}"/><path d="M141 107 A14 12 0 0 1 168 107 Z" fill="${b}"/>`;
      g += `<rect x="42" y="110" width="7" height="12" rx="3" fill="${CREAM}"/><path d="M35 112 A11 9 0 0 1 56 112 Z" fill="${CREAM}" stroke="${b}" stroke-width="2"/>`;
      break;
    }
    case "monoco": {
      g += `<polygon points="120,0 200,0 200,150 40,150" fill="${H(a)}" opacity=".6"/>`;
      for (let i = 0; i < 3; i++) {
        const y = 30 + i * 34;
        g += `<rect x="34" y="${y}" width="20" height="20" rx="3" fill="${paper}" stroke="${a}" stroke-width="3.5"/>`;
        g += `<rect x="66" y="${y + 7}" width="${92 - i * 20}" height="7" rx="3" fill="${a}"/>`;
        if (i < 2) g += `<path d="M37 ${y + 9} l7 8 l13 -16" fill="none" stroke="${b}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      g += `<circle cx="168" cy="28" r="9" fill="${b}"/>`;
      break;
    }
    case "lumiere": {
      const nodes = [[38, 38, 8], [44, 112, 10], [96, 132, 6], [160, 120, 9], [168, 40, 7], [104, 22, 5], [22, 78, 5]];
      nodes.forEach(([x, y], i) => {
        g += `<line x1="100" y1="75" x2="${x}" y2="${y}" stroke="${a}" stroke-width="2"/>`;
        const [x2, y2] = nodes[(i + 1) % nodes.length];
        if (i % 2 === 0) g += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${a}" stroke-width="1.5" stroke-dasharray="3 4"/>`;
      });
      for (let k = 0; k < 14; k++) {
        const t = (k / 14) * Math.PI * 2;
        g += `<line x1="${100 + Math.cos(t) * 30}" y1="${75 + Math.sin(t) * 30}" x2="${100 + Math.cos(t) * 40}" y2="${75 + Math.sin(t) * 40}" stroke="${b}" stroke-width="3" stroke-linecap="round"/>`;
      }
      g += `<circle cx="100" cy="75" r="24" fill="${b}"/>`;
      nodes.forEach(([x, y, r], i) => {
        g += i % 3 === 0 ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${paper}" stroke="${a}" stroke-width="3"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/>`;
      });
      break;
    }
    case "flight": {
      g += `<circle cx="156" cy="36" r="15" fill="${b}"/>`;
      g += `<path d="M0 150 L0 126 Q100 112 200 126 L200 150 Z" fill="${H(a)}"/>`;
      [128, 136, 144].forEach((y, i) => (g += `<rect x="${10 + i * 14}" y="${y}" width="${180 - i * 28}" height="2" fill="${a}"/>`));
      g += `<path d="M24 116 Q100 -6 178 116" fill="none" stroke="${a}" stroke-width="3" stroke-dasharray="7 5"/>`;
      g += `<circle cx="24" cy="116" r="7" fill="${a}"/><circle cx="178" cy="116" r="7" fill="${paper}" stroke="${a}" stroke-width="3"/>`;
      g += `<polygon points="88,48 116,56 88,64 94,56" fill="${b}"/>`;
      break;
    }
    case "agent": {
      g += `<rect x="0" y="108" width="200" height="42" fill="${H(a)}" opacity=".5"/>`;
      g += `<rect x="20" y="26" width="112" height="78" rx="8" fill="none" stroke="${a}" stroke-width="3"/>`;
      g += `<line x1="20" y1="40" x2="132" y2="40" stroke="${a}" stroke-width="3"/>`;
      g += `<circle cx="29" cy="33" r="2.5" fill="${b}"/><circle cx="37" cy="33" r="2.5" fill="${a}"/>`;
      g += `<text x="32" y="72" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="24" fill="${b}">&gt;_</text>`;
      g += `<rect x="32" y="82" width="56" height="4" rx="2" fill="${a}"/><rect x="32" y="91" width="34" height="4" rx="2" fill="${a}" opacity=".6"/>`;
      for (let i = 0; i < 3; i++) g += `<rect x="148" y="${44 + i * 22}" width="38" height="18" rx="3" fill="${a}"/><circle cx="178" cy="${53 + i * 22}" r="2.5" fill="${i === 1 ? "#e8963c" : b}"/><rect x="154" y="${51 + i * 22}" width="14" height="3" fill="${p.base}"/>`;
      g += `<path d="M132 64 H148" stroke="${b}" stroke-width="2" stroke-dasharray="3 3"/>`;
      break;
    }
    case "timetravel": {
      [62, 48, 34, 20].forEach((r, i) => (g += `<circle cx="66" cy="76" r="${r}" fill="none" stroke="${a}" stroke-width="${i === 0 ? 3 : 2}" ${i % 2 ? 'stroke-dasharray="4 5"' : ""}/>`));
      g += `<circle cx="66" cy="76" r="7" fill="${a}"/>`;
      g += `<rect x="110" y="20" width="64" height="6" rx="3" fill="${a}"/><rect x="110" y="126" width="64" height="6" rx="3" fill="${a}"/>`;
      g += `<polygon points="116,28 168,28 142,76" fill="${b}"/><polygon points="116,124 168,124 142,76" fill="${H(b)}"/>`;
      g += `<polygon points="130,124 154,124 142,106" fill="${b}"/>`;
      break;
    }
    case "unciv": {
      const s = 13, w = Math.sqrt(3) * s;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
        const cx = 14 + c * w + (r % 2 ? w / 2 : 0), cy = 14 + r * s * 1.5;
        const pts = Array.from({ length: 6 }, (_, k) => { const t = Math.PI / 6 + k * Math.PI / 3; return `${(cx + Math.cos(t) * s).toFixed(1)},${(cy + Math.sin(t) * s).toFixed(1)}`; }).join(" ");
        const key = (r * 5 + c * 3) % 7;
        const fill = key === 0 ? b : key === 3 ? H(a) : "none";
        g += `<polygon points="${pts}" fill="${fill}" stroke="${a}" stroke-width="1.6"/>`;
      }
      g += `<g transform="translate(152 104)"><path d="M-9 -30 h18 v21 h21 v18 h-21 v21 h-18 v-21 h-21 v-18 h21 z" fill="${CREAM}" stroke="${a}" stroke-width="3.5" stroke-linejoin="round"/><circle r="5" fill="${b}"/></g>`;
      break;
    }
  }
  return `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs}<rect width="200" height="150" fill="${paper}"/>${g}</svg>`;
}

// Little insertion diagram printed on the inside of the lid.
export function lidDiagram(ink) {
  return `<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="10" y="52" width="100" height="22" rx="5" fill="none" stroke="${ink}" stroke-width="2"/><rect x="38" y="50" width="44" height="5" rx="2" fill="${ink}"/><rect x="42" y="8" width="36" height="38" rx="4" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="4 3"/><path d="M60 18 v18 m-6 -6 l6 6 l6 -6" fill="none" stroke="#c2443a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
