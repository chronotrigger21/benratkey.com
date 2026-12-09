// The fixed bench script. Every bench page plays exactly this, through the scene API, so the
// numbers compare. Bump SCRIPT_VERSION whenever a step or a duration changes.
export const SCRIPT_VERSION = 1;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Each step: a phase name (results are also broken down per phase) and what it does.
 *  About 14 s in total with r1-03's ~2.4 s mode transition. */
export const SCRIPT = [
  { phase: 'idle', note: 'overview, ambient motion only', run: () => wait(1500) },
  { phase: 'glide', note: 'glide to Writing', run: (s) => s.glideTo('writing', 1400).then(() => wait(300)) },
  { phase: 'land', note: 'glide to Projects and land (panel opens), hold', run: (s) => s.glideTo('projects', 1450, { land: true }).then(() => wait(1200)) },
  { phase: 'toDev', note: 'flip to dev mode, wait for the transition', run: (s) => s.setMode('dev').then(() => wait(500)) },
  { phase: 'devGlide', note: 'glide back to the overview in dev mode', run: (s) => s.home(1300).then(() => wait(300)) },
  { phase: 'toPaper', note: 'flip back to paper, wait for the transition', run: (s) => s.setMode('paper').then(() => wait(500)) },
];

/** Plays the script. Steps that don't settle within 10 s are abandoned and reported. */
export async function runScript(scene, recorder, onStep = () => {}) {
  const timedOut = [];
  for (const [i, step] of SCRIPT.entries()) {
    onStep(step, i);
    recorder.mark(step.phase);
    const done = await Promise.race([
      Promise.resolve().then(() => step.run(scene)).then(() => true),
      wait(10000).then(() => false),
    ]);
    if (!done) timedOut.push(step.phase);
  }
  return { timedOut };
}
