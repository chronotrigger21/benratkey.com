// r2-07: the ambience controller. Decides the state (the real clock and the day's weather, or the
// debug scrubber's choice), turns it into a look (ambience.js), eases the look's numbers, and
// writes them to the shared uniforms (gl.js U), the clear colours, the weather draws and a few CSS
// variables for the chrome and the pages.
//
// Cost: in live mode the target is recomputed every 5 s and the look settles in about a second, so
// most frames do nothing here at all. While a change eases in (a scrub, a preset), each frame
// writes ~40 floats of uniforms. The shadow *direction* is the only thing that needs a rebake (a
// few dozen canvas draws, no geometry): it moves in hourly buckets and, in live mode, the rebake
// waits until nobody is looking (the tab hidden, a full-screen page open) or 20 minutes have passed.
import {
  computeLook, weatherOfDay, weatherAt, snowCoverAt, seasonOf, WEATHER, PRESETS, clockHour, hh,
  solarHour, weatherName, timeName, SEASONS,
} from './ambience.js';
import { U } from './gl.js';

const SEA = [0.612, 0.694, 0.678]; // #9cb1ad, the paper clear colour (under the sea quad)
const liveHour = (d = new Date()) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;

/** The look as one flat list of numbers, so the whole thing eases with one loop. */
function flatten(L) {
  const gl = 0.3 * L.grade[0] + 0.59 * L.grade[1] + 0.11 * L.grade[2];
  const sea = SEA.map((v, i) => v * L.skyT[i] * (gl + (L.grade[i] - gl) * 0.5));
  return [
    ...L.grade, ...L.skyT, ...L.L, L.relight, L.shadow.op, L.shadow.soft, L.lights, // 0..12
    ...L.fogCol, L.fogHaze, ...L.seasonW, L.snowCover,                                // 13..21
    ...L.dev.base, ...L.dev.grid, L.dev.gridK, ...L.dev.wireTint, ...L.dev.glowCol, L.dev.glowMix, L.dev.glowK, L.dev.fog, // 22..37
    L.rain, L.snow, L.fog,                                                              // 38..40
    ...sea,                                                                             // 41..43
    ...L.ui.paper, ...L.ui.wash, L.ui.shx, L.ui.shy, L.ui.alpha,                        // 44..52
  ];
}

