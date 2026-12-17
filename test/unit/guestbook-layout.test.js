// The Guestbook island's layout (site/world/guestbook/layout.js): placed pieces never move, the
// island grows lobes, the cap, and removal.
import { describe, expect, it } from 'vitest';
import { createLayout, emptyState, CAP, whereOf, inPoly } from '../../site/world/guestbook/layout.js';
import { TRAY } from '../../site/world/guestbook/pieces/index.js';

const pieces = TRAY.filter((m) => m.id !== 'snake').map((m) => m.id);
const guest = (id) => ({ id, piece: pieces[(id * 7) % pieces.length] });

function fill(layout, n, state = emptyState(), from = 1) {
  const log = [];
  for (let id = from; id < from + n; id++) {
    const r = layout.place(state, guest(id));
    log.push(r);
    state = r.state;
  }
  return { state, log };
}

describe('guestbook layout', () => {
  const layout = createLayout();

  it('gives a guest the spot they were shown while signing, if it is still free', () => {
    const { state } = fill(layout, 30);
    const g = guest(31);
    const shown = layout.place(state, { ...g, id: 1e9 }).spot; // the preview: their id isn't known yet
    expect(layout.place(state, { ...g, want: shown }).spot).toEqual(shown);
    // taken meanwhile by someone else: another free spot, never on top of theirs
    const other = layout.place(state, { id: 32, piece: g.piece, want: shown }).state;
    const r = layout.place(other, { ...g, want: shown });
    expect(r.spot.at).not.toEqual(shown.at);
    // a spot that was never offered (or a piece that can't stand there) is ignored
    const odd = layout.place(state, { ...g, want: { kind: 'land', at: [3.3, 4.4] } }).spot;
    expect(odd).toEqual(layout.place(state, g).spot);
  });

  it('gives the same island for the same approvals', () => {
    const a = fill(layout, 60).state, b = fill(createLayout(), 60).state;
    expect(b).toEqual(a);
  });

  it('never moves a placed piece, except a beach piece reached by land or a boat moored again', () => {
    const { log } = fill(layout, 170);
    for (const [i, r] of log.entries()) {
      for (const c of r.changes) {
        if (c.id === i + 1 || c.spot === null) continue; // the new guest, or the oldest stepping off
        const before = log[i - 1].state.spots[c.id];
        if (before.kind === 'water') expect(c.spot.kind).toBe('water');
        else { expect(c.spot.at).toEqual(before.at); expect([before.kind, c.spot.kind]).toEqual(['beach', 'land']); }
      }
    }
  });

  it('puts every piece somewhere it can stand, and no two on one spot', () => {
    const { state } = fill(layout, 120);
    const info = layout.info(state), [sand, , meadow] = info.polys;
    const spots = Object.entries(state.spots);
    for (const [id, s] of spots) {
      expect(whereOf(guest(+id).piece)).toContain(s.kind === 'land' && !whereOf(guest(+id).piece).includes('land') ? 'beach' : s.kind);
      if (s.kind === 'land') expect(inPoly(s.at, meadow)).toBe(true);
      if (s.kind === 'water') expect(inPoly(s.at, sand)).toBe(false);
    }
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i][1].at, b = spots[j][1].at;
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(5);
    }
  });

  it('grows lobes as it fills, and stops at the cap', () => {
    expect(fill(layout, 40).state.lobes.length).toBe(0);
    const full = fill(layout, CAP + 20);
    expect(full.state.lobes.length).toBeGreaterThan(0);
    expect(Object.keys(full.state.spots).length).toBeLessThanOrEqual(CAP);
    const atCap = full.log[CAP - 1].state.lobes.length;
    expect(full.state.lobes.length).toBe(atCap);
    // past the cap, the oldest steps off as each new guest arrives
    const last = full.log.at(-1);
    expect(last.changes.some((c) => c.spot === null)).toBe(true);
    expect(full.state.spots[1]).toBeUndefined();
  });

  it('frees a removed guest’s spot and keeps the lobes', () => {
    const { state } = fill(layout, 30);
    const gone = layout.remove(state, 5);
    expect(gone.spots[5]).toBeUndefined();
    expect(gone.lobes).toBe(state.lobes);
    expect(Object.keys(gone.spots)).toHaveLength(29);
  });

  it('builds the island def with each placed piece tagged by its number', () => {
    const { state } = fill(layout, 12);
    const entries = Array.from({ length: 12 }, (_, i) => ({ ...guest(i + 1), no: i + 1, choices: {}, facing: 0 }));
    const placed = layout.apply(state, entries);
    expect(placed).toHaveLength(12);
    expect(placed.map((p) => p.entry.no).sort((a, b) => a - b)).toEqual(entries.map((e) => e.no));
  });
});
