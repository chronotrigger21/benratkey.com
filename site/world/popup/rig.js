// r3-06: the pop-up's mechanics. A model (models.js) is a ground (cards glued flat to the inside
// cover) plus pieces, each a rigid card turning on a real crease:
//
//   flat  a stage flat hinged on the ground along a line parallel to x. Lying flat it shows its
//         printed face; it swings up to stand (r1-05's layered flats).
//   box   a parallel fold: a front wall and a back wall hinged on the ground, `d` apart, and a top
//         panel joining their top edges. Both walls always turn by the same angle, so the top panel
//         only translates: the four creases form a parallelogram and nothing bends or stretches.
//         Flats can stand on the top panel (a roof, a mushroom cap, letters in a tray): flats on a
//         floating layer, turning by the box's angle.
//
// The side walls of a box are left open: in this view (straight on, from above and in front) they
// are edge-on and never show. Everything hangs off one number, `u` (0 flat .. 1 standing). In a
// real folder, hidden straps across the gutter would drive it from the cover's angle; here the
// page drives `u` from the cover's swing (desktop) or the scroll (phone). See notes.md.
//
// Lying flat, every piece lies forward, face down (toward the bottom of the cover, the fold on a
// phone) and the pieces stack back over front, like a closed pop-up: opening, each card flips up
// through its crease and shows its face. (Lying back would read badly in this view: a card lying
// back looks nearly as tall as one standing.) Back pieces rise first and fall last, and each piece's
// resting angle is lifted just enough to clear the cards under it, so no two cards pass through
// each other. A card's hinge sits a glue tab's height (LIFT) off the card under it while it lies
// flat, so the details on its face clear the ground; it settles as the card stands.
import * as THREE from 'three';
import { card, lay, T, DECO } from './kit.js';

const RMAX = THREE.MathUtils.degToRad(86); // fully open, every card leans back a touch
const LIFT = T + 3 * DECO + 0.4;
const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function bounds(meshes) {
  let x0 = Infinity, x1 = -Infinity, z1 = 0;
  for (const m of meshes) for (const f of m.faces) for (const p of f.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z1 = Math.max(z1, p[2] || 0); }
  return { x0, x1, z1 };
}

/**
 * Build a model's three.js rig. Returns { group, set(u), cards, pieces }. `group` sits on the cover's
 * inside face (z = 0), in design units; the stage scales and places it.
 */
export function buildRig(model, mats) {
  const group = new THREE.Group();
  const cards = [];
  const add = (parent, meshes, cls) => { const c = card(meshes, mats, cls); parent.add(c); cards.push(c); return c; };

  // the ground: card layers glued flat to the cover (they never move)
  const gz = model.groundZ || 0;
  if (model.ground?.length) add(group, model.ground, 'g');
  // where shadows can land: the top of the ground card (the stage adds a shadow-catcher copy)
  const groundTop = model.groundTop || null;

  // pieces: measure, then order front (small y) to back
  const pieces = model.pieces.map((p) => {
    const all = p.kind === 'box' ? [...p.front, ...(p.top || []), ...(p.onTop || []).flatMap((o) => o.meshes)] : p.meshes;
    const b = bounds(all);
    const height = p.kind === 'box' ? p.h + Math.max(0, ...(p.onTop || []).map((o) => bounds(o.meshes).z1)) : b.z1;
    return { ...p, b, height, stack: p.kind === 'box' ? 3 * T + 4 * DECO + 3 : T + 3 * DECO + 1 };
  });
  const order = pieces.slice().sort((a, b) => a.y - b.y);
  // stagger: the back row first, the front row last
  const ys = order.map((p) => p.y), yMin = Math.min(...ys), yMax = Math.max(...ys);
  for (const p of order) p.delay = yMax > yMin ? 0.34 * (yMax - p.y) / (yMax - yMin) : 0;
  // resting angles (from the page, lying forward), front to back: clear whatever lies under you
  for (let i = 0; i < order.length; i++) {
    const p = order[i];
    // a box's back wall lies over its own front wall: clear it too
    let r = p.kind === 'box' ? Math.atan((T + 3 * DECO + 0.8) / p.d) : 0.03;
    for (let j = 0; j < i; j++) {
      const q = order[j];
      if (q.y >= p.y - 0.5 || p.y - p.height > q.y) continue;           // doesn't reach it
      if (p.b.x1 < q.b.x0 - 2 || q.b.x1 < p.b.x0 - 2) continue;        // doesn't overlap it
      r = Math.max(r, q.rmin + 0.004, Math.atan((q.stack + 1.2) / (p.y - q.y)));
    }
    p.rmin = Math.min(r, 0.5);
  }

  // build the cards
  for (const p of pieces) {
    if (p.kind === 'flat') {
      const g = new THREE.Group();
      g.position.set(0, p.y, gz);
      add(g, p.meshes, p.cls);
      group.add(g);
      p.parts = { hinge: g };
    } else {
      const front = new THREE.Group(), back = new THREE.Group(), top = new THREE.Group();
      front.position.set(0, p.y, gz);
      back.position.set(0, p.y + p.d, gz);
      add(front, p.front, p.cls);
      add(back, p.back, p.cls);
      add(top, p.top, p.cls);
      const riders = (p.onTop || []).map((o) => {
        const h = new THREE.Group();
        h.position.set(0, o.y, T);
        add(h, o.meshes, o.cls || p.cls);
        top.add(h);
        return h;
      });
      group.add(front, back, top);
      p.parts = { front, back, top, riders };
    }
  }

  /** Pose every card for u in 0..1. */
  function set(u) {
    for (const p of pieces) {
      const k = smoother(clamp01((u - p.delay) / 0.66));
      // rho: the card's angle from the page behind it (PI - rmin lying forward .. RMAX standing)
      const rho = (Math.PI - p.rmin) + (RMAX - (Math.PI - p.rmin)) * k;
      const rx = rho - Math.PI / 2;
      const z = gz + LIFT * (1 - k);
      if (p.kind === 'flat') { p.parts.hinge.rotation.x = rx; p.parts.hinge.position.z = z; }
      else {
        const { front, back, top, riders } = p.parts;
        front.rotation.x = rx; back.rotation.x = rx;
        front.position.z = z; back.position.z = z;
        // the top panel rides the front wall's top edge and never turns: a parallelogram
        top.position.set(0, p.y + p.h * Math.cos(rho), z + p.h * Math.sin(rho));
        for (const r of riders) r.rotation.x = rx;
      }
    }
  }
  set(1);
  return { group, set, cards, pieces, groundTop };
}

/** Helper for models: the box's own walls and top panel, from its footprint. */
export function boxParts({ x0, x1, h, d, wall, topMat = wall, back = wall, front = [], top = [] }) {
  const rectXZ = [[x0, 0], [x1, 0], [x1, h], [x0, h]];
  const wallMesh = (mat) => ({ faces: slabFaces(rectXZ, -T, T, mat) });
  return {
    front: [wallMesh(wall), ...front],
    back: [wallMesh(back)],
    top: [lay([[x0, 0], [x1, 0], [x1, d], [x0, d]], 0, T, topMat), ...top],
  };
}
function slabFaces(pts, y0, t, mat) {
  const f = pts.map(([x, z]) => [x, y0, z]);
  const b = pts.map(([x, z]) => [x, y0 + t, z]).reverse();
  const out = [{ p: f, mat }, { p: b, mat }];
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    out.push({ p: [[ax, y0, az], [bx, y0, bz], [bx, y0 + t, bz], [ax, y0 + t, az]], mat, edge: true });
  }
  return out;
}
