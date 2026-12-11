// What main.js needs to know about the bench harness before it builds anything, without loading
// the harness itself (bench/, from sketches/_shared/bench/) unless it's asked for:
//
//   ?bench   plays the fixed bench script 6 times (full, lite, ...), reloading between runs, then
//            shows a results table with a Copy button (docs/perf-spike.md; the Pixel bench check
//            of build step 2 runs this against staging)
//   ?debug   the ?debug panel (debug.js) and the harness's frame meter
//
// Both are dev hooks: production ignores them.
import { HOOKS } from './projects.js';

// bench/bench.js PLAN: interleaved so heat hits both tiers alike
const PLAN = [['full', 1], ['lite', 1], ['full', 2], ['lite', 2], ['full', 3], ['lite', 3]];
const params = new URLSearchParams(location.search);
const isBench = HOOKS && params.has('bench');
const step = isBench ? Math.max(0, Math.min(PLAN.length - 1, parseInt(params.get('step') || '0', 10) || 0)) : -1;

export const bench = {
  mode: isBench ? 'bench' : HOOKS && params.has('debug') ? 'debug' : null,
  tier: isBench ? PLAN[step][0] : null,
};

/** Hand the scene to the harness, only under ?bench or ?debug. */
export function registerScene(scene) {
  if (!bench.mode) return;
  import('./bench/bench.js').then((m) => m.registerScene(scene));
}
