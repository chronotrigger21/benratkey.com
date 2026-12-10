// The Monoco diorama (pure data, no DOM). When the Monoco page opens, the flag-house landmark
// grows into this larger papercraft model in the WebGL scene (gl.js buildDiorama / setDiorama).
//
// It is an ordinary island definition (geometry.js buildIsland), so it gets everything the islands
// get for free: card tiers with lamination lines and cut edges, baked soft shadows, and the
// dev-mode wireframe and flip. The screenshot cards ("standees") are props too: a card of real
// thickness on two kraft legs; gl.js lays a textured "screenshot" frame over each card's face.
//
// Scale: one unit is one world unit, like the islands. The model is ~180 units across, about
// eight times the landmark, and grows from the landmark's size to full size as the camera glides.
import { prism, box, cyl, cone, frustum, gable, thin, PROPS } from './geometry.js';

const HALF = 84;      // plinth half-size
const CORNER = 22;    // plinth corner radius
/** A rounded square (half-size h, corner radius r), counter-clockwise, relative to the centre. */
function roundedSquare(h, r) {
  const pts = [], k = h - r, steps = 4;
  [[k, k], [-k, k], [-k, -k], [k, -k]].forEach(([cx, cy], q) => {
    for (let i = 0; i <= steps; i++) {
      const a = (q * 0.5 + (i / steps) * 0.5) * Math.PI;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  });
  return pts;
}

/** The HQ: r1-01's Monoco flag house, about 2.7x, with a taller flag. */
function hq(x, y, z) {
  const w = 52, d = 42, h = 28, rh = 20;
  const m = [box(x, y, z, w, d, h, 'parchment')];
  m.push(box(x - w * 0.2, y + d / 2 + 0.4, z, 8, 0.8, 16, 'kraftDark'));                // door
  for (const dx of [0.12, 0.32]) m.push(box(x + w * dx, y + d / 2 + 0.4, z + 12, 6, 0.8, 7, 'lamp'));
  for (const dy of [-0.25, 0.15]) m.push(box(x + w / 2 + 0.4, y + d * dy, z + 12, 0.8, 6, 7, 'lamp'));
  m.push(gable(x, y, z + h, w + 6, d + 6, rh, 'olive', false, 'parchment'));
  m.push(box(x + w * 0.22, y - d * 0.2, z + h + rh * 0.4, 6, 6, rh * 0.8, 'kraftDark'));  // chimney
  // the flag: a tall charcoal pole with an oxblood pennant
  const px = x - 34, py = y - 12, ph = 84;
  m.push(cyl(px, py, z, 3, 2, 'slate', 6), cyl(px, py, z, 1.2, ph, 'charcoal', 6));
  m.push(thin({ p: [[px, py, z + ph - 1], [px, py, z + ph - 17], [px + 20, py - 20, z + ph - 9]], mat: 'oxblood' }));
  return { meshes: m, top: z + ph };
}

/** The task board: two posts and a board, with paper task slips (some ticked off). */
function board(x, y, z) {
  const W = 46, H = 26, z0 = z + 6;
  const m = [box(x - W / 2 + 2, y, z, 2.4, 2.4, z0 + H - z, 'kraftDark'), box(x + W / 2 - 2, y, z, 2.4, 2.4, z0 + H - z, 'kraftDark')];
  m.push(box(x, y, z0, W, 2, H, 'kraft', 'kraftDark'));
  const fy = y + 1.15;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const cx = x - W / 4 + c * (W / 2), cz = z0 + H - 6 - r * 8;
    m.push(thin({ p: [[cx - 10, fy, cz - 2.6], [cx + 10, fy, cz - 2.6], [cx + 10, fy, cz + 2.6], [cx - 10, fy, cz + 2.6]], mat: 'cream' }));
    const done = (r + c) % 3 !== 2;
    m.push(thin({ p: [[cx - 8.5, fy + 0.1, cz - 1.4], [cx - 6, fy + 0.1, cz - 1.4], [cx - 6, fy + 0.1, cz + 1.4], [cx - 8.5, fy + 0.1, cz + 1.4]], mat: done ? 'oxblood' : 'slate' }));
    m.push(thin({ p: [[cx - 4.5, fy + 0.1, cz - 0.4], [cx + 7, fy + 0.1, cz - 0.4], [cx + 7, fy + 0.1, cz + 0.4], [cx - 4.5, fy + 0.1, cz + 0.4]], mat: 'charcoal' }));
  }
  return { meshes: m, top: z0 + H };
}

