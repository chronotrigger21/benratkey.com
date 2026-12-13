// The knick-knack bench's island view (docs/sections/guestbook.md, phase 1): the real world, with the
// Guestbook island refitted for the test before the world boots. It gets a sandy beach on its front
// (the shelf the plan proposed), keeps the inn, the lectern, the lamppost and some trees, and holds
// knick-knacks in slots on the meadow, the beach and the water at a chosen fill:
//   ?fill=0 | each | 10 | 40 | 150   (each = one of every piece in the round)
//   ?seed=N                          reshuffle: other pieces, choices, facings and slots
//   ?size=0.6 | 0.8 | 1              scale every piece (1 = as modelled, as on the turntables)
//   ?set=tray | all                  the kept pieces (tray.json, the default) or the whole round
//   ?only=windmill,pinwheel          fill with just these (motion and performance checks)
//   ?pools=world | soft | none       the pieces' glow in dev mode (the world's, softer, or none)
//   ?inn=<id> | today                the inn (sketches/sections/guestbook/inns/), or today's house
//   ?r=r1                            the round
// The world's own switches work too: ?amb=noon|golden|night|…, ?mode=dev|paper, ?debug.
//
// Provisional on purpose: the island simply widens until the slots fit (buildWorld then slides it
// clear of the mainland); how the Guestbook really grows is phase 2's question. The pieces stand
// still here (only the turntables animate), and lamps use the world's usual halo size.
import '../../site/styles/tokens.css';
import '../../site/styles/base.css';
import '../../site/styles/plain.css';
import '../../site/world/styles/style.css';
import '../../site/world/styles/pages.css';
import '../../site/world/styles/console.css';
import '../../site/world/styles/handoff.css';
import './island.css';
import { ISLANDS, buildIsland, rng } from '../../site/world/geometry.js';
import { defaults, instance, randomChoices } from '../../site/world/knicks/kit.js';
import { inns, modelsOf, pickRound } from './models.js';
import tray from '../../sketches/sections/guestbook/knick-knacks/tray.json';

const q = new URLSearchParams(location.search);
const round = pickRound(q);
const SET = q.get('set') === 'all' ? 'all' : 'tray';
const only = q.get('only')?.split(',').filter(Boolean);
const models = modelsOf(round).filter((m) => (only ? only.includes(m.id) : SET === 'all' || tray.pieces.includes(m.id)));
const POOLS = { world: 1, soft: 0.3, none: 0 };
const pools = q.get('pools') in POOLS ? q.get('pools') : 'soft';
const FILLS = ['0', 'each', '10', '40', '150'];
const fill = FILLS.includes(q.get('fill')) ? q.get('fill') : 'each';
const SIZES = ['0.6', '0.8', '1'];
const size = SIZES.includes(q.get('size')) ? q.get('size') : '1';
const seed = Number.isFinite(+q.get('seed')) && q.get('seed') ? Math.abs(Math.round(+q.get('seed'))) : 1;
const want = fill === 'each' ? models.length : +fill;

// ---------- the island, at radius r ----------
const def = ISLANDS.find((d) => d.id === 'guestbook');
const T = (s, h, side, top, off) => ({ s, h, side, top, off });
const KEEP = ['house', 'signpost', 'lectern', 'lamppost'];
// the inn: one of the designs (sketches/sections/guestbook/inns/), or today's house
const innModel = inns.find((m) => m.id === q.get('inn')) || (q.get('inn') === 'today' ? null : inns[0]);
const INN_FACING = -0.45; // a three-quarter view: its front and one side
const hull2 = (pts) => {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
// its footprint at the origin, turned the way it will face
const innHull = innModel && hull2(instance(innModel, defaults(innModel), 0, 0, 0, INN_FACING).meshes.flatMap((m) => m.faces.flatMap((f) => f.p.map((p) => [p[0], p[1]]))));
const nearInn = (pt, at, pad) => innHull && (() => { const h = innHull.map(([x, y]) => [x + at[0], y + at[1]]); return inPoly(pt, h) || edgeDist(pt, h) < pad; })();
const TREES = [[-52, 10, 0.9], [-56, -30, 0.75], [4, -62, 0.85], [44, -44, 0.8, true]];

/** The Guestbook def at radius r: the meadow shrinks and slides back, leaving sand at the front. */
function shape(r) {
  // r1 rating: a narrower beach (the meadow filled long before the sand)
  const k = r / 95, off = [-10 * k, -10 * k], squeeze = 0.88 * k; // old layout → the meadow
  const at = ([x, y]) => [off[0] + x * squeeze, off[1] + y * squeeze];
  const fixed = def.props.filter((p) => KEEP.includes(p.type)).map((p) => ({ ...p, at: at(p.at) }));
  const house = fixed.find((p) => p.type === 'house');
  if (innModel) Object.assign(house, { type: 'inn', build: (X, Y, Z) => instance(innModel, defaults(innModel), X, Y, Z, INN_FACING) });
  // nothing else stands inside the inn's footprint
  const clear = (p) => p === house || !nearInn(p.at, house.at, 5);
  const trees = TREES.map(([x, y, s, round]) => ({ type: 'tree', tier: 1, at: at([x, y]), s, round })).filter(clear);
  fixed.splice(0, fixed.length, ...fixed.filter(clear));
  return {
    ...def, r,
    tiers: [T(1, 8, 'kraft', 'sand'), { s: 0.84, h: 2.5, side: 'kraftDark', top: 'kraftDark', sheet: true, off }, T(0.8, 10, 'moss', 'meadow', off)],
    props: [...fixed, ...trees],
  };
}

// ---------- slots ----------
const inPoly = (pt, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const edgeDist = (pt, poly) => {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy;
    const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * vx + (pt[1] - a[1]) * vy) / l2));
    best = Math.min(best, Math.hypot(pt[0] - a[0] - vx * t, pt[1] - a[1] - vy * t));
  }
  return best;
};
const R0 = 110; // r1 rating: a bigger island than today's 95, for pieces at full size
const SP = 5 + 8 * +size; // slot spacing in world units (a piece is about 6–10 across at size 1)

