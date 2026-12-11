// Where pop-up models come from. A project's file names its model (`popup: memex` in
// content/projects/memex.yaml -> ./models/memex.js); each model is its own chunk, fetched the
// first time its folder opens. The format is in parts.js.
import { KIT } from './parts.js';

const FILES = import.meta.glob('./models/**/*.js');

export const hasModel = (id) => !!FILES[`./models/${id}.js`];
export const modelIds = () => Object.keys(FILES).map((f) => f.slice('./models/'.length, -3));

/** The model `id` (a path under ./models/, without .js), built: { ground, groundZ, groundTop, pieces }. */
export async function loadModel(id) {
  const load = FILES[`./models/${id}.js`];
  if (!load) throw new Error(`no pop-up model "${id}" in site/world/popup/models/`);
  return build(await load(), id);
}
/** A model from a URL (the workbench: concept folders are plain files under sketches/popups/). */
export async function loadModelFrom(url) {
  return build(await import(/* @vite-ignore */ url), url);
}
function build(mod, id) {
  if (typeof mod.default !== 'function') throw new Error(`pop-up model ${id}: no default export (export default function model(k) { ... })`);
  const m = mod.default(KIT);
  if (!m || !Array.isArray(m.pieces)) throw new Error(`pop-up model ${id}: it must return { ground, pieces }`);
  return m;
}
