// r2-08: the console's easter eggs, as small papercraft models in the world (and wireframes in dev
// mode). Each egg is one gl.js sprite: its faces are rebuilt only while it moves (a few dozen faces),
// so per-frame work stays O(eggs), and a resting egg costs nothing (render on demand still sleeps).
//
//   pepper  Pepper the dachshund trots a lap of the About island's beach, then stands and waits
//   cats    two cats asleep in front of the About island's cottage (static)
//   snake   a garter snake slithers out of the Writing island's grass and basks (static once there);
//           summoned again, it slithers off and hides
//   cranes  the Konami code: a V of paper cranes flies across the view while the islands hop in a
//           wave behind them (`flinch` is the small all-at-once hop that `rm -rf` gets)
//
// Reduced motion: every egg appears in its resting pose (no lap, no slither, no hop); the cranes
// hang still in formation for a few seconds. The lite tier keeps these motions: they're short and
// started by a person, like a glide (docs/perf-spike.md), and they end on their own.
import { box, cyl, cone, thin } from './geometry.js';
import { fromScreen } from './iso.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** A local frame at (x, y, z) facing `heading`: u forward, v to the left, w up, scaled by s. */
function frame(x, y, z, heading, s = 1) {
  const c = Math.cos(heading), sn = Math.sin(heading);
  const L = (u, v) => [x + (u * c - v * sn) * s, y + (u * sn + v * c) * s];
  const P = (u, v, w) => [...L(u, v), z + w * s];
  /** a box centred at (u, v), from w0 up by h, len along u, wid along v */
  const B = (u, v, w0, len, wid, h, mat, top = mat) => box(...L(u, v), z + w0 * s, len * s, wid * s, h * s, mat, top, heading);
  return { L, P, B };
}

// ---------- Pepper ----------
function dachshund(x, y, z, heading, { stride = 0, wag = 0, hop = 0 } = {}) {
  const { P, B } = frame(x, y, z + hop, heading, 1.6);
  const a = Math.max(0, Math.sin(stride)) * 0.9, b = Math.max(0, -Math.sin(stride)) * 0.9;
  const bob = Math.abs(Math.sin(stride)) * 0.22;
  const m = [
    // legs: diagonal pairs lift in turn (a trot)
    B(3.4, 0.85, a, 1.0, 0.9, 1.7, 'pupDark', 'pup'), B(-3.4, -0.85, a, 1.0, 0.9, 1.7, 'pupDark', 'pup'),
    B(3.4, -0.85, b, 1.0, 0.9, 1.7, 'pupDark', 'pup'), B(-3.4, 0.85, b, 1.0, 0.9, 1.7, 'pupDark', 'pup'),
    B(0, 0, 1.6 + bob, 9, 2.6, 2.4, 'pup'),                   // the long body
    B(4.7, 0, 2.6 + bob, 1.4, 2.1, 2.5, 'pup'),               // neck
    B(4.05, 0, 2.5 + bob, 0.45, 2.7, 2.2, 'oxblood'),         // collar
    B(5.9, 0, 3.4 + bob, 2.6, 2.3, 2.3, 'pup'),               // head
    B(7.9, 0, 3.6 + bob, 1.9, 1.3, 1.25, 'pup'),              // snout
    B(8.95, 0, 4.15 + bob, 0.4, 0.7, 0.6, 'charcoal'),        // nose
  ];
  const ear = (sg) => thin({ p: [P(5.0, sg * 1.18, 5.6 + bob), P(6.4, sg * 1.18, 5.6 + bob), P(6.2, sg * 1.45, 3.2 + bob), P(5.1, sg * 1.45, 3.5 + bob)], mat: 'pupDark' });
  const tail = thin({ p: [P(-4.3, -0.35, 3.3 + bob), P(-4.3, 0.35, 3.3 + bob), P(-7.0, wag, 5.4 + bob)], mat: 'pup' });
  return [...m, ear(1), ear(-1), tail];
}

// ---------- the cats ----------
const CAT = 1.55;
function cat(x, y, z, rot, fur, light) {
  const { P, B } = frame(x, y, z, rot, CAT);
  const body = cyl(...P(0, 0, 0).slice(0, 2), z, 2.3 * CAT, 1.5 * CAT, fur, 7, fur, rot);
  const head = B(1.9, 1.3, 0.35, 1.6, 1.6, 1.35, fur);
  const ears = [cone(...P(1.6, 0.75, 0).slice(0, 2), z + 1.7 * CAT, 0.45 * CAT, 0.8 * CAT, fur, 3, rot), cone(...P(1.6, 1.85, 0).slice(0, 2), z + 1.7 * CAT, 0.45 * CAT, 0.8 * CAT, fur, 3, rot)];
  // the tail curls round the front of the loaf
  const tail = thin({ p: [P(-1.9, -1.2, 0.15), P(-0.4, -2.55, 0.15), P(1.6, -2.1, 0.15), P(2.5, -0.6, 0.15), P(2.0, -0.4, 0.15), P(1.2, -1.6, 0.15), P(-0.4, -1.95, 0.15), P(-1.5, -0.9, 0.15)], mat: light });
  return [body, head, ...ears, tail];
}

