// r2-11: dev-mode palettes. Each palette is one set of WebGL colours (here) plus one set of CSS
// variables (style.css, html[data-pal]). Switching sets uniform values and one attribute: no
// rebuild, nothing per frame. Pick with ?palette=<name> or the ?debug panel; the choice lasts for
// the tab (sessionStorage), like the mode. index.html repeats the check before first paint.
//
// GL colour roles:
//   bg          clear colour and floor ground       grid / plus   floor lines and tile marks
//   voidTop/Side/Lamp   hidden-line face fills       lines[7]      edge colour per class:
//     t (tier rims), p (props), k (landmarks), cable, lamp, deco (other islands' decor), node
//   sel / hov   [tier rims and nodes, landmarks]    acc           blinking lights, beam, pulse
//   hot / warm  the flip's ignite (white-hot, then cooling into the edge colour)
//   glow        edge glow strength (x r1-03's)      glowTint      [rgb, amount] the glow leans to
//   lampCore / lampMid / lampA   the lamps' halo     ring*         the wavefront ring
export const PAL_KEY = 'r2-11:palette';
export const DEFAULT_PAL = 'blueprint';

export const PALETTES = {
  console: {
    label: 'Console',
    bg: '#1d1a23', grid: '#a99cc9', gridA: [0.08, 0.2], gridFine: 0, plus: '#ece8e1', plusA: 0.3,
    voidTop: '#28242f', voidSide: '#231f2a', voidLamp: '#ec5a4f',
    lines: ['#a99cc9', '#c9c2cc', '#ece8e1', '#8a82a3', '#ec5a4f', '#5f5873', '#ece8e1'],
    sel: ['#ec5a4f', '#ffb7ad'], hov: ['#e6dac3', '#fff8ea'], acc: '#ec5a4f',
    hot: '#fff6f8', warm: '#ffc6c0',
    glow: 0.85, glowTint: ['#ec5a4f', 0.0],
    lampCore: '#ff9a8f', lampMid: '#e0463c', lampA: 0.9,
    ringUnder: '#ec5a4f', ringBack: '#a99cc9', ringC: '#fff2f0', ringCBack: '#ece8e1',
  },
  blueprint: {
    label: 'Blueprint',
    bg: '#132436', grid: '#efe8d6', gridA: [0.07, 0.15], gridFine: 0.035, plus: '#efe8d6', plusA: 0.4,
    voidTop: '#1b2e42', voidSide: '#172a3d', voidLamp: '#b8463a',
    lines: ['#efe8d6', '#c5c8c4', '#fbf7ec', '#8e9ca8', '#e8604f', '#56636e', '#fbf7ec'],
    sel: ['#e8604f', '#f6aa9e'], hov: ['#9fc3da', '#d7e7f1'], acc: '#e8604f',
    hot: '#ffffff', warm: '#f8e6df',
    glow: 0.3, glowTint: ['#9fc3da', 0.0],
    lampCore: '#f08a7c', lampMid: '#d04c3e', lampA: 0.45,
    ringUnder: '#e8604f', ringBack: '#9fc3da', ringC: '#ffffff', ringCBack: '#efe8d6',
  },
  moss: {
    label: 'Night moss',
    bg: '#0a110c', grid: '#aebf8f', gridA: [0.1, 0.22], gridFine: 0, plus: '#f4e9cc', plusA: 0.35,
    voidTop: '#121d14', voidSide: '#0f1811', voidLamp: '#f5a84e',
    lines: ['#aebf8f', '#d2c8a6', '#f4e9cc', '#8e9e77', '#f5a84e', '#66764f', '#f4e9cc'],
    sel: ['#f5a84e', '#ffdcab'], hov: ['#c3d3cd', '#e7efea'], acc: '#f5a84e',
    hot: '#fff7e3', warm: '#ffd08c',
    glow: 1.25, glowTint: ['#f5a84e', 0.2],
    lampCore: '#ffc77a', lampMid: '#ee9636', lampA: 1.15,
    ringUnder: '#f5a84e', ringBack: '#8e9e77', ringC: '#fff3da', ringCBack: '#f4e9cc',
  },
  original: {
    label: 'Original',
    bg: '#070a08', grid: '#a4b48e', gridA: [0.09, 0.2], gridFine: 0, plus: '#efe6cf', plusA: 0.35,
    voidTop: '#0d140f', voidSide: '#0b100c', voidLamp: '#ee9a42',
    lines: ['#a4b48e', '#c9c3ad', '#efe6cf', '#8f9a80', '#ee9a42', '#6d7862', '#efe6cf'],
    sel: ['#ee9a42', '#ffd3a0'], hov: ['#a897d4', '#d9cff5'], acc: '#ee9a42',
    hot: '#fff8ea', warm: '#ffd7a6',
    glow: 1, glowTint: ['#ee9a42', 0],
    lampCore: '#ffb867', lampMid: '#e8963c', lampA: 1,
    ringUnder: '#ee9a42', ringBack: '#8f9e7a', ringC: '#fff4df', ringCBack: '#efe6d2',
  },
};
export const PAL_ORDER = ['blueprint', 'console', 'moss', 'original'];
const ALIAS = { 'night-moss': 'moss', nightmoss: 'moss', blue: 'blueprint', r1: 'original', r2_06: 'original' };

const norm = (n) => { n = (n || '').toLowerCase(); n = ALIAS[n] || n; return PALETTES[n] ? n : null; };
export function initialPalette() {
  const q = norm(new URLSearchParams(location.search).get('palette'));
  if (q) { savePalette(q); return q; }
  try { return norm(sessionStorage.getItem(PAL_KEY)) || DEFAULT_PAL; } catch (e) { return DEFAULT_PAL; }
}
export function savePalette(n) {
  try { sessionStorage.setItem(PAL_KEY, n); } catch (e) { /* private mode: no memory */ }
}

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const v3 = (vec, h) => vec.set(...rgb(h));

/** Write palette `name` into the shared uniforms (U.pal*) and the page's CSS variables. */
export function applyPalette(name, U) {
  const p = PALETTES[norm(name) || DEFAULT_PAL];
  document.documentElement.dataset.pal = norm(name) || DEFAULT_PAL;
  if (!U) return p;
  v3(U.uPBg.value, p.bg); v3(U.uPGrid.value, p.grid); v3(U.uPPlus.value, p.plus);
  U.uPGridA.value.set(p.gridA[0], p.gridA[1], p.gridFine, p.plusA);
  v3(U.uPVoidTop.value, p.voidTop); v3(U.uPVoidSide.value, p.voidSide); v3(U.uPVoidLamp.value, p.voidLamp);
  p.lines.forEach((h, i) => v3(U.uPLine.value[i], h));
  v3(U.uPSelA.value, p.sel[0]); v3(U.uPSelB.value, p.sel[1]);
  v3(U.uPHovA.value, p.hov[0]); v3(U.uPHovB.value, p.hov[1]);
  v3(U.uPAcc.value, p.acc); v3(U.uPHot.value, p.hot); v3(U.uPWarm.value, p.warm);
  U.uPGlow.value = p.glow;
  U.uPGlowTint.value.set(...rgb(p.glowTint[0]), p.glowTint[1]);
  v3(U.uPLampCore.value, p.lampCore); v3(U.uPLampMid.value, p.lampMid); U.uPLampA.value = p.lampA;
  v3(U.uPRingU.value, p.ringUnder); v3(U.uPRingB.value, p.ringBack);
  v3(U.uPRingC.value, p.ringC); v3(U.uPRingCB.value, p.ringCBack);
  return p;
}
