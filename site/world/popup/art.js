// r3-06: the folder cover's two printed faces, drawn into canvases. The same front canvas is shown
// in the HTML (the closed folder flying in from the landmark) and used as the WebGL texture (the
// cover swinging open), so the hand-over between the two is invisible. Labels only, no copy.
const KR_L = '#cfae7c', KR = '#b8925d', KR_D = '#8e6a3a', INK = '#1f2a44', OX = '#9b3d2e', PAPER = '#f7f2e4';
const MOSS = { void: '#0a110c', v4: '#152217', sage: '#aebf8f', cream: '#f4e9cc', lamp: '#f5a84e' };
const FONT = '"Space Grotesk", system-ui, sans-serif';

export const fontsReady = () => Promise.all(['700 40px', '600 20px', '500 20px'].map((f) => document.fonts.load(`${f} "Space Grotesk"`).catch(() => {})));

function size(cv, w, h, dpr) {
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return g;
}
function fibres(g, w, h, a = 0.05, seed = 1) {
  let s = seed * 9301 + 49297;
  const R = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  g.save();
  for (let x = 0; x < w; x += 2 + R() * 5) { g.fillStyle = `rgba(90, 60, 25, ${a * (0.4 + R())})`; g.fillRect(x, 0, 1 + R() * 1.4, h); }
  for (let i = 0; i < w * h / 900; i++) { g.fillStyle = `rgba(${R() > 0.5 ? '255, 240, 210' : '70, 45, 15'}, ${0.05 + R() * 0.07})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 0.8); }
  g.restore();
}
function spaced(g, text, x, y, sp) {
  // letter-spaced text, centred on x
  const chars = [...text]; let wsum = 0;
  const ws = chars.map((c) => { const m = g.measureText(c).width; wsum += m + sp; return m; });
  let cx = x - (wsum - sp) / 2;
  chars.forEach((c, i) => { g.fillText(c, cx + ws[i] / 2, y); cx += ws[i] + sp; });
}

/** The outside of the cover: the file's label and an OPEN stamp. */
export function drawFront(cv, p, w, h, dpr, dev) {
  const g = size(cv, w, h, dpr);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (dev) {
    g.fillStyle = MOSS.v4; g.fillRect(0, 0, w, h);
    g.strokeStyle = MOSS.sage; g.globalAlpha = 0.55; g.lineWidth = 1; g.strokeRect(0.5, 0.5, w - 1, h - 1); g.globalAlpha = 1;
    g.fillStyle = MOSS.cream; g.font = `600 ${Math.min(30, w / 11)}px ${FONT}`;
    spaced(g, p.name.toUpperCase(), w / 2, h * 0.44, 4);
    g.fillStyle = MOSS.sage; g.font = `500 13px ${FONT}`;
    g.fillText(`~/projects/${p.slug}  ·  closed`, w / 2, h * 0.44 + 34);
    g.strokeStyle = MOSS.lamp; g.fillStyle = MOSS.lamp; g.lineWidth = 1;
    g.strokeRect(w - 118, h - 52, 88, 26); g.font = `600 12px ${FONT}`; g.fillText('$ open', w - 74, h - 39);
    return cv;
  }
  g.fillStyle = KR_L; g.fillRect(0, 0, w, h);
  const rg = g.createRadialGradient(w * 0.7, h * 0.3, 10, w * 0.7, h * 0.3, Math.max(w, h) * 0.7);
  rg.addColorStop(0, 'rgba(255, 240, 210, 0.28)'); rg.addColorStop(1, 'rgba(255, 240, 210, 0)');
  g.fillStyle = rg; g.fillRect(0, 0, w, h);
  fibres(g, w, h, 0.06, 3);
  g.strokeStyle = 'rgba(90, 60, 25, 0.3)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, w - 1, h - 1);
  // the label slip
  const lw = Math.min(w * 0.62, 320), lh = 92;
  g.save(); g.translate(w / 2, h * 0.42); g.rotate(-0.026);
  g.fillStyle = 'rgba(40, 28, 12, 0.25)'; g.fillRect(-lw / 2 + 1, -lh / 2 + 2, lw, lh);
  g.fillStyle = PAPER; g.fillRect(-lw / 2, -lh / 2, lw, lh);
  g.fillStyle = INK; g.font = `700 ${Math.min(32, lw / 8)}px ${FONT}`;
  spaced(g, p.name.toUpperCase(), 0, -10, 4);
  g.globalAlpha = 0.7; g.font = `600 11px ${FONT}`; spaced(g, 'PROJECTS', 0, 24, 3.5); g.globalAlpha = 1;
  g.restore();
  // the stamp
  g.save(); g.translate(w - 78, h - 44); g.rotate(-0.14);
  g.strokeStyle = OX; g.lineWidth = 2; g.strokeRect(-40, -14, 80, 28);
  g.fillStyle = OX; g.font = `700 13px ${FONT}`; spaced(g, 'OPEN', 0, 1, 4);
  g.restore();
  return cv;
}

/** The inside of the cover: kraft, darker toward the fold, a printed caption and (desktop) the
 *  contents slip. The pop-up stands on it. `gutter` is the side the fold is on. */
export function drawInside(cv, p, w, h, dpr, dev, { gutter = 'right', tabs = [], pieces = 0 } = {}) {
  const g = size(cv, w, h, dpr);
  if (dev) {
    g.fillStyle = MOSS.void; g.fillRect(0, 0, w, h);
    g.strokeStyle = MOSS.sage; g.lineWidth = 1;
    g.globalAlpha = 0.09;
    for (let x = 12; x < w; x += 24) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); g.stroke(); }
    for (let y = h - 12; y > 0; y -= 24) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); }
    g.globalAlpha = 0.5; g.strokeRect(0.5, 0.5, w - 1, h - 1); g.globalAlpha = 1;
    g.fillStyle = MOSS.sage; g.font = `500 12px ${FONT}`; g.textBaseline = 'top';
    g.fillText(`// ${p.slug}/popup.mesh · ${pieces} cards · hinged`, 18, 18);
    g.fillStyle = MOSS.lamp; g.fillText('u = cover angle', 18, 36);
    return cv;
  }
  g.fillStyle = KR; g.fillRect(0, 0, w, h);
  fibres(g, w, h, 0.05, 7);
  const sh = gutter === 'right' ? g.createLinearGradient(w, 0, w * 0.82, 0) : g.createLinearGradient(0, h, 0, h * 0.84);
  sh.addColorStop(0, 'rgba(60, 40, 15, 0.3)'); sh.addColorStop(1, 'rgba(60, 40, 15, 0)');
  g.fillStyle = sh; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(90, 60, 25, 0.3)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, w - 1, h - 1);
  // printed caption, top left (labels only)
  g.fillStyle = 'rgba(31, 42, 68, 0.72)'; g.textBaseline = 'top'; g.textAlign = 'left';
  g.font = `700 11px ${FONT}`;
  const cap = `${p.name.toUpperCase()}  ·  POP-UP MODEL`;
  let x = 20; for (const c of cap) { g.fillText(c, x, 20); x += g.measureText(c).width + 2.4; }
  g.fillStyle = 'rgba(31, 42, 68, 0.25)'; g.fillRect(20, 38, Math.min(220, x - 20), 1);
  // the contents slip, tucked in the corner (desktop only: the phone's cover is shorter)
  if (tabs.length && gutter === 'right' && h > 520) {
    g.save(); g.translate(w - 34 - 170, 46); g.rotate(0.026);
    g.fillStyle = 'rgba(40, 28, 12, 0.25)'; g.fillRect(2, 3, 170, 34 + tabs.length * 22);
    g.fillStyle = PAPER; g.fillRect(0, 0, 170, 34 + tabs.length * 22);
    g.fillStyle = INK; g.font = `700 10px ${FONT}`; let xx = 16; for (const c of 'CONTENTS') { g.fillText(c, xx, 14); xx += g.measureText(c).width + 2.6; }
    g.fillStyle = 'rgba(31, 42, 68, 0.3)'; g.fillRect(16, 30, 138, 1);
    g.fillStyle = INK; g.font = `500 13px ${FONT}`;
    tabs.forEach((t, i) => g.fillText(t, 16, 38 + i * 22));
    g.restore();
  }
  void KR_D;
  return cv;
}