// ---------- the garter snake ----------
const SNAKE = { segs: 16, gap: 1.55, amp: 2.2, wave: 13, k: 1.5 }; // k scales each segment
/** Point and tangent on the snake's sinuous track (a fixed wave along a straight line, so the body follows the head). */
function track(path, s) {
  const [A, Bp] = path, len = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]);
  const ux = (Bp[0] - A[0]) / len, uy = (Bp[1] - A[1]) / len;
  const k = (Math.PI * 2) / SNAKE.wave;
  const lat = Math.sin(s * k) * SNAKE.amp, dl = Math.cos(s * k) * SNAKE.amp * k;
  return { x: A[0] + ux * s - uy * lat, y: A[1] + uy * s + ux * lat, h: Math.atan2(uy + ux * dl, ux - uy * dl), len };
}
function snake(path, z, head, { tongue = false, tail0 = 0 } = {}) {
  const m = [];
  for (let i = SNAKE.segs - 1; i >= 0; i--) {
    const s = head - i * SNAKE.gap;
    if (s < tail0 || s < 0) continue; // still in the grass
    const p = track(path, s);
    if (s > p.len + 0.01) continue;   // gone into the grass at the far end
    const taper = i > SNAKE.segs - 5 ? 1 - (i - (SNAKE.segs - 5)) * 0.15 : 1;
    const k = SNAKE.k;
    if (i === 0) m.push(box(p.x, p.y, z, 1.9 * k, 1.3 * k, 0.8 * k, 'forest', 'olive', p.h));
    else m.push(box(p.x, p.y, z, 1.5 * k, 0.95 * taper * k, 0.65 * taper * k, 'forest', i % 3 === 1 ? 'stripe' : 'forest', p.h));
    if (i === 0 && tongue) {
      const c = Math.cos(p.h), sn = Math.sin(p.h), q = (u, v) => [p.x + u * c - v * sn, p.y + u * sn + v * c, z + 0.4 * k];
      m.push(thin({ p: [q(0.9 * k, -0.15 * k), q(0.9 * k, 0.15 * k), q(2.1 * k, 0)], mat: 'oxblood' }));
    }
  }
  return m;
}

// ---------- the paper cranes ----------
function crane(x, y, z, heading, flap, s, mat) {
  const { P } = frame(x, y, z, heading, s);
  const keel = thin({ p: [P(-3, 0, 0.6), P(0, 0, -1.3), P(3, 0, 0.6), P(0, 0, 1.2)], mat });
  const neck = thin({ p: [P(1.8, 0, 0.5), P(5.4, 0, 3.6), P(2.6, 0, 0.1)], mat });
  const beak = thin({ p: [P(5.4, 0, 3.6), P(6.7, 0, 3.0), P(5.1, 0, 3.15)], mat });
  const tail = thin({ p: [P(-1.8, 0, 0.5), P(-5.6, 0, 3.3), P(-2.6, 0, 0.1)], mat });
  const wing = (sg) => thin({ p: [P(-1.5, 0, 0.9), P(1.5, 0, 0.9), P(0.2, sg * 6.2, 0.9 + flap)], mat: mat === 'oxblood' ? 'oxblood' : 'cream' });
  return [keel, neck, beak, tail, wing(1), wing(-1)];
}
const V = [[0, 0], [-8, 7], [-8, -7], [-16, 14], [-16, -14], [-24, 21], [-24, -21]];

