// The pop-up study: the standard study cut into pieces that fold up off the page like a pop-up book's.
// Each piece lies face down, forward, and stands up on a crease along its front bottom edge (a piece
// lies forward in its direction `n`; everything in it sits behind the crease, so nothing ever goes
// through the page). The back pieces rise first. The ground card (the floor and the rug) is glued
// flat to the page and never moves; a slot is cut in it for the pull-tab's Big Boy.
//
// Three lift-the-flaps are separate: the blind over the window (it lifts like an awning), the note
// propped against the monitor (it falls open on the desk) and the fire screen (it folds down onto the
// hearth). Each hides a part of the bio (the concept lays an HTML slip over the spot).
import { ROOM, put, merge, floor, wall, windowDecals, sill, desk, chair, fireplace, bookshelf, armchair } from '../_shared/furniture.js';

const { x0, y1 } = ROOM;
const WY0 = -6, WY1 = -26, WZ0 = 27, WZ1 = 42;
// the slot Big Boy slides along when you pull the tab: from his spot, toward the front (the way the tab goes)
export const SLOT = { from: [18, -6, 0], to: [25, -21, 0] };

/** A card with marks on it, still drawn from whichever side faces you. */
const thinDecal = (k, ...a) => ({ ...k.decal(...a), thin: true });
const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** The page's ground card: the floor and the rug, and the slot. Never moves. */
export function ground(k) {
  const f = floor(k);
  const [a, b] = [SLOT.from, SLOT.to];
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * 0.5, ny = dx / L * 0.5;
  f.meshes.push(k.bias(k.flat([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], 0.14, 'onyx'), -1800));
  return f;
}

/** The pieces that fold up, back to front: { out: { meshes, hits, anchors, lamps }, n: [nx, ny], delay }. */
export function pieces(k, o = {}) {
  const P = [];
  const add = (out, n, delay) => P.push({ out, n, delay });
  // the two walls
  add(wall(k, 'back', ROOM, windowDecals(k, x0, WY1, WZ0, WY0, WZ1)), [1, 0], 0);
  add(wall(k, 'left', ROOM), [0, -1], 0.02);
  // what stands against them
  add(bookshelf(k, { books: o.books || [] }), [1, 0], 0.1);
  P.at(-1).out = put(k, P.at(-1).out, x0 + 3.6, 22, 0, 0);
  add(fireplace(k, { x: -10, y1, seasonal: o.seasonal, claude: 'postcard', barn: true }), [0, -1], 0.12);
  add(sill(k, x0, WY0, WY1, WZ0, { mushroom: o.mushroom ?? 1 }), [1, 0], 0.14);
  add(put(k, desk(k, { lampOn: o.lampOn }), x0 + 7, -16, 0, 0), [1, 0], 0.2);
  add(put(k, chair(k), x0 + 26, -12, 0, 0.5), [Math.cos(0.5), Math.sin(0.5)], 0.3);
  add(put(k, armchair(k), 26, 32, 0, 3.0), [Math.cos(3.0), Math.sin(3.0)], 0.32);
  add({ meshes: [k.frustum(30, -32, 0, 2.6, 3.2, 4.4, 'pumpkin', 9, 'loam'), ...k.ball(30, -32, 4, 4, 'forest', 8, 3), ...k.ball(28.5, -30.5, 7, 2.8, 'moss', 7, 3), ...k.ball(31, -33.5, 8.5, 2.2, 'forest', 7, 3)] }, [1, 0], 0.34);
  // each piece's crease: its front-most extent along n
  for (const p of P) {
    let c = -Infinity;
    for (const m of p.out.meshes.flat(Infinity)) for (const f of m.faces) for (const q of f.p) c = Math.max(c, q[0] * p.n[0] + q[1] * p.n[1]);
    p.c = c + 0.05;
  }
  return P;
}

/** A piece's meshes folded to angle a (0 standing … PI/2 lying flat, face down, forward). */
export function fold(k, p, a) {
  if (a <= 1e-4) return p.out.meshes;
  const [nx, ny] = p.n, ca = Math.cos(a), sa = Math.sin(a);
  return p.out.meshes.flat(Infinity).map((m) => k.map(m, ([x, y, z]) => {
    const d = x * nx + y * ny - p.c; // <= 0: behind the crease
    const d2 = d * ca + z * sa, z2 = -d * sa + z * ca;
    return [x + nx * (d2 - d), y + ny * (d2 - d), z2 + 0.02 * a];
  }));
}

/** The angle of a piece at opening u (0 closed … 1 open), with a little overshoot as it lands. */
export function angleAt(p, u) {
  const e = clamp01((u - p.delay) / 0.62), s = smoother(e);
  return (1 - s) * (Math.PI / 2) - Math.sin(Math.PI * s) * 0.07;
}

