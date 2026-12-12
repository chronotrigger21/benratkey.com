// The Gazette's layout, worked out at build time (r3-02's js/app.js, moved into the build as the
// build plan asks): the Morse rules, the front page's variable-width columns, and the editions
// (today's paper and the back issues). Pure functions, unit tested in test/unit/gazette.test.js.

// ---------- Morse ----------

const MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
};

/** "Round up" -> ".-. --- ..- -. -..  ..- .--." (letters split by a space, words by two). */
export function morseCode(text) {
  return String(text).toUpperCase().trim().split(/\s+/).map((w) => [...w].map((ch) => {
    const c = MORSE[ch];
    if (!c) throw new Error(`No Morse for "${ch}" in "${text}"`);
    return c;
  }).join(' ')).join('  ');
}

// r3-02's geometry: a dot is 3 units, a dash 10, 3 between symbols, 9 between letters, 19 between words.
const DOT = 3, DASH = 10, GAP = 3, LETTER = 9, WORD = 19;

/** The bars of a Morse rule: { bars: [{ x, w }], width }. */
export function morseBars(text) {
  const bars = [];
  let x = 0;
  const wordsList = String(text).toUpperCase().trim().split(/\s+/);
  wordsList.forEach((word, wi) => {
    if (wi) x += WORD - GAP;
    [...word].forEach((ch, ci) => {
      if (ci) x += LETTER - GAP;
      for (const sym of MORSE[ch] ?? '') {
        const w = sym === '.' ? DOT : DASH;
        bars.push({ x, w });
        x += w + GAP;
      }
    });
  });
  return { bars, width: Math.max(0, x - GAP) };
}

/**
 * An SVG of the rule (aria-hidden: the label it spells is always written beside it). With
 * `height`, the SVG gets a fixed size (a dot is then height × 3/13 px wide); without, CSS sizes it.
 */
export function morseSvg(text, { height } = {}) {
  const { bars, width } = morseBars(text);
  const rects = bars.map((b) => `<rect x="${b.x}" y="5" width="${b.w}" height="3" rx="1.5"/>`).join('');
  const size = height ? ` width="${Math.round(((width + 4) * height) / 13)}" height="${height}"` : '';
  return `<svg viewBox="-2 0 ${width + 4} 13"${size} preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${rects}</svg>`;
}

// ---------- the front page's columns (r2-05, recalibrated for the real posts) ----------
// Spans are out of 12. Length sets a post's width; recency sets its place. The real posts run
// from about 300 words (philadelphia and vibecamp) to about 5,000 (the interviews).

export const spanFor = (words) => (words >= 3000 ? 6 : words >= 1500 ? 5 : words >= 950 ? 4 : 3);
export const leadSpan = (words) => Math.min(8, Math.max(6, 6 + Math.floor(words / 700)));

/** The front page's items, newest first: the lead, series boxes, and single stories. */
export function buildItems(posts) {
  if (!posts.length) return [];
  const [lead, ...rest] = posts;
  const items = [{ type: 'lead', post: lead, pref: leadSpan(lead.words), min: 6 }];
  const placed = new Set();
  const seriesItem = (id) => {
    placed.add(id);
    const members = rest.filter((q) => q.series === id);
    const pref = Math.min(9, members.reduce((s, q) => s + spanFor(q.words), 0));
    return { type: 'series', id, members, lead: lead.series === id ? lead : null, pref: Math.max(4, pref), min: 4 };
  };
  // The lead's own series sits beside it.
  if (lead.series && rest.some((q) => q.series === lead.series)) items.push(seriesItem(lead.series));
  for (const p of rest) {
    if (p.series) {
      if (!placed.has(p.series)) items.push(seriesItem(p.series));
      continue;
    }
    items.push({ type: 'story', post: p, pref: spanFor(p.words), min: 3 });
  }
  return items;
}

/**
 * Greedy row packing: an item shrinks to fill a row's remainder if it can; otherwise the row
 * closes and its items stretch to 12. On a phone, short stories (span 3–4) pair up two across
 * (`ph: 'half'` / `'half right'`).
 */
export function packRows(items) {
  const rows = [];
  let cur = [];
  let used = 0;
  const close = () => {
    if (!cur.length) return;
    const total = cur.reduce((s, c) => s + c.span, 0);
    if (total < 12) {
      const raw = cur.map((c) => (c.span * 12) / total);
      cur.forEach((c, i) => (c.span = Math.floor(raw[i])));
      let left = 12 - cur.reduce((s, c) => s + c.span, 0);
      const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      for (const [, i] of order) {
        if (!left) break;
        cur[i].span++;
        left--;
      }
    }
    rows.push(cur);
    cur = [];
    used = 0;
  };
  for (const it of items) {
    let s = it.pref;
    if (used + s > 12) {
      if (used && used + it.min <= 12) s = 12 - used;
      else close();
    }
    cur.push({ ...it, span: s });
    used += s;
    if (used >= 12) close();
  }
  close();
  for (const row of rows) {
    let wait = null;
    for (const it of row) {
      const short = it.type === 'story' && it.span <= 4;
      if (!short) {
        wait = null;
        continue;
      }
      if (wait) {
        wait.ph = 'half';
        it.ph = 'half right';
        wait = null;
      } else wait = it;
    }
  }
  return rows;
}

// ---------- editions ----------

const roman = (n) => {
  const m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let r = '';
  for (const [v, s] of m) while (n >= v) { r += s; n -= v; }
  return r;
};

/** Volumes count years from the first post's year: 2021 is Vol. I. */
export const volume = (year, firstYear) => `Vol. ${roman(year - firstYear + 1)}`;

/** The years that have posts, oldest first. */
export const postYears = (posts) => [...new Set(posts.map((p) => p.date.year))].sort((a, b) => a - b);

/**
 * An edition: the front page as it stood at the end of `year` (today's paper for the latest year).
 * `date` is the edition's date: its newest post's day, or for today's paper, the newer of the
 * newest post and the newest telegram.
 */
export function edition(posts, year, wire = []) {
  const years = postYears(posts);
  const last = years.at(-1);
  const list = posts.filter((p) => p.date.year <= year);
  const back = year !== last;
  let date = list[0]?.date.day ?? null;
  if (!back && wire[0] && (!date || wire[0].sent.slice(0, 10) > date)) date = wire[0].sent.slice(0, 10);
  return { year, posts: list, date, back, volume: volume(year, years[0] ?? year), no: list.length };
}
