// Taps on the island's pieces: the nearest piece to a tap, on screen, within reach.
export function pieceAtTap(ctx, sx, sy, { reach = 26 } = {}) {
  const { W } = ctx, isl = W.island('guestbook')?.isl;
  if (!isl) return null;
  const z = W.zoom(), R = reach * Math.max(1, z * 0.8);
  let best = null, bd = R;
  for (const p of isl.props) {
    if (!p.entry) continue;
    // aim at the middle of the piece, not its feet
    const mid = [p.base[0], p.base[1], p.base[2] + (p.top - p.base[2]) * 0.45];
    const [x, y] = W.toScreen(mid, 'guestbook', { paper: !W.isDev() });
    const d = Math.hypot(x - sx, y - sy);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
/** The screen box the island's pieces need, to frame it: the group's box. */
export const islandBox = (ctx) => ctx.W.groupBox('guestbook');
/** A box around a world point, in projected space, for framing a spot. */
export function spotBox(at, r = 40) {
  const C = 0.8660254, X = (at[0] - at[1]) * C, Y = (at[0] + at[1]) * 0.5 - at[2];
  return [X - r, Y - r * 0.8, X + r, Y + r * 0.6];
}
