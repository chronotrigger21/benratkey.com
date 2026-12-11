// The <script> and <link> tags each page needs for its Vite entry.

import { html } from './html.mjs';

// Production: read the hashed file names from Vite's manifest. `entry` is the
// entry's path relative to site/ (e.g. "entries/world.js").
export function prodAssets(manifest, entry) {
  const chunk = manifest[entry];
  if (!chunk?.isEntry) throw new Error(`No entry "${entry}" in the Vite manifest`);
  const css = new Set();
  const preload = new Set();
  const seen = new Set();
  const visit = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    const c = manifest[key];
    for (const f of c.css ?? []) css.add(f);
    for (const i of c.imports ?? []) {
      preload.add(manifest[i].file);
      visit(i);
    }
  };
  visit(entry);
  return html`${[...css].map((f) => html`<link rel="stylesheet" href="/${f}">\n`)}${[...preload].map(
    (f) => html`<link rel="modulepreload" href="/${f}">\n`,
  )}<script type="module" src="/${chunk.file}"></script>`;
}

// Dev: point straight at the source; Vite serves it and injects its client.
export function devAssets(entry) {
  return html`<script type="module" src="/${entry}"></script>`;
}
