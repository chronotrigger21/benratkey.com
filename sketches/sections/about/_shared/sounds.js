// The study's few small sounds (WebAudio, synthesized, no files), silent whenever the site's sound
// switch is muted (site/world/sound.js). Nothing plays before someone touches the page: each sound
// is only ever started from a tap.
import { isMuted } from '../../../../site/world/sound.js';

let ac = null;
function ctx() {
  if (isMuted()) return null;
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function noise(a, t, dur, freq, q, gain, type = 'bandpass') {
  const n = Math.ceil(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}
function tone(a, t, f0, f1, dur, gain, type = 'sine') {
  const o = a.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.03);
}

export const sfx = {
  /** The desk lamp's pull switch. */
  click() { const a = ctx(); if (!a) return; const t = a.currentTime; noise(a, t, 0.014, 4200, 3, 0.25); noise(a, t + 0.05, 0.01, 2600, 3, 0.12); },
  /** Pepper's tail on the rug: two soft thumps. */
  thump() { const a = ctx(); if (!a) return; const t = a.currentTime; tone(a, t, 120, 60, 0.12, 0.35); tone(a, t + 0.22, 110, 55, 0.12, 0.3); },
  /** The mantel clock's hands spinning back: a ratchet of ticks. */
  ratchet(n = 14) { const a = ctx(); if (!a) return; const t = a.currentTime; for (let i = 0; i < n; i++) noise(a, t + i * 0.045 * (1 + i / n), 0.008, 5200 - i * 90, 6, 0.16); },
  /** A purr: low noise, pulsing. */
  purr(dur = 1.4) {
    const a = ctx(); if (!a) return; const t = a.currentTime;
    const n = Math.ceil(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const s = i / a.sampleRate; d[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * Math.sin(s * Math.PI * 2 * 24)) * Math.min(1, s * 6, (dur - s) * 4); }
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
    const g = a.createGain(); g.gain.value = 0.5;
    src.connect(f).connect(g).connect(a.destination); src.start(t);
  },
  /** The server's fan spinning up. */
  whir() { const a = ctx(); if (!a) return; const t = a.currentTime; tone(a, t, 180, 420, 0.9, 0.05, 'sawtooth'); noise(a, t, 0.9, 900, 0.7, 0.06); },
  /** A drawer: a wooden slide, a stop. */
  drawer() { const a = ctx(); if (!a) return; const t = a.currentTime; noise(a, t, 0.32, 700, 0.8, 0.22); tone(a, t + 0.3, 140, 80, 0.08, 0.3); },
  /** The paper sound of a pop-up or a page. */
  paper() { const a = ctx(); if (!a) return; const t = a.currentTime; noise(a, t, 0.18, 3000, 0.6, 0.12, 'highpass'); },
  /** A small blip (the handheld waking, a key). */
  blip() { const a = ctx(); if (!a) return; const t = a.currentTime; tone(a, t, 880, 1320, 0.09, 0.08, 'square'); },
  /** A soft hiss (the snake). */
  hiss() { const a = ctx(); if (!a) return; noise(a, a.currentTime, 0.4, 6000, 1.2, 0.08, 'highpass'); },
  /** The fire settling (a few crackles). */
  crackle() { const a = ctx(); if (!a) return; const t = a.currentTime; for (let i = 0; i < 6; i++) noise(a, t + Math.random() * 0.6, 0.012, 1800 + Math.random() * 2500, 4, 0.12 + Math.random() * 0.1); },
};
