// The study's live touches, from the world's own ambience (window.__world.amb(): the hour, the season,
// the day's weather; site/world/ambience.js): the fire keeps time, the window shows the world's sky,
// the mantel changes with the season, and the room darkens at night.
import { solarHour, SEASONS, seasonOf } from '../../../../site/world/ambience.js';
import { clamp } from './ui.js';

// r1-13's skies (ambience.js SKY, moss-family, never blue), [solar hour, top, bottom]
const SKY = [
  [0, '#121912', '#243027'], [4.6, '#141b15', '#2a3428'], [5.6, '#3b453d', '#8a7466'],
  [6.4, '#b3baa8', '#eed6c0'], [8.0, '#c5cfbb', '#efe0c8'], [12, '#cad6c3', '#efe6d2'],
  [16, '#ccd4bd', '#f0e2c4'], [17.6, '#d4cfae', '#efdab2'], [18.6, '#bba98a', '#e2c39c'],
  [19.5, '#525646', '#a5785c'], [20.6, '#19221a', '#323f2f'], [24, '#121912', '#243027'],
];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mixHex = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
function sky(sh) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const a = SKY[i], b = SKY[i + 1];
    if (sh >= a[0] && sh <= b[0]) { const t = (sh - a[0]) / (b[0] - a[0]); return [mixHex(a[1], b[1], t), mixHex(a[2], b[2], t)]; }
  }
  return [SKY[0][1], SKY[0][2]];
}

/** What the fire does at this hour, season and weather: 'lit' | 'low' | 'embers' | 'cold'. */
export function fireOf({ hour, season, rain = 0, snow = 0, fog = 0 }) {
  const sh = solarHour(hour, season);
  const night = sh >= 20.6 || sh < 4.8;
  const lateNight = hour >= 0 && hour < 6;
  const grey = rain > 0.4 || snow > 0.4 || fog > 0.5;
  if (lateNight) return 'embers';
  if (season === 'winter') return 'lit';
  if (night) return season === 'summer' ? 'low' : 'lit';
  if (sh >= 15.5) return season === 'summer' ? (sh >= 16.8 && grey ? 'low' : 'cold') : 'lit'; // late afternoon onward
  if (grey) return season === 'summer' ? 'cold' : 'low';
  if (sh < 8.5 && season !== 'summer') return 'low'; // a morning fire
  return 'cold';
}

/** What stands on the mantel this season (and this month). */
export function seasonalOf(season, d = new Date()) {
  const m = d.getMonth();
  if (season === 'winter') return m === 11 ? 'greenery' : 'candles';
  if (season === 'autumn') return m === 9 ? 'pumpkin' : 'gourds';
  if (season === 'spring') return 'flowers';
  return 'shell';
}

/**
 * The look of the room now: { hour, season, kind, fire, sky: [top, bottom], dark (0 day … 1 night),
 * rain, snow, fog, seasonal, night (bool), beam (the lighthouse sweeps past the window at night) }.
 */
export function liveOf(W) {
  const st = W?.amb?.()?.state || { hour: new Date().getHours() + new Date().getMinutes() / 60, season: seasonOf(), rain: 0, snow: 0, fog: 0, kind: 'clear' };
  const season = SEASONS.includes(st.season) ? st.season : seasonOf();
  const sh = solarHour(st.hour, season);
  // indoors, dark comes on faster than outside: dusk is already lamp time
  const dark = sh >= 18.2 ? clamp((sh - 18.2) / 1.8) : sh < 6.6 ? clamp((6.6 - sh) / 1.4) : 0;
  const overcast = Math.max(st.overcast || 0, st.rain || 0, (st.fog || 0) * 0.6);
  const [top, bottom] = sky(sh);
  return {
    hour: st.hour, season, kind: st.kind || 'clear', sh,
    fire: fireOf({ ...st, season }),
    sky: [top, bottom],
    dark: clamp(dark + overcast * 0.18 * (1 - dark)),
    night: dark > 0.6,
    rain: st.rain || 0, snow: st.snow || 0, fog: st.fog || 0,
    snowCover: st.snowCover || 0,
    seasonal: seasonalOf(season),
  };
}

/** The clock's hands for an hour (0–24): [hour hand, minute hand] in radians, clockwise from 12. */
export function hands(hour) {
  const h = ((hour % 12) + 12) % 12, m = (hour * 60) % 60;
  return [(h / 12) * Math.PI * 2, (m / 60) * Math.PI * 2];
}