export function createEggs({ islands, view, reduced }) {
  const st = {
    pepper: null, // { path, cum, total, z, d0, t0, mode: 'run'|'stand', dist, hopT0 }
    cats: null,
    snake: null,  // { path, z, mode: 'in'|'bask'|'out', t0, head }
    cranes: null, // { from, to, z, s, t0, dur }
    hop: null,    // { t0, x0, x1, amp, spread }
  };
  const dirty = { pepper: false, cats: false, snake: false, cranes: false };
  const isl = (id) => islands().find((r) => r.isl.id === id);

  // --- Pepper's lap: the About island's beach, just inside the sand's edge
  function pepperPath() {
    const r = isl('about'); if (!r) return null;
    const t = r.isl.tiers[0], c = t.center;
    const pts = t.poly.map(([x, y]) => [c[0] + (x - c[0]) * 0.95, c[1] + (y - c[1]) * 0.95]);
    // start at the beach point nearest the viewer, so the first thing you see is her setting off
    let k = 0; pts.forEach((p, i) => { if (p[0] + p[1] > pts[k][0] + pts[k][1]) k = i; });
    const path = [...pts.slice(k), ...pts.slice(0, k)];
    const cum = [0];
    for (let i = 0; i < path.length; i++) { const a = path[i], b = path[(i + 1) % path.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    return { r, path, cum, total: cum[cum.length - 1], z: t.z0 + t.h };
  }
  function along(pp, d) {
    d = ((d % pp.total) + pp.total) % pp.total;
    let i = 0; while (pp.cum[i + 1] < d) i++;
    const a = pp.path[i], b = pp.path[(i + 1) % pp.path.length], k = (d - pp.cum[i]) / (pp.cum[i + 1] - pp.cum[i]);
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, h: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  const RUN = 26; // units per second: about 25 s for a lap

  const api = {
    /** 'arrived' (first call), 'again' (another lap) or 'hop' (called mid-lap). */
    pepper() {
      const now = performance.now();
      if (!st.pepper) {
        const pp = pepperPath(); if (!pp) return 'missing';
        st.pepper = { ...pp, dist: 0, d0: 0, t0: now, mode: reduced() ? 'stand' : 'run', hopT0: 0 };
        dirty.pepper = true; return 'arrived';
      }
      const p = st.pepper;
      if (reduced()) return 'again';
      if (p.mode === 'run') { p.hopT0 = now; return 'hop'; }
      p.mode = 'run'; p.t0 = now; p.d0 = p.dist; return 'again';
    },
    cats() {
      if (st.cats) return 'again';
      const r = isl('about'); if (!r) return 'missing';
      const t = r.isl.tiers[2], c = r.isl.center;
      st.cats = { r, z: t.z0 + t.h, at: [[c[0] - 12, c[1] + 46], [c[0] - 1, c[1] + 53]] };
      dirty.cats = true; return 'arrived';
    },
    /** 'arrived' | 'leaving' | 'busy' */
    snake() {
      const now = performance.now();
      const s = st.snake;
      if (!s || s.mode === 'gone') {
        const r = isl('writing'); if (!r) return 'missing';
        const t = r.isl.tiers[2], c = r.isl.center;
        const path = [[c[0] - 48, c[1] + 48], [c[0] + 14, c[1] + 36]]; // out of the grass by the telegraph pole
        st.snake = { r, path, z: t.z0 + t.h, mode: reduced() ? 'bask' : 'in', t0: now, head: reduced() ? Math.hypot(62, 12) * 0.82 : 0 };
        dirty.snake = true; return 'arrived';
      }
      if (s.mode !== 'bask') return 'busy';
      if (reduced()) { st.snake = null; dirty.snake = true; return 'leaving'; }
      s.mode = 'out'; s.t0 = now; s.from = s.head; return 'leaving';
    },
    konami() {
      const now = performance.now();
      const v = view();
      const z = 80 / Math.max(0.6, v.z);
      const H = v.y1 - v.y0, W = v.x1 - v.x0;
      const from = fromScreen(v.x0 - 60 / v.z, v.y0 + H * 0.3 + z), to = fromScreen(v.x1 + 60 / v.z, v.y0 + H * 0.52 + z);
      const px = W * v.z; // the crossing in css px
      st.cranes = { from, to, z, s: clamp(1.7 / v.z, 1.4, 4), t0: now, dur: reduced() ? 5000 : clamp(px / 150, 4.5, 10) * 1000, still: reduced() };
      if (!reduced()) st.hop = { t0: now + 250, x0: v.x0, x1: v.x1, amp: 12, spread: 1300 };
      dirty.cranes = true;
    },
    flinch() { if (!reduced()) { const v = view(); st.hop = { t0: performance.now(), x0: v.x0, x1: v.x1, amp: 5, spread: 120 }; } },
    /** Extra lift (projected units, up) for island i, whose centre projects to X, during a hop. */
    hop(X, now) {
      const h = st.hop; if (!h) return 0;
      const d = h.spread * clamp((X - h.x0) / Math.max(1, h.x1 - h.x0), 0, 1);
      const k = (now - h.t0 - d) / 560;
      if (k <= 0 || k >= 1) return 0;
      return h.amp * Math.sin(Math.PI * k) * (1 - 0.25 * k);
    },
    /** Which eggs are out (for `ls -a` and `stats`). */
    status: () => ({ pepper: !!st.pepper, cats: !!st.cats, snake: !!(st.snake && st.snake.mode !== 'gone'), cranes: !!st.cranes }),
    /** The GPU side was rebuilt (a tier change or a resize): redraw every egg that's out. */
    reset() { for (const k in dirty) dirty[k] = true; },

    /** Per frame: rewrite the sprites that changed and ride the islands' bob. Returns true while anything moves. */
    frame(now, gl, offPaper, offWire) {
      if (!gl.sprites) return false;
      const S = gl.sprites;
      let active = false;
      if (st.hop) { if (now - st.hop.t0 > st.hop.spread + 700) st.hop = null; else active = true; }

      // Pepper
      const p = st.pepper;
      if (p) {
        let moving = false, stride = 0, wag = 0, hop = 0;
        if (p.mode === 'run') {
          p.dist = Math.min(p.d0 + p.total, p.d0 + ((now - p.t0) / 1000) * RUN);
          if (p.dist >= p.d0 + p.total) { p.mode = 'stand'; p.dist = p.d0 + p.total; }
          else { moving = true; stride = p.dist / 1.6; wag = Math.sin(now / 70) * 0.9; }
        }
        if (p.hopT0) { const k = (now - p.hopT0) / 420; if (k < 1) { hop = Math.sin(Math.PI * k) * 3.2; moving = true; } else p.hopT0 = 0; }
        if (moving || dirty.pepper) {
          const a = along(p, p.dist);
          gl.setSprite(S.pepper, dachshund(a.x, a.y, p.z, a.h, { stride, wag, hop }), a.x, a.y);
          dirty.pepper = false; active = active || moving;
        }
        gl.placeSprite(S.pepper, offPaper[p.r.index], offWire[p.r.index]);
      }

      // the cats (static)
      const c = st.cats;
      if (c) {
        if (dirty.cats) {
          const [a, b] = c.at;
          gl.setSprite(S.cats, [...cat(a[0], a[1], c.z, 0.5, 'charcoal', 'slate'), ...cat(b[0], b[1], c.z, 2.4, 'ginger', 'cream')], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          dirty.cats = false;
        }
        gl.placeSprite(S.cats, offPaper[c.r.index], offWire[c.r.index]);
      }

      // the garter snake
      const s = st.snake;
      if (s) {
        const len = Math.hypot(s.path[1][0] - s.path[0][0], s.path[1][1] - s.path[0][1]);
        const BASK = len * 0.82, SPEED = 11;
        let moving = false, tail0 = 0;
        if (s.mode === 'in') {
          s.head = Math.min(BASK, ((now - s.t0) / 1000) * SPEED);
          if (s.head >= BASK) s.mode = 'bask'; else moving = true;
        } else if (s.mode === 'out') {
          s.head = s.from + ((now - s.t0) / 1000) * SPEED;
          if (s.head - SNAKE.segs * SNAKE.gap > len) { s.mode = 'gone'; gl.setSprite(S.snake, null); dirty.snake = false; }
          else moving = true;
        }
        if (s.mode !== 'gone' && (moving || dirty.snake)) {
          const m = snake(s.path, s.z, s.head, { tongue: moving && (now / 1000) % 0.9 < 0.25, tail0 });
          const hp = track(s.path, Math.max(0, s.head));
          gl.setSprite(S.snake, m.length ? m : null, hp.x, hp.y);
          dirty.snake = false; active = active || moving;
        }
        if (s.mode === 'gone') st.snake = null;
        else gl.placeSprite(S.snake, offPaper[s.r.index], offWire[s.r.index]);
      } else if (dirty.snake) { gl.setSprite(S.snake, null); dirty.snake = false; }

      // the cranes
      const k = st.cranes;
      if (k) {
        const p01 = (now - k.t0) / k.dur;
        if (p01 >= 1) { st.cranes = null; gl.setSprite(S.cranes, null); active = true; }
        else {
          const e = k.still ? 0.45 : p01;
          const x = k.from[0] + (k.to[0] - k.from[0]) * e, y = k.from[1] + (k.to[1] - k.from[1]) * e;
          const hd = Math.atan2(k.to[1] - k.from[1], k.to[0] - k.from[0]);
          const c0 = Math.cos(hd), s0 = Math.sin(hd), t = now / 1000;
          const m = [];
          V.forEach(([u, v], i) => {
            const cx = x + (u * c0 - v * s0) * k.s * 1.3, cy = y + (u * s0 + v * c0) * k.s * 1.3;
            const flap = k.still ? 1.2 : Math.sin(t * 8.5 + i * 0.9) * 2.6;
            const bob = k.still ? 0 : Math.sin(t * 2 + i) * 1.2;
            m.push(...crane(cx, cy, k.z + bob, hd, flap, k.s, i === 0 ? 'oxblood' : 'parchment'));
          });
          if (!k.still || dirty.cranes) { gl.setSprite(S.cranes, m, x, y); dirty.cranes = false; }
          gl.placeSprite(S.cranes, 0, 0);
          active = true;
        }
      }
      return active;
    },
  };
  return api;
}