/** Every free slot on the island at radius r (relative to its centre), by kind. */
function slots(r) {
  const d = shape(r), isl = buildIsland(d, 0, 0);
  const sand = isl.tiers[0].poly, sheet = isl.tiers[1].poly, meadow = isl.tiers[2].poly;
  const blocked = (pt) => isl.props.some((p) => {
    if (p.type === 'tuft') return false;
    const [x, y] = p.base;
    if (p.type === 'house') return Math.abs(pt[0] - x) < 24 && Math.abs(pt[1] - y) < 19;
    if (p.type === 'inn') return nearInn(pt, [x, y], 7);
    return Math.hypot(pt[0] - x, pt[1] - y) < (p.type === 'tree' ? 11 : 10);
  });
  const out = { land: [], beach: [], water: [] };
  for (let row = -20; row <= 20; row++) {
    for (let col = -20; col <= 20; col++) {
      const pt = [col * SP + (row % 2 ? SP / 2 : 0), row * SP * 0.87];
      if (Math.hypot(...pt) > r * 1.1 || blocked(pt)) continue;
      if (inPoly(pt, meadow)) { if (edgeDist(pt, meadow) > 6) out.land.push(pt); }
      else if (inPoly(pt, sand) && !inPoly(pt, sheet) && edgeDist(pt, sand) > 6 && edgeDist(pt, sheet) > 6) out.beach.push(pt);
    }
  }
  // the water: two rings off the front half of the coast (the back is hidden behind the island)
  for (const [out0, step] of [[11, 17], [25, 20]]) {
    const n = Math.round((Math.PI * 2 * (r + out0)) / step);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, dir = [Math.cos(a), Math.sin(a)];
      if (dir[0] + dir[1] < -0.35) continue;
      let lo = 0, hi = r * 2; // walk out to the coast, then off it
      for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; (inPoly([dir[0] * m, dir[1] * m], sand) ? (lo = m) : (hi = m)); }
      out.water.push([dir[0] * (lo + out0), dir[1] * (lo + out0)]);
    }
  }
  return { ...out, def: d };
}

/** Grow the island until the slots fit the fill, with some room to spare: the meadow must hold the
 *  land-only pieces, and the meadow and beach together everything that isn't afloat. */
function fit() {
  const only = (k) => models.filter((m) => (m.where || ['land']).every((w) => w === k)).length / models.length;
  const n = fill === 'each' ? 1 : want / models.length;
  const needLand = only('land') * models.length * n * 1.15, needDry = (1 - only('water')) * models.length * n * 1.15;
  for (let r = R0; ; r += 8) {
    const s = slots(r);
    if ((s.land.length >= needLand && s.land.length + s.beach.length >= needDry) || r > 400) return { r, ...s };
  }
}

// ---------- the fill ----------
const R = rng(seed * 7919 + 17);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const { r, def: island, ...free } = fit();
for (const k of Object.keys(free)) shuffle(free[k]);
const scaled = (piece, at, s) => {
  if (s === 1) return piece;
  const sp = (p) => [at[0] + (p[0] - at[0]) * s, at[1] + (p[1] - at[1]) * s, at[2] + (p[2] - at[2]) * s];
  const mo = (m) => m && { ...m, at: m.at && sp(m.at), amp: m.kind === 'bob' ? m.amp * s : m.amp };
  return { ...piece, meshes: piece.meshes.map((m) => ({ ...m, motion: mo(m.motion), faces: m.faces.map((f) => ({ ...f, p: f.p.map(sp) })) })), lamps: piece.lamps.map(sp), top: at[2] + (piece.top - at[2]) * s };
};
const facing = () => (R() - 0.5) * 3.2; // mostly toward the sea, as a visitor would turn it
const pool = models.filter((m) => !m.secret || fill === 'each');
const placed = [];
const put = (model) => {
  const kinds = shuffle((model.where || ['land']).slice());
  const kind = kinds.find((k) => free[k].length);
  if (!kind) return false;
  const [x, y] = free[kind].pop(), choices = randomChoices(model, R), f = facing();
  placed.push({ model, kind, choices });
  island.props.push({
    type: 'knick', tier: kind === 'land' ? 1 : 0, at: [x, y], water: kind === 'water',
    build: (X, Y, Z) => ({ ...scaled(instance(model, choices, X, Y, Z, f), [X, Y, Z], +size), glow: POOLS[pools] }),
  });
  return true;
};
if (fill === 'each') for (const m of models) put(m);
else for (let tries = 0; placed.length < want && tries < want * 20; tries++) put(pool[Math.floor(R() * pool.length)]);
Object.assign(def, island);