// ---------- the flaps ----------
/** Where the blind's slip goes: beside the window (its left edge), so the window stays tappable. */
export const BLIND_SLIP = [x0, WY0 + 1, (WZ0 + WZ1) / 2];
/** The blind over the window: a cream card with a cord, hinged at its top; b 0 down … 1 up (an awning). */
export function blind(k, b) {
  const hx = x0 + 0.35, hz = WZ1 + 0.8;
  const q = [[hx, WY0 + 1, hz], [hx, WY1 - 1, hz], [hx, WY1 - 1, WZ0 - 0.8], [hx, WY0 + 1, WZ0 - 0.8]];
  const ang = b * (Math.PI / 2) * 0.92, c = Math.cos(ang), s = Math.sin(ang);
  const R = ([x, y, z]) => { const dz = z - hz; return [x - dz * s, y, hz + dz * c]; };
  const card = k.card(q.map(R), 'parchment');
  const hem = k.card([[hx + 0.02, WY0 + 1, WZ0 + 0.6], [hx + 0.02, WY1 - 1, WZ0 + 0.6], [hx + 0.02, WY1 - 1, WZ0 - 0.8], [hx + 0.02, WY0 + 1, WZ0 - 0.8]].map(R), 'kraftDark');
  const ring = k.card([[hx + 0.04, -15.4, WZ0 - 0.8], [hx + 0.04, -16.6, WZ0 - 0.8], [hx + 0.04, -16.6, WZ0 - 3], [hx + 0.04, -15.4, WZ0 - 3]].map(R), 'gold');
  return { meshes: [thinDecal(k, card, [hem], [ring])], at: R([hx, (WY0 + WY1) / 2, WZ0 + 2]) };
}
/** The note propped against the monitor: n 0 propped … 1 lying open on the desk. */
export function note(k, n) {
  const top = 16.2, bx = x0 + 7 + 2.2, by = -16 + 1.2; // in front of the screen, a little left
  const ang = 1.2 - n * 1.2; // from leaning back (about 70°) to flat
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = (u, v) => [bx - v * c, by + u, top + 0.1 + v * s];
  const q = [P(1.8, 4.2), P(-1.8, 4.2), P(-1.8, 0), P(1.8, 0)];
  const lines = [0.9, 1.7, 2.5, 3.3].map((v) => k.card([P(1.3, v + 0.12), P(-1.3, v + 0.12), P(-1.3, v), P(1.3, v)], 'kraftDark'));
  return { meshes: [thinDecal(k, k.card(q, 'ivory'), lines)], at: P(0, 2.4) };
}
/** The fire screen on the hearth: f 0 standing … 1 folded down flat onto the hearth. */
export function screen(k, f) {
  const x = -10, fy = y1 - 7 - 3.2, w = 14, hgt = 11;
  const ang = f * (Math.PI / 2) * 0.96, c = Math.cos(ang), s = Math.sin(ang);
  const P = (u, v) => [x + u, fy - v * s, 0.75 + v * c];
  const q = [P(-w / 2, hgt), P(w / 2, hgt), P(w / 2, 0), P(-w / 2, 0)];
  const inner = [P(-w / 2 + 1.2, hgt - 1.2), P(w / 2 - 1.2, hgt - 1.2), P(w / 2 - 1.2, 1.2), P(-w / 2 + 1.2, 1.2)];
  const fan = [];
  for (let i = 0; i < 5; i++) { const u = -w / 2 + 2.2 + i * 2.4; fan.push(k.card([P(u - 0.35, hgt - 2), P(u + 0.35, hgt - 2), P(u + 0.35, 2), P(u - 0.35, 2)], 'goldLight')); }
  return { meshes: [thinDecal(k, k.card(q, 'gold'), [k.card(inner, 'oxblood')], fan)], at: P(0, hgt / 2) };
}
/** The flaps' hits (where they stand closed). */
export const FLAP_HITS = [
  { id: 'flap:blind', pts: [[x0 + 0.4, WY0, WZ1], [x0 + 0.4, WY1, WZ1], [x0 + 0.4, WY1, WZ0], [x0 + 0.4, WY0, WZ0], [x0 + 1.4, WY0, WZ0]] },
  { id: 'flap:note', pts: [[x0 + 9.2, -18, 16.2], [x0 + 9.2, -13, 16.2], [x0 + 7.4, -18, 20.4], [x0 + 7.4, -13, 20.4], [x0 + 10.4, -15.5, 16.2]] },
  { id: 'flap:screen', pts: [[-17, y1 - 10.2, 0.7], [-3, y1 - 10.2, 0.7], [-17, y1 - 10.2, 11.8], [-3, y1 - 10.2, 11.8], [-10, y1 - 11.5, 0.7]] },
];

/** The study, all up: the pieces standing, as one scene (the static scene once the book is open). */
export function standing(k, P) {
  const out = merge(ground(k), ...P.map((p) => p.out));
  out.room = ROOM;
  out.anchors.pepper = [2, 20, 0.1];
  out.anchors.bigboy = SLOT.from.slice();
  out.anchors.floorRect = [x0 + 18, -36, 36, 36];
  out.hits.push({ id: 'window', wall: 'back', pts: [[x0, WY0, WZ1], [x0, WY1, WZ1], [x0, WY1, WZ0], [x0, WY0, WZ0]] });
  return out;
}
