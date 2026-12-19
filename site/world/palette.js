// Paper palette: each card stock has a top colour (flat, lit faces) and a lo/hi ramp for
// side faces, picked by how much the face turns toward the sun. r1-03 can swap this file.
import { LIGHT } from './iso.js';

export const MATS = {
  sand:      { top: '#e3cda4', lo: '#a68456', hi: '#d6bb8c' },
  kraft:     { top: '#cdac7c', lo: '#8a6a42', hi: '#c4a272' },
  kraftDark: { top: '#a98758', lo: '#6a4f31', hi: '#9c7b4f' },
  meadow:    { top: '#b3bb90', lo: '#727b4d', hi: '#a3ae8a' },
  moss:      { top: '#929c63', lo: '#555c34', hi: '#848e5a' },
  olive:     { top: '#7a7d4c', lo: '#464a2a', hi: '#6f7446' },
  forest:    { top: '#55633e', lo: '#27311f', hi: '#46543a' },
  cream:     { top: '#f5eedd', lo: '#c4b690', hi: '#ebe1c7' },
  parchment: { top: '#efe6d2', lo: '#bcad88', hi: '#e2d6bb' },
  oxblood:   { top: '#9a463b', lo: '#55201b', hi: '#86362e' },
  charcoal:  { top: '#5a5853', lo: '#2b2a2e', hi: '#4a4844' },
  slate:     { top: '#a3a89f', lo: '#5d635f', hi: '#8b918a' },
  lamp:      { emit: '#f0a24a' },
  // r2-08: the console's eggs (Pepper, the cats, the garter snake)
  pup:       { top: '#a5643a', lo: '#5c3019', hi: '#93562f' },
  pupDark:   { top: '#5f3520', lo: '#331a0d', hi: '#54301c' },
  ginger:    { top: '#d49558', lo: '#8a5527', hi: '#c4844a' },
  stripe:    { top: '#dcc57a', lo: '#8f7c3c', hi: '#c9b36a' },
  // The About pets (step 6, docs/sections/about.md): Big Boy's darker orange stripes, and Bramble's
  // greys. Pepper is pup; white socks and chests are ivory.
  pupEar:    { top: '#8c4e2b', lo: '#4c2613', hi: '#7c4324' }, // Pepper's ears: pup in the fold's shade
  marmalade: { top: '#b96d34', lo: '#6e3b17', hi: '#a85f2b' },
  ash:       { top: '#a4a29d', lo: '#5a5854', hi: '#93918b' },
  ashDark:   { top: '#74726d', lo: '#42413e', hi: '#67655f' },
  earPink:   { top: '#cf9f96', lo: '#8a625b', hi: '#c09088' }, // inner ears and noses, muted
  // Pop-up stocks (the world doesn't use them): Monoco's gold on black (its app's #c9a84c on
  // #1a1917), and a gold that glows like the lamps. Added for the Monoco loop, 2026-12-12.
  onyx:      { top: '#2c2a27', lo: '#121110', hi: '#252320' },
  gold:      { top: '#c9a84c', lo: '#7a6428', hi: '#b8973f' },
  goldLight: { emit: '#e8c55e' },
  // Monoco round 2 (2026-12-12): a deep blue-green sea and a night-blue sky, for a little colour
  // against the black.
  harbor:    { top: '#5b8aa0', lo: '#284452', hi: '#6c9bb0' },
  night:     { top: '#3d4d75', lo: '#1a2238', hi: '#35446a' },
  // Mosswick round 1 (2026-12-11): the game's own colours (its src/styles.css and Sunny Glade's
  // scene): loam (its #2b1e16 forest floor and ink, lifted a touch so faces read), pumpkin, mustard,
  // a rust leaf red, and the glade's peach sky and apricot and sienna hills. Their side faces stay
  // close to the top colour, so standing cards read as the game's flat, printed colours.
  loam:      { top: '#3a2a1f', lo: '#1c130d', hi: '#30231a' },
  pumpkin:   { top: '#d2772a', lo: '#a85a1c', hi: '#dc8236' },
  mustard:   { top: '#d9a93b', lo: '#ad8428', hi: '#e2b44a' },
  rust:      { top: '#b5552f', lo: '#8e4022', hi: '#c0603a' },
  peach:     { top: '#f2c690', lo: '#d6a46c', hi: '#f6d09e' },
  apricot:   { top: '#d4935a', lo: '#b27641', hi: '#dda066' },
  sienna:    { top: '#a8613a', lo: '#874a29', hi: '#b56c43' },
  // Hard 17 round 1 (2026-12-11): the app's own colours (client/src): felt green and its darker
  // #0d2818 shell, card white, the navy card back, the red suits, and its action buttons (hit blue,
  // double green, split purple, surrender red; stand is pumpkin), which double as chip colours.
  felt:      { top: '#3f8a55', lo: '#235c37', hi: '#4a9a62' },
  feltDark:  { top: '#24543a', lo: '#10301f', hi: '#2a5e41' },
  ivory:     { top: '#fbf8f0', lo: '#d6d0bf', hi: '#f4f0e4' },
  navy:      { top: '#2f3a8c', lo: '#1a2058', hi: '#3a46a0' },
  scarlet:   { top: '#c8372d', lo: '#962a22', hi: '#d4473b' },
  cobalt:    { top: '#2f62c0', lo: '#1f4590', hi: '#3b72d2' },
  emerald:   { top: '#2e9a63', lo: '#1e6e46', hi: '#38ad70' },
  violet:    { top: '#7c4fb4', lo: '#583686', hi: '#8b5cc4' },
  // Guestbook knick-knacks (2026-12-12): a few more chip colours for visitors (a dusty rose, a
  // pale sky blue) and a warm pebble grey for cairns, beside slate.
  rose:      { top: '#d99a9a', lo: '#9c5f60', hi: '#cf8c8c' },
  sky:       { top: '#a9cbe0', lo: '#5f879f', hi: '#97bcd3' },
  pebble:    { top: '#bfb3a2', lo: '#776c5e', hi: '#afa391' },
};

export const WATER = {
  base: '#9cb1ad',
  light: '#b3c5bf',
  lighter: '#c7d4cd',
  edge: '#86a09b',
  foam: '#efe6d2',
  shadow: '#24332e',
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Fill for a face with normal n; j in about [-0.05, 0.05] nudges each facet's tint. */
export function faceFill(mat, n, j = 0) {
  const m = MATS[mat] || MATS.kraft;
  if (m.emit) return m.emit;
  let c;
  if (n[2] > 0.92) c = m.top;
  else {
    const b = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    c = mix(m.lo, m.hi, clamp((b + 0.75) / 1.3));
  }
  return j > 0 ? mix(c, '#fffaf0', j) : mix(c, '#1a140c', -j);
}
