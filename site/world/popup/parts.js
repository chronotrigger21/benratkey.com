// The kit a pop-up model is built with. A model is a module with no imports of its own:
//
//   export default function model(k) {
//     const { ground, flat, card, deco, rect, boxParts } = k;
//     return { ...ground('meadow', 11), pieces: [flat(0, 200, [card(rect(-20, 0, 20, 90), 'forest')])] };
//   }
//
// so the same file runs in the site (bundled, site/world/popup/models/), in the pop-up workbench and
// in a concept folder under sketches/popups/, which are served as plain files. Everything it needs
// comes in through `k`: this object. Keep it backward compatible: archived concepts are rendered
// by whatever workbench is current, so add to it, and never rename or change what's here.
//
// Design units: the inside cover is DESIGN_W (480) wide; x = 0 is its middle, y = 0 its bottom edge
// (the gutter on a phone), z is height off the card. Pieces are rig.js flats and boxes; every detail
// is a separate glued-on card (deco), so it catches the light and casts a shadow of its own.
// Card stocks (`mat`) are the world's: palette.js MATS (meadow, sand, forest, moss, olive, kraft,
// kraftDark, parchment, cream, slate, charcoal, oxblood, lamp, ..., and the pop-up-only onyx, gold,
// goldLight, harbor and night, added 2026-12-12; loam, pumpkin, mustard, rust, peach, apricot and sienna
// for Mosswick, 2026-12-11; felt, feltDark, ivory, navy, scarlet, cobalt, emerald and violet for
// Hard 17, 2026-12-11).
import { slab, deco, lay, rect, circle, arch, dome, conifer, roundTree, T, DECO } from './kit.js';
import { boxParts } from './rig.js';
import { rng } from '../geometry.js';
import { MATS } from '../palette.js';

export const DESIGN_W = 480;
export const DESIGN_H = 470;       // desktop: the model sits in the lower part, the cover's print above
export const DESIGN_H_PHONE = 420; // phone: cropped tighter (the tallest card lying flat still fits)

/** A standing card cut from an outline in the x/z plane. */
const card = (pts, mat) => slab(pts, -T, T, mat);
/** A stage flat hinged on the ground `y` from the bottom edge. cls: its dev-mode line ('t', 'k' landmark, 'acc' lamps and flags). */
const flat = (x, y, meshes, cls = 't') => ({ kind: 'flat', y, meshes, cls });

/** A seeded paper blob (the ground card's outline). */
function blob(cx, cy, rx, ry, seed, n = 30) {
  const R = rng(seed), ph = [R() * 6, R() * 6, R() * 6];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + 0.06 * Math.sin(a * 2 + ph[0]) + 0.05 * Math.sin(a * 3 + ph[1]) + 0.03 * Math.sin(a * 5 + ph[2]);
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
}
const inset = (pts, cx, cy, k) => pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
/** The ground: two layers of card glued to the cover, like a small island's tiers, plus `extra` glued on top. */
function ground(topMat, seed, extra = []) {
  const b = blob(0, 130, 222, 112, seed);
  const t = inset(b, 0, 130, 0.955);
  return {
    groundZ: 5,
    ground: [lay(b, 0, 3, 'kraftDark'), lay(t, 3, 2, topMat), ...extra],
    groundTop: t,
  };
}
/** A round card glued flat (a stepping stone, a pond). */
const disc = (cx, cy, r, z, mat, t = 1.2, n = 9) => lay(circle(cx, cy, r, n), z, t, mat);

export const KIT = Object.freeze({
  v: 1,
  DESIGN_W, DESIGN_H, DESIGN_H_PHONE, T, DECO,
  stocks: Object.keys(MATS),
  // outlines
  rect, circle, arch, dome, conifer, roundTree, blob, inset,
  // cards
  card, slab, deco, lay, disc, flat, boxParts, ground,
  rng,
});