// ---------- the panel ----------
const link = (over) => {
  const p = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(over)) (v == null ? p.delete(k) : p.set(k, v));
  return `${location.pathname}?${p}`;
};
const counts = placed.reduce((c, p) => ((c[p.kind] = (c[p.kind] || 0) + 1), c), {});
const amb = q.get('amb'), dev = q.get('mode') === 'dev';
const panel = document.createElement('aside');
panel.className = dev ? 'kb-panel kb-dark' : 'kb-panel';
panel.innerHTML = `
  <p class="kb-title">Knick-knacks on the island <small>round ${round.replace(/^r/, '')}</small></p>
  <p class="kb-row"><span>Fill</span>${FILLS.map((f) => `<a href="${link({ fill: f })}"${f === fill ? ' aria-current="true"' : ''}>${f === 'each' ? 'one of each' : f === '0' ? 'empty' : f}</a>`).join('')}
    <a class="kb-shuffle" href="${link({ seed: seed + 1 })}">↻ Reshuffle</a></p>
  <p class="kb-row"><span>Light</span>${[['noon', 'Day'], ['golden', 'Golden'], ['night', 'Night'], [null, 'Clock']].map(([a, l]) => `<a href="${link({ amb: a })}"${a === amb ? ' aria-current="true"' : ''}>${l}</a>`).join('')}
    <a href="${link({ mode: dev ? 'paper' : 'dev' })}"${dev ? ' aria-current="true"' : ''}>Dev mode</a></p>
  <p class="kb-row"><span>Pieces</span>${[['tray', `the tray (${tray.pieces.length})`], ['all', 'all of round 1']].map(([v, l]) => `<a href="${link({ set: v === 'tray' ? null : v, only: null })}"${v === SET && !only ? ' aria-current="true"' : ''}>${l}</a>`).join('')}
    <a href="${link({ only: 'windmill,pinwheel,flag,boat,duck,candle', set: null })}"${only ? ' aria-current="true"' : ''}>only the movers</a></p>
  <p class="kb-row"><span>Inn</span>${[...inns.map((m) => [m.id, m.name.replace(/^The /, '')]), ['today', 'today’s house']].map(([v, l]) => `<a href="${link({ inn: v === inns[0]?.id ? null : v })}"${(innModel ? innModel.id : 'today') === v ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</p>
  <p class="kb-row"><span>Size</span>${SIZES.map((z) => `<a href="${link({ size: z === '1' ? null : z })}"${z === size ? ' aria-current="true"' : ''}>${z === '1' ? 'as modelled' : `${Math.round(z * 100)}%`}</a>`).join('')}</p>
  ${dev ? `<p class="kb-row"><span>Glow</span>${Object.keys(POOLS).map((v) => `<a href="${link({ pools: v === 'soft' ? null : v })}"${v === pools ? ' aria-current="true"' : ''}>${{ world: 'the world’s', soft: 'soft', none: 'none' }[v]}</a>`).join('')}</p>` : ''}
  <p class="kb-note">${placed.length} pieces: ${['land', 'beach', 'water'].filter((k) => counts[k]).map((k) => `${counts[k]} ${k === 'land' ? 'on the meadow' : k === 'beach' ? 'on the beach' : 'afloat'}`).join(', ') || 'none'}. Island radius ${r} (today’s is 95). Seed ${seed}.${only ? ` Only ${only.join(', ')}.` : ''}</p>
  <p class="kb-row"><a href="${location.pathname.replace(/island\/.*$/, '')}?r=${round}">← Turntables</a><button type="button" class="kb-hide" aria-label="Hide this panel">Hide</button></p>`;
const hide = panel.querySelector('.kb-hide');
const fold = (min) => { panel.classList.toggle('kb-min', min); hide.textContent = min ? 'Knick-knacks ▴' : 'Hide'; };
hide.addEventListener('click', () => fold(!panel.classList.contains('kb-min')));
fold(innerWidth < 600); // phones: start folded, the island needs the room
document.body.append(panel);
window.__island = { r, placed: placed.map((p) => ({ id: p.model.id, kind: p.kind })), free: Object.fromEntries(Object.entries(free).map(([k, v]) => [k, v.length])) };

// ---------- boot the world (as site/entries/world.js does) ----------
const root = document.documentElement;
if (root.classList.contains('world')) {
  import('../../site/world/projects.js')
    .then((m) => m.prepare())
    .then(() => import('../../site/world/main.js'))
    .catch((e) => {
      console.error(e);
      root.classList.remove('world', 'boot-dev');
    });
}
