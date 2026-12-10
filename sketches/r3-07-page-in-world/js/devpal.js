// r3-01: Night moss, the dev-mode palette (from r2-11, where Ben picked it over Blueprint, Console
// and r2-06's original). It is the only dev palette now, so there is no switcher: applyPalette(U)
// writes these colours into the shared uniforms once at boot (U.uP* in gl.js), and style.css holds
// the matching CSS variables (:root, "DEV MODE"). Nothing rebuilds and nothing runs per frame.
//
// The ambience (ambience.js, "dev mode's translation") tints the ground, the grid, the wire and the
// glow relative to these colours, so a new dev colour belongs here, not in a shader.
//
// GL colour roles:
//   bg          clear colour and floor ground       grid / plus   floor lines and tile marks
//   voidTop/Side/Lamp   hidden-line face fills       lines[7]      edge colour per class:
//     t (tier rims), p (props), k (landmarks), cable, lamp, deco (other islands' decor), node
//   sel / hov   [tier rims and nodes, landmarks]    acc           blinking lights, beam, pulse
//   hot / warm  the flip's ignite (white-hot, then cooling into the edge colour)
//   glow        edge glow strength (x r1-03's)      glowTint      [rgb, amount] the glow leans to
//   lampCore / lampMid / lampA   the lamps' halo     ring*         the wavefront ring (`flip wave`)
//   flapGrid    the faint registration grid printed on the back of the peeled sheet
export const MOSS = {
  label: 'Night moss',
  bg: '#0a110c', grid: '#aebf8f', gridA: [0.1, 0.22], gridFine: 0, plus: '#f4e9cc', plusA: 0.35,
  voidTop: '#121d14', voidSide: '#0f1811', voidLamp: '#f5a84e',
  lines: ['#aebf8f', '#d2c8a6', '#f4e9cc', '#8e9e77', '#f5a84e', '#66764f', '#f4e9cc'],
  sel: ['#f5a84e', '#ffdcab'], hov: ['#c3d3cd', '#e7efea'], acc: '#f5a84e',
  hot: '#fff7e3', warm: '#ffd08c',
  glow: 1.25, glowTint: ['#f5a84e', 0.2],
  lampCore: '#ffc77a', lampMid: '#ee9636', lampA: 1.15,
  ringUnder: '#f5a84e', ringBack: '#8e9e77', ringC: '#fff3da', ringCBack: '#f4e9cc',
  flapGrid: '#8e9e77',
};

export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const v3 = (vec, h) => vec.set(...rgb(h));

/** Write Night moss into the shared uniforms (U.uP*). */
export function applyPalette(U) {
  const p = MOSS;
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
  v3(U.uPFlapGrid.value, p.flapGrid);
  return p;
}
