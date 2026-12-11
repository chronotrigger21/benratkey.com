// Results: the device label, sending runs to the bench server, storage between reloads,
// and the results table with a Copy button (used by bench pages and by the run-everything launcher).


const DEVICE = 'bench:device';
export const RESULTS = (sid) => `bench:results:${sid}`;

export function getDevice() {
  try { return localStorage.getItem(DEVICE) || ''; } catch (e) { return ''; }
}
export function setDevice(name) {
  try { localStorage.setItem(DEVICE, name); } catch (e) { /* ignore */ }
}
/** Ask once per browser (stored in localStorage). */
export function ensureDevice() {
  let d = getDevice();
  if (!d) {
    d = (prompt('Name this device for the bench results (for example "Pixel 10a" or "wife\'s iPhone"):', '') || '').trim() || 'unnamed device';
    setDevice(d);
  }
  return d;
}

// ---------- the bench server ----------
let serverP = null;
/** True when the page is served by tools/bench-server.py (GET /results answers {server:'bench'}). */
export function hasServer() {
  if (!serverP) {
    serverP = fetch('/results', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !!(j && j.server === 'bench'))
      .catch(() => false);
  }
  return serverP;
}
/** POST one run's JSON to the bench server. Resolves to true if it was stored. */
export async function send(result) {
  if (!(await hasServer())) return false;
  try {
    const r = await fetch('/results', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result) });
    return r.ok;
  } catch (e) { return false; }
}

// ---------- storage between reloads ----------
export function loadResults(sid) {
  try { return JSON.parse(sessionStorage.getItem(RESULTS(sid)) || '[]'); } catch (e) { return []; }
}
export function saveResults(sid, list) {
  try { sessionStorage.setItem(RESULTS(sid), JSON.stringify(list)); } catch (e) { /* ignore */ }
}

// ---------- the table ----------
const COLS = [
  ['page', 'page', 9], ['tier', 'tier', 4], ['run', 'run', 3], ['p50', 'p50', 6], ['p95', 'p95', 6], ['p99', 'p99', 6],
  ['mean', 'mean', 6], ['max', 'max', 7], ['over16', '>16.7', 6], ['over33', '>33.3', 6], ['frames', 'frames', 6], ['durationMs', 'ms', 6], ['_sent', 'sent', 8],
];
const median = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };

/** Median of the runs per page and tier: the line to quote. */
export function summarize(results) {
  const groups = new Map();
  for (const r of results) {
    const k = `${r.page}|${r.tier}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  return [...groups.values()].map((rs) => {
    const m = (f) => Math.round(median(rs.map((r) => r[f])) * 10) / 10;
    return { page: rs[0].page, renderer: rs[0].renderer, tier: rs[0].tier, run: `med/${rs.length}`, p50: m('p50'), p95: m('p95'), p99: m('p99'), mean: m('mean'), max: Math.max(...rs.map((r) => r.max)), over16: m('over16'), over33: m('over33'), frames: m('frames'), durationMs: m('durationMs'), _sent: '', meets: m('p95') <= 16.7 };
  });
}

const cell = (r, k) => (k === '_sent' ? (r._sent === true ? 'sent' : r._sent === false ? 'not sent' : '') : k === 'page' ? String(r.page || '').replace(/^r2-bench-/, '') : r[k] ?? '');

export function textTable(results, { withSummary = true } = {}) {
  const rows = withSummary ? [...summarize(results), ...results] : results;
  const line = (vals) => vals.map((v, i) => String(v).padEnd(COLS[i][2])).join(' ');
  return [line(COLS.map((c) => c[1])), ...rows.map((r) => line(COLS.map(([k]) => cell(r, k))))].join('\n');
}

export function header(results) {
  const r = results[0] || {};
  return `benratkey.com bench · device "${r.device || getDevice()}" · ${r.viewport ? `${r.viewport.w}x${r.viewport.h}` : ''} @${r.dpr || devicePixelRatio}x · ~${r.refreshHz || '?'} Hz · ${r.ua || navigator.userAgent}`;
}

/** Plain text for the clipboard: header, table, then one JSON line per run. */
export function clipboardText(results) {
  return `${header(results)}\n\n${textTable(results)}\n\nJSON (one line per run):\n${results.map((r) => JSON.stringify(r)).join('\n')}\n`;
}

/** Copy, falling back to execCommand because navigator.clipboard needs a secure context
 *  and the bench server is plain http on the LAN. */
export async function copyText(text) {
  try { if (navigator.clipboard && isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* fall through */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
  document.body.appendChild(ta);
  ta.select(); ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  return ok;
}

/** An HTML table element: summary rows (median of runs, marked ✓ when p95 ≤ 16.7 ms) then every run. */
export function htmlTable(results) {
  const t = document.createElement('table');
  t.className = 'bx-table';
  const sum = summarize(results);
  const tr = (r, cls) => `<tr class="${cls}">${COLS.map(([k]) => `<td class="c-${k}">${cell(r, k)}${k === 'p95' && r.meets !== undefined ? (r.meets ? ' ✓' : '') : ''}</td>`).join('')}</tr>`;
  t.innerHTML = `<thead><tr>${COLS.map((c) => `<th>${c[1]}</th>`).join('')}</tr></thead>` +
    `<tbody class="bx-sum">${sum.map((r) => tr(r, `sum ${r.tier}`)).join('')}</tbody>` +
    `<tbody>${results.map((r) => tr(r, `${r.tier}${r.interrupted ? ' interrupted' : ''}`)).join('')}</tbody>`;
  return t;
}

/** p95 of a set of results for a phase, for the per-phase view. */
export function phaseTable(results) {
  const phases = [...new Set(results.flatMap((r) => Object.keys(r.phases || {})))];
  const groups = summarize(results);
  return { phases, rows: groups.map((g) => ({ ...g, phase: Object.fromEntries(phases.map((p) => [p, Math.round(median(results.filter((r) => r.page === g.page && r.tier === g.tier).map((r) => r.phases?.[p]?.p95 || 0)) * 10) / 10])) })) };
}
export { median };