export function createAmbience({ bench = false, reduced = () => false, onDirty, rebake, canRebakeNow }) {
  const qs = new URLSearchParams(location.search);
  // manual parts: null = follow the real clock / the day's weather / the date's season
  const manual = { hour: null, weather: null, season: null };
  let cycle = null; // { t0, dur } a debug sweep through 24 hours
  const pre = PRESETS.find((p) => p.id === qs.get('amb'));
  if (pre) applyPreset(pre, false);
  if (qs.has('season') && SEASONS.includes(qs.get('season'))) manual.season = qs.get('season');
  if (qs.has('weather') && WEATHER[qs.get('weather')]) manual.weather = qs.get('weather');
  if (qs.has('hour') && isFinite(+qs.get('hour'))) manual.hour = ((+qs.get('hour') % 24) + 24) % 24;
  // the bench measures a fixed, busy look (rain), so runs compare
  if (bench && !pre && !qs.has('weather')) applyPreset(PRESETS.find((p) => p.id === 'rain'), false);

  let target = null, look = null, cur = null, tgt = null, easing = false, last = 0;
  let applied = null; // the shadow bucket the textures were baked for
  let pending = null, pendingSince = 0, lastRebake = 0, rebakeTimer = 0;
  let cssAt = 0, cssKey = '';
  const listeners = new Set();

  function season() { return manual.season || seasonOf(new Date()); }
  function dayWeather() { const s = season(); return weatherOfDay(new Date(), s); }
  function state(now = performance.now()) {
    const d = new Date(), s = season();
    let hour = manual.hour ?? liveHour(d);
    if (cycle) hour = (cycle.from + ((now - cycle.t0) / cycle.dur) * 24) % 24;
    const kind = manual.weather || weatherOfDay(d, s);
    const w = manual.weather ? WEATHER[kind] : weatherAt(kind, hour, d);
    const snowCover = manual.weather ? (kind === 'snow' ? 1 : 0) : snowCoverAt(kind, hour, d);
    return { hour, ...w, snowCover, season: s, kind };
  }
  function retarget(now) {
    target = state(now);
    look = computeLook(target);
    tgt = flatten(look);
    if (!cur) cur = tgt.slice();
    let d = 0;
    for (let i = 0; i < tgt.length; i++) d = Math.max(d, Math.abs(tgt[i] - cur[i]));
    if (d >= 0.0015) easing = true;
    // shadows: a new sun bucket?
    if (look.shadow.bucket !== applied) {
      if (!pending || pending.bucket !== look.shadow.bucket) { pending = look.shadow; pendingSince = now; }
      maybeRebake(now);
    } else pending = null;
    listeners.forEach((f) => f());
    return easing;
  }
  function interactive() { return manual.hour !== null || manual.weather !== null || manual.season !== null || !!cycle; }
  /** Live: wait for a quiet moment. Scrubbing: now, at most ~3 times a second. */
  function maybeRebake(now, force = false) {
    if (!pending) return;
    const quiet = document.hidden || canRebakeNow();
    const stale = now - pendingSince > 20 * 60e3;
    if (!(force || interactive() || quiet || stale || applied === null)) return;
    const wait = 320 - (now - lastRebake);
    if (wait > 0 && !force) { clearTimeout(rebakeTimer); rebakeTimer = setTimeout(() => maybeRebake(performance.now()), wait); return; }
    const p = pending; pending = null; applied = p.bucket; lastRebake = now;
    rebake(p.vec);
  }

  /** Called once before the first world build: bake the first shadows for the right sun. */
  function init() {
    target = state();
    look = computeLook(target);
    tgt = flatten(look);
    cur = tgt.slice();
    applied = look.shadow.bucket;
    write(true);
    return look.shadow.vec;
  }

  function write(forceCss = false) {
    const c = cur;
    U.uGrade.value.set(c[0], c[1], c[2]);
    U.uSkyT.value.set(c[3], c[4], c[5]);
    U.uL.value.set(c[6], c[7], c[8]).normalize();
    U.uRelight.value = c[9];
    U.uShK.value.set(c[10], c[11]);
    U.uLights.value = c[12];
    U.uFogC.value.set(c[13], c[14], c[15], c[16]);
    U.uSeason.value.set(c[17], c[18], c[19], c[20]);
    U.uSnowCover.value = c[21];
    U.uDevBase.value.set(c[22], c[23], c[24]);
    U.uDevGrid.value.set(c[25], c[26], c[27], c[28]);
    U.uWireTint.value.set(c[29], c[30], c[31]);
    U.uGlowCol.value.set(c[32], c[33], c[34], c[35]);
    U.uGlowK.value = c[36];
    U.uFogDev.value = c[37];
    gl?.clearPaper.setRGB(c[41], c[42], c[43]);
    gl?.clearDev.setRGB(c[22], c[23], c[24]);
    const snowy = c[39] > c[38];
    gl?.setWeather({
      paperKind: snowy ? 1 : 0, paperAmt: Math.max(c[38], c[39]),
      devKind: snowy ? 3 : 2, devAmt: Math.max(c[38], c[39]) * 0.85,
      bands: Math.max(0, Math.min(1, (c[40] - 0.2) / 0.6)),
    });
    // CSS: the chrome's paper and shadow, the pages' wash. Only when they visibly change.
    const now = performance.now();
    if (forceCss || now - cssAt > 250) {
      const rgb = (a, i) => `rgb(${Math.round(a[i] * 255)},${Math.round(a[i + 1] * 255)},${Math.round(a[i + 2] * 255)})`;
      const vars = {
        '--parchment': rgb(c, 44), '--amb-wash': rgb(c, 47),
        '--amb-shx': `${c[50].toFixed(1)}px`, '--amb-shy': `${c[51].toFixed(1)}px`, '--amb-sha': c[52].toFixed(3),
      };
      const key = Object.values(vars).join('|');
      if (key !== cssKey) {
        cssKey = key;
        const st = document.documentElement.style;
        for (const [k, v] of Object.entries(vars)) st.setProperty(k, v);
      }
      cssAt = now;
    }
  }

  let gl = null;
  const api = {
    init,
    setGL(g) { gl = g; if (cur) write(true); },
    /** Per frame from main.js. Returns true while the look is still easing (keep frames coming). */
    step(now) {
      const dt = Math.min(0.1, (now - (last || now)) / 1000);
      last = now;
      if (cycle) { if (now - cycle.t0 >= cycle.dur) { manual.hour = cycle.from; cycle = null; } retarget(now); }
      if (!easing) return false;
      const k = reduced() || cycle ? 1 : 1 - Math.exp(-dt / 0.8);
      let d = 0;
      for (let i = 0; i < cur.length; i++) { const e = tgt[i] - cur[i]; cur[i] += e * k; d = Math.max(d, Math.abs(e)); }
      if (d < 0.0015) { for (let i = 0; i < cur.length; i++) cur[i] = tgt[i]; easing = false; write(true); }
      else write();
      onDirty();
      return easing;
    },
    /** A page covered the world, or the tab came back: a moment to rebake unseen. */
    quietMoment() { maybeRebake(performance.now()); },
    look: () => look,
    state: () => target,
    manual: () => ({ ...manual, cycling: !!cycle }),
    dayWeather,
    /** Debug: set any of hour / weather / season (null = live for that part). */
    set(part, v) { cycle = null; manual[part] = v; retarget(performance.now()); onDirty(); },
    preset(id) { cycle = null; applyPreset(PRESETS.find((p) => p.id === id)); },
    live() { cycle = null; manual.hour = manual.weather = manual.season = null; retarget(performance.now()); onDirty(); },
    cycle(dur = 40000) { cycle = { t0: performance.now(), dur, from: manual.hour ?? liveHour() }; retarget(performance.now()); onDirty(); },
    onChange(f) { listeners.add(f); },
    /** A short readout: paper words, or dev numbers. */
    readout(dev) {
      const st = target, L = look;
      if (!st) return '';
      const w = weatherName(st);
      if (dev) return `amb ${hh(st.hour)} · sun ${L.elev.toFixed(0)}° · ${w}${st.rain > 0.05 ? ' ' + st.rain.toFixed(2) : st.snow > 0.05 ? ' ' + st.snow.toFixed(2) : st.fog > 0.05 ? ' ' + st.fog.toFixed(2) : ''} · ${st.season}`;
      const t = timeName(solarHour(st.hour, st.season));
      return [L.name === t ? t : L.name, w === 'clear' || L.name.toLowerCase().includes(w) ? null : w, st.season].filter(Boolean).join(' · ');
    },
  };
  function applyPreset(p, go = true) {
    if (!p) return;
    if (p.season) manual.season = p.season;
    manual.weather = p.weather;
    manual.hour = clockHour(p.solar, season());
    if (go) { retarget(performance.now()); onDirty(); }
  }
  // live: re-read the clock every 5 s (the look settles in about a second, then frames cost nothing)
  setInterval(() => { if (!cycle && retarget(performance.now())) onDirty(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { retarget(performance.now()); maybeRebake(performance.now()); onDirty(); } });
  return api;
}