/** The inbox: an open tray with a few letters in it. */
function inbox(x, y, z, o, R) {
  const m = [box(x, y, z, 26, 20, 1.4, 'kraftDark', 'kraft')];
  m.push(box(x, y - 9.4, z + 1.4, 26, 1.2, 6, 'kraftDark'), box(x - 12.4, y, z + 1.4, 1.2, 20, 6, 'kraftDark'));
  m.push(...PROPS.paperStack(x + 1, y + 1, z + 1.4, { n: 4 }, R).meshes);
  m.push(box(x, y + 9.4, z + 1.4, 26, 1.2, 4, 'kraft'), box(x + 12.4, y, z + 1.4, 1.2, 20, 4, 'kraft'));
  return { meshes: m, top: z + 8 };
}

/** A desk calendar: a slab with a grid of day squares, one circled in oxblood. */
function calendar(x, y, z) {
  const m = [box(x, y, z, 32, 26, 2.2, 'kraftDark', 'cream')];
  const zt = z + 2.25;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const cx = x - 10.5 + c * 7, cy = y - 7 + r * 7;
    m.push(thin({ p: [[cx - 2.6, cy - 2.6, zt], [cx + 2.6, cy - 2.6, zt], [cx + 2.6, cy + 2.6, zt], [cx - 2.6, cy + 2.6, zt]], mat: r === 1 && c === 2 ? 'oxblood' : 'parchment' }));
  }
  return { meshes: m, top: zt };
}

/**
 * A screenshot standee: an upright card of real thickness facing the viewer (its face normal is
 * (1, 1, 0), so under the isometric view it reads as a plain upright rectangle), on two legs.
 * `w` x `h` is the card in world units; its face is exported via `face` for the texture overlay.
 */
export const STANDEE = { w: 27, h: 58, lift: 6 };
function standee(x, y, z, o) {
  const { w, h, lift } = STANDEE, t = 1.4, rot = -Math.PI / 4 + (o.tilt || 0);
  const m = [box(x, y, z + lift, w, t, h, 'cream', 'cream', rot)];
  const ux = Math.cos(rot), uy = Math.sin(rot);
  for (const s of [-1, 1]) m.push(box(x + ux * s * w * 0.3 - uy * 3, y + uy * s * w * 0.3 + ux * 3, z, 2, 6, lift + 10, 'kraftDark', 'kraft', rot));
  // the face toward the viewer (+x+y side), nudged forward so the texture sits on top of it
  const nx = -uy, ny = ux, off = t / 2 + 0.25;
  const fc = [x + nx * off, y + ny * off];
  const face = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([a, b]) => [fc[0] + ux * a * w / 2, fc[1] + uy * a * w / 2, z + lift + b * h]);
  return { meshes: m, top: z + lift + h, face };
}

/** The diorama island definition (geometry.js format), centred on (0, 0). */
export function dioramaDef() {
  return {
    id: 'monoco-diorama', name: 'Monoco', seed: 5, deco: false, noTufts: true, r: HALF,
    tiers: [
      { poly: roundedSquare(HALF, CORNER), h: 12, side: 'kraftDark', top: 'kraft' },
      { poly: roundedSquare(HALF - 3, CORNER - 1), h: 2.2, side: 'cream', top: 'cream', sheet: true },
      { poly: roundedSquare(HALF - 10, CORNER - 4), h: 5, side: 'moss', top: 'meadow' },
    ],
    props: [
      { type: 'standee', tier: 1, at: [-52, 10], tilt: 0.05, build: standee, shot: 1 },
      { type: 'standee', tier: 1, at: [-38, -38], tilt: -0.03, build: standee, shot: 2 },
      { type: 'standee', tier: 1, at: [10, -52], tilt: 0.04, build: standee, shot: 3 },
      { type: 'hq', tier: 1, at: [2, 4], build: hq },
      { type: 'board', tier: 1, at: [28, -44], build: board },
      { type: 'inbox', tier: 1, at: [-44, 46], build: inbox },
      { type: 'calendar', tier: 1, at: [48, 26], build: calendar },
      { type: 'tree', tier: 1, at: [-58, -58], s: 0.9, round: true },
      { type: 'tree', tier: 1, at: [60, -8], s: 0.75 },
      { type: 'tree', tier: 1, at: [-14, 60], s: 0.7, round: true },
      { type: 'lamppost', tier: 1, at: [26, 50] },
      { type: 'stones', tier: 1, at: [44, 58], build: (x, y, z) => ({ meshes: [0, 1, 2, 3].map((i) => cyl(x - i * 9, y - i * 7.5, z, 3.6, 0.9, 'slate', 7)) }) },
    ],
  };
}
// the primitives above that aren't used directly are re-exported for forks that extend the model
export { prism, cone, frustum };
