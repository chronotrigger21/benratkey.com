// The Guestbook concepts' build (tools/guestbook.mjs writes the pages, then runs this).
import { defineConfig } from 'vite';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { worldData } from '../prerender/vite-plugin.mjs';

const here = import.meta.dirname;
const inputs = JSON.parse(readFileSync(join(here, 'pages', 'inputs.json'), 'utf8'));
export default defineConfig({
  root: join(here, 'pages'),
  base: './',
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir: join(here, '..', '..', 'sketches', 'sections', 'guestbook', 'concepts'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1600,
    rollupOptions: { input: inputs },
  },
  plugins: [worldData()],
});
