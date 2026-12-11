// The few facts about the grown mainland that the world needs at run time. grow.js (the grower
// itself) runs at build time, and in the browser only for the `grow` console egg and ?debug, so
// it's kept out of the main bundle.

/** FNV-1a, 32 bit (r1-04). */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
/** Heights of the mainland's beach, moss sheet and meadow cards (grow.js GROW.H). */
export const LAND_H = [8, 2.5, 11];
/** The meadow's top: where plots, pads and landmarks stand. */
export const MEADOW_TOP = LAND_H[0] + LAND_H[1] + LAND_H[2];
