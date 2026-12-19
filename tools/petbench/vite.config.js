// The About pets bench's build: a static page under sketches/sections/about/bench/, served with the
// gallery (http://masamune:8472/sections/about/bench/). `npm run petbench` (tools/pets.mjs) checks
// the models, then runs this.
import { defineConfig } from 'vite';
import { join } from 'node:path';

const here = import.meta.dirname;
export default defineConfig({
  root: here,
  base: './',
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir: join(here, '..', '..', 'sketches', 'sections', 'about', 'bench'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    rollupOptions: { input: { index: join(here, 'index.html') } },
  },
});
