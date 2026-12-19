// The pets in the room: round 2 of the pets bench (copied into ./pets/ so a concept stays as rated if
// the pets change later), built with the knick-knacks' kit at a time t, turned to a heading and set
// down at a room point. A pet can also climb (pitch: nose up along a slope, for the zoomies).
import pepper from './pets/pepper.js';
import bigBoy from './pets/big-boy.js';
import bramble from './pets/bramble.js';
import { KIT, local } from '../../../../site/world/knicks/kit.js';

export const PETS = { pepper, bigboy: bigBoy, bramble };
export const NAMES = { pepper: 'Pepper', bigboy: 'Big Boy', bramble: 'Bramble' };

/** A pet's meshes in room space: model, choices ({ pose, eyes… }), time, at [x, y, z], heading (radians), pitch, scale. */
export function petMeshes(id, choices, t, at, heading = 0, { pitch = 0, scale = 1 } = {}) {
  const pc = local(PETS[id], choices, t);
  const ch = Math.cos(heading), sh = Math.sin(heading), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return pc.meshes.map((m) => KIT.map(m, ([x, y, z]) => {
    // pitch about the pet's own y (nose up), then heading about z
    const X = x * cp - z * sp, Z = x * sp + z * cp;
    return [at[0] + (X * ch - y * sh) * scale, at[1] + (X * sh + y * ch) * scale, at[2] + Z * scale];
  }));
}

/** A hit for a pet: the corners of its meshes' box. */
export function petHit(id, meshes) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const m of meshes) for (const f of m.faces) for (const [x, y, z] of f.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return { id, pts: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] };
}
