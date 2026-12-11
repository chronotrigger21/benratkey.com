// benratkey.com bench harness: the entry point every bench page imports.
//
//   import { registerScene, bench } from '../_shared/bench/bench.js';
//   // build with bench.tier ('full' | 'lite'), then:
//   registerScene({ name, renderer, ready, setTier, setMode, glideTo, home, reset });
//
// URL switches:
//   ?debug          frame meter only; the auto lighter tier still runs
//   ?bench          plays the fixed script 6 times (full, lite, full, lite, full, lite), reloading
//                   between runs, then shows a results table (and POSTs each run to the bench server)
//   ?tier=lite|full force a tier outside bench mode
// See README.md for the scene contract.
import { createRecorder, sample, estimateRefresh, storedRefresh, REFRESH_KEY } from './frames.js';
import { mountMeter } from './meter.js';
import { initialTier, autoTier, prefersReducedMotion } from './tier.js';
import { SCRIPT, SCRIPT_VERSION, runScript } from './script.js';
import { ensureDevice, getDevice, setDevice, send, hasServer, loadResults, saveResults, htmlTable, clipboardText, copyText, phaseTable } from './results.js';
import { getQueue, advanceQueue, addAll, newSid } from './queue.js';

export { initialTier, autoTier } from './tier.js';
export { createRecorder, stats } from './frames.js';
export { mountMeter } from './meter.js';

/** Runs per page: interleaved so heat and background noise hit both tiers alike. */
export const PLAN = [['full', 1], ['lite', 1], ['full', 2], ['lite', 2], ['full', 3], ['lite', 3]];

const params = new URLSearchParams(location.search);
const isBench = params.has('bench');
const step = isBench ? Math.max(0, Math.min(PLAN.length - 1, parseInt(params.get('step') || '0', 10) || 0)) : -1;

/** What the page should know before it builds anything. */
export const bench = {
  mode: isBench ? 'bench' : params.has('debug') ? 'debug' : null,
  /** The tier to build first: the plan's tier in bench mode, otherwise initialTier(). */
  tier: isBench ? PLAN[step][0] : initialTier(),
  run: isBench ? PLAN[step][1] : 0,
  step,
};

// stylesheet for the meter and the results overlay
if (bench.mode) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = new URL('./bench.css', import.meta.url).href;
  document.head.appendChild(l);
}

/** Keep the screen on while benching. Needs a secure context (https or localhost), so on the
 *  plain-http LAN bench server it's usually unavailable: then set the phone's screen timeout. */
export async function holdWakeLock() {
  if (!('wakeLock' in navigator) || !isSecureContext) return false;
  const get = async () => { try { await navigator.wakeLock.request('screen'); return true; } catch (e) { return false; } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) get(); });
  return get();
}

