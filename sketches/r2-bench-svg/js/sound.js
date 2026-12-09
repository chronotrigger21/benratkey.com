// Synthesized switch sounds (WebAudio, no files). The AudioContext is only created inside a
// user gesture (the first flip), so nothing can play before someone touches the page.
let ac = null;
let muted = localStorage.getItem('r2-bench-svg-muted') === '1';

export const isMuted = () => muted;
export function setMuted(m) { muted = m; localStorage.setItem('r2-bench-svg-muted', m ? '1' : '0'); }

function ctx() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function noiseBurst(a, t, dur, freq, q, gain) {
  const n = Math.ceil(a.sampleRate * dur);
  const buf = a.createBuffer(1, n, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}
function thump(a, t, f0, f1, dur, gain) {
  const o = a.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}

/** A tiny pre-click when the lever is pressed (the detent catching). */
export function press() {
  if (muted) return; const a = ctx(); if (!a) return;
  noiseBurst(a, a.currentTime, 0.012, 5200, 2, 0.12);
}

/** The throw: snap + body thunk + a quieter settle tick. Dev-on also gets a low rising whir. */
export function flip(on) {
  if (muted) return; const a = ctx(); if (!a) return;
  const t = a.currentTime + 0.005;
  noiseBurst(a, t, 0.025, on ? 3400 : 2700, 1.4, 0.55);
  thump(a, t, on ? 170 : 150, 55, 0.09, 0.5);
  noiseBurst(a, t + 0.045, 0.012, 4200, 2, 0.12);
  // power whir: rises when going under, falls when surfacing
  const o = a.createOscillator(); o.type = 'triangle';
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
  const g = a.createGain();
  o.frequency.setValueAtTime(on ? 62 : 150, t + 0.05);
  o.frequency.exponentialRampToValueAtTime(on ? 150 : 55, t + 1.3);
  g.gain.setValueAtTime(0.0001, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.035, t + 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
  o.connect(lp).connect(g).connect(a.destination); o.start(t + 0.05); o.stop(t + 1.6);
}
