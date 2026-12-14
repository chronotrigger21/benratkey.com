// The demo guestbook for the phase 2 concepts (docs/sections/guestbook.md): invented visitors, for
// the prototypes only, never shipped. Entry 1 is Ben's own (he signs first), with his words as a
// copy slot. Everything is seeded, so a fill always holds the same people, pieces and pages.
import { randomChoices } from '../../../../site/world/knicks/kit.js';
import { rng } from '../../../../site/world/geometry.js';
import tray from '../knick-knacks/tray.json';

const files = import.meta.glob('../knick-knacks/r1/*.js', { eager: true });
const byId = Object.fromEntries(Object.values(files).map((m) => [m.default.id, m.default]));
/** The tray: Ben's 19 kept pieces, in his order. */
export const TRAY = tray.pieces.map((id) => byId[id]).filter(Boolean);
export const model = (id) => byId[id];

const FIRST = ['Marisol', 'Odette', 'Kwame', 'Ines', 'Teodor', 'Priya', 'Hollis', 'Wren', 'Anouk', 'Desmond', 'Yuki', 'Bram', 'Celeste', 'Ifeoma', 'Lars', 'Paloma', 'Rafferty', 'Saoirse', 'Tobias', 'Mireille', 'Dov', 'Esme', 'Joaquin', 'Nell', 'Oren', 'Agnieszka', 'Felix', 'Hana', 'Ilse', 'Quill'];
const LAST = ['T.', 'A.', 'Okafor', 'B.', 'Lindqvist', 'R.', 'M.', 'Castellanos', '', '', 'van Dijk', 'S.', 'Moreau', 'K.', ''];
const PLACES = ['Halifax', 'Lisbon', 'a train through Ohio', 'Tromsø', 'Oaxaca', 'the library', 'Leeds', 'Kyoto', 'my porch', 'Montréal', 'Ghent', 'a ferry', 'Wellington', 'Tucson', 'Cork', '', '', ''];
const MESSAGES = [
  'Found this through the Gazette. Stayed for the boat.',
  'I left a lantern by the water. Hope that is all right.',
  'The dev mode switch made me laugh out loud.',
  'Hello from someone who also kept a blog in 2009.',
  'My windmill points at the lighthouse on purpose.',
  'This is the most charming corner of the web I have seen in a while.',
  'Left a duck. Ducks are always welcome.',
  'Came for Hard 17, lost an hour to the islands.',
  'Signed on my phone in a waiting room. Thank you for the calm.',
  'A guestbook! I did not know I missed these.',
  'The pumpkin is for my daughter, who picked the colour.',
  'Tiny crab reporting for duty.',
  'Your telegrams are my favourite thing to read on Sundays.',
  'I turned my hourglass so the sand faces the sea.',
  'Paper crane, folded with care. Hi Ben.',
  'Found the snake. Told no one. Except this book.',
  'Old friend, new site. It suits you.',
  'Waving from the other side of the tailnet.',
  'The pinwheel spins! Delighted.',
  'Visited at night and the lamps were on. Lovely.',
  'Brought a picnic. Someone else bring the lemonade.',
  'A cairn, one stone for each time I came back.',
  'Hello from a fellow maker of small odd websites.',
  'I keep coming back to see who else has signed.',
  'Floppy disk, for old times. 1.44 MB of good wishes.',
  'My kid insisted on the mushroom. She was right.',
  'Thank you for writing about Memex. It changed how I take notes.',
  'Birdhouse, empty for now, waiting for a tenant.',
  'Signed between two meetings. Felt like a holiday.',
  'The umbrella is for the beach days you deserve.',
  'Dovecote, because letters should still arrive by bird.',
  'Hi! Long-time reader, first-time knick-knack.',
  'A candle for the night shift.',
  'Flag planted. This island is now 1% mine.',
  'The tide here is very forgiving.',
  'Love the little odometer by the door.',
];
const NOTE_LONG = ' I read the whole back catalogue in one sitting and then came here to say so, which is what a guestbook is for, I think.';

const DAY = 86400000;
const TODAY = Date.UTC(2026, 11, 13);
const fmtDate = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * n entries, oldest first (No. 1 is Ben's). Each: { no, name, site, place, date, message, slot (Ben's
 * copy slot instead of a message), piece, choices, facing }.
 */
export function entries(n, seed = 1) {
  const R = rng(seed * 104729 + 7);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const out = [];
  const pool = TRAY.filter((m) => m.id !== 'snake');
  const span = Math.max(30, n * 2.2); // days from the first signature to today
  for (let i = 0; i < n; i++) {
    const age = i === 0 ? span : span * (1 - (i + R() * 0.8) / n); // oldest first, always in order
    const m = i === 0 ? model('lantern') : R() < 0.03 ? model('snake') : pick(pool);
    const first = pick(FIRST), last = pick(LAST);
    const e = {
      no: i + 1,
      name: i === 0 ? 'Ben Ratkey' : `${first}${last ? ' ' + last : ''}`,
      site: i === 0 ? '' : R() < 0.3 ? `${first.toLowerCase()}.example.net` : '',
      place: i === 0 ? '' : pick(PLACES),
      date: fmtDate(TODAY - Math.round(age) * DAY),
      message: i === 0 ? '' : pick(MESSAGES) + (R() < 0.12 ? NOTE_LONG : ''),
      slot: i === 0 ? 'Your first entry: a welcome, in your words' : null,
      piece: m.id,
      choices: randomChoices(m, R),
      facing: (R() - 0.5) * 3.2, // mostly toward the sea, as a visitor would turn it
    };
    out.push(e);
  }
  return out;
}

/** ?fill= for the concepts: 0, 8, 40 (the default) or 150. */
export const FILLS = [0, 8, 40, 150];
export function fillOf(q, fills = FILLS, dflt = 40) {
  const f = +q.get('fill');
  return fills.includes(f) && q.get('fill') !== null ? f : dflt;
}