const REQUIRED = ['setTier', 'setMode', 'glideTo', 'home'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const timeout = (p, ms) => Promise.race([p, wait(ms).then(() => { throw new Error(`timed out after ${ms} ms`); })]);
const pageFolder = () => location.pathname.split('/').filter((s) => s && !s.endsWith('.html')).pop() || '';

/** Register the page's scene. Outside bench mode this mounts the meter under ?debug and runs the
 *  auto lighter tier; under ?bench it plays one run of the script. */
export function registerScene(scene) {
  const missing = REQUIRED.filter((k) => typeof scene[k] !== 'function');
  if (!scene.name) missing.push('name');
  if (!scene.renderer) missing.push('renderer');
  if (missing.length) console.error(`[bench] scene is missing: ${missing.join(', ')}`);
  const ready = Promise.resolve(scene.ready);
  window.__bench = { scene, state: 'registered' };

  if (!isBench) {
    let meter = null;
    if (bench.mode === 'debug') {
      const rec = createRecorder();
      rec.start();
      meter = mountMeter({ recorder: rec, label: `${scene.renderer} · tier ${bench.tier}` });
    }
    if (scene.autoTier !== false) {
      autoTier({ key: scene.name, ready }).then(({ tier, reason }) => {
        if (tier !== bench.tier) { bench.tier = tier; scene.setTier(tier); }
        window.__bench.autoTier = { tier, reason };
        meter?.setInfo(`${scene.renderer} · tier ${tier} (${reason})`);
      });
    }
    return;
  }
  runOnce(scene, ready).catch((e) => {
    console.error('[bench]', e);
    showError(String(e && e.message || e));
  });
}

async function runOnce(scene, ready) {
  const queue = params.get('q') ? getQueue() : null;
  const sid = params.get('sid') || (queue && queue.sid) || newSid();
  const key = `${sid}:${scene.name}`;
  if (!params.has('step')) saveResults(key, []); // a fresh ?bench starts a fresh set
  const device = ensureDevice();
  const [tier, run] = PLAN[step];

  const rec = createRecorder();
  rec.start();
  const meter = mountMeter({ recorder: rec, label: `${scene.renderer} · ${tier}` });
  const pill = document.createElement('div');
  pill.className = 'bx-pill';
  pill.setAttribute('aria-live', 'polite');
  document.body.appendChild(pill);
  const wake = await holdWakeLock();
  const say = (t) => { pill.textContent = `BENCH ${scene.name.replace(/^r2-bench-/, "")} · ${tier} · run ${run}/3 (${step + 1} of ${PLAN.length}) · ${t}${wake ? '' : ' · screen may sleep'}`; };

  say('loading');
  window.__bench.state = 'loading';
  await timeout(ready, 30000);
  await scene.setTier(tier);
  if (typeof scene.reset === 'function') await scene.reset();
  else { await scene.setMode('paper', { instant: true }); await scene.home(0); }

  say('settling');
  const idle = await sample(1200);
  const refreshHzPage = estimateRefresh(idle);
  const refreshHz = Math.max(refreshHzPage, storedRefresh()); // a slow page can only under-read it
  if (refreshHzPage > storedRefresh()) { try { localStorage.setItem(REFRESH_KEY, String(refreshHzPage)); } catch (e) { /* ignore */ } }

  let interrupted = false;
  const onVis = () => { if (document.hidden) interrupted = true; };
  document.addEventListener('visibilitychange', onVis);
  rec.reset();
  window.__bench.state = 'running';
  const t0 = performance.now();
  const { timedOut } = await runScript(scene, rec, (s) => say(s.phase));
  const wall = performance.now() - t0;
  rec.stop();
  document.removeEventListener('visibilitychange', onVis);

  // a run the screen went dark in (or the tab was switched) is retried once
  if (interrupted && !params.has('retry')) {
    const u = new URL(location.href); u.searchParams.set('retry', '1');
    say('interrupted, retrying');
    await wait(600);
    location.replace(u.href);
    return;
  }

  const sum = rec.summary();
  const result = {
    v: 1, script: SCRIPT_VERSION, sid,
    page: scene.name, renderer: scene.renderer, tier, run,
    device: getDevice() || device,
    ua: navigator.userAgent,
    screen: { w: screen.width, h: screen.height },
    viewport: { w: innerWidth, h: innerHeight },
    dpr: devicePixelRatio, refreshHz, refreshHzPage,
    reducedMotion: prefersReducedMotion(),
    ts: new Date().toISOString(),
    wallMs: Math.round(wall),
    ...sum,
    interrupted, timedOut,
  };
  say('sending');
  const sent = await send(result);
  const list = loadResults(key);
  list.push({ ...result, _sent: sent });
  saveResults(key, list);
  window.__bench.last = result;

  if (step < PLAN.length - 1) {
    say(`saved${sent ? ', sent' : ''}`);
    await wait(500);
    const u = new URL(location.href);
    u.searchParams.set('step', String(step + 1));
    u.searchParams.set('sid', sid);
    u.searchParams.delete('retry');
    location.replace(u.href);
    return;
  }

  // all six runs done
  window.__bench.state = 'done';
  window.__bench.results = list;
  pill.remove();
  meter.destroy();
  if (queue) addAll(list);
  showResults(list, { scene, queue });
}

function overlay() {
  const el = document.createElement('section');
  el.className = 'bx-overlay';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Bench results');
  document.body.appendChild(el);
  return el;
}

function showError(msg) {
  const el = overlay();
  el.innerHTML = `<h2>Bench stopped</h2><p class="bx-err"></p><p><button class="bx-btn" data-a="again">Run again</button></p>`;
  el.querySelector('.bx-err').textContent = msg;
  el.querySelector('[data-a=again]').onclick = () => restart();
}

function restart() {
  const u = new URL(location.href);
  for (const k of ['step', 'sid', 'retry', 'q']) u.searchParams.delete(k);
  location.replace(u.href);
}

/** The results table, used at the end of a page's runs. */
export function showResults(list, { scene, queue } = {}) {
  const el = overlay();
  const sentN = list.filter((r) => r._sent).length;
  el.innerHTML = `
    <h2>${scene ? scene.name : 'Bench'} <span>${scene ? scene.renderer : ''}</span></h2>
    <p class="bx-meta"></p>
    <div class="bx-scroll"></div>
    <div class="bx-scroll bx-phases"></div>
    <p class="bx-row">
      <button class="bx-btn" data-a="copy">Copy results</button>
      <button class="bx-btn ghost" data-a="again">Run again</button>
      <button class="bx-btn ghost" data-a="device">Rename device</button>
      <button class="bx-btn ghost" data-a="close">Close</button>
    </p>
    <p class="bx-note" aria-live="polite"></p>`;
  const r0 = list[0] || {};
  el.querySelector('.bx-meta').textContent = `Device "${r0.device}" · ${r0.viewport?.w}x${r0.viewport?.h} @${r0.dpr}x · ~${r0.refreshHz || '?'} Hz · ${sentN}/${list.length} runs sent to the bench server${sentN ? '' : ' (not served by it)'} · rows marked ✓ meet p95 ≤ 16.7 ms`;
  el.querySelector('.bx-scroll').appendChild(htmlTable(list));
  const pt = phaseTable(list);
  el.querySelector('.bx-phases').innerHTML = `<table class="bx-table"><thead><tr><th>p95 by phase</th><th>tier</th>${pt.phases.map((p) => `<th>${p}</th>`).join('')}</tr></thead><tbody>${pt.rows.map((r) => `<tr class="${r.tier}"><td>${r.page.replace(/^r2-bench-/, '')}</td><td>${r.tier}</td>${pt.phases.map((p) => `<td>${r.phase[p]}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const note = el.querySelector('.bx-note');
  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'copy') note.textContent = (await copyText(clipboardText(list))) ? 'Copied.' : 'Copy failed: select the table and copy by hand.';
    if (a === 'again') restart();
    if (a === 'close') el.remove();
    if (a === 'device') {
      const d = (prompt('Device name for future runs:', r0.device || '') || '').trim();
      if (d) { setDevice(d); note.textContent = `Future runs will be labelled "${d}".`; }
    }
    if (a === 'next') { clearTimeout(nextT); advanceQueue(pageFolder()); }
    if (a === 'stay') { clearTimeout(nextT); note.textContent = 'Queue paused here.'; }
  });
  let nextT = 0;
  if (queue) {
    note.innerHTML = 'Next page in 3 s. <button class="bx-btn ghost" data-a="stay">Stay here</button> <button class="bx-btn ghost" data-a="next">Go now</button>';
    nextT = setTimeout(() => advanceQueue(pageFolder()), 3000);
  }
  return el;
}

export { hasServer, SCRIPT };
