// The knick-knack bench's build: a static page under sketches/sections/guestbook/bench/, served with
// the gallery (http://masamune:8472/sections/guestbook/bench/). `npm run knickbench` (tools/knicks.mjs)
// checks the models, writes the island view's pages (island/), then runs this.
import { defineConfig } from 'vite';
import { join } from 'node:path';
import { worldData } from '../prerender/vite-plugin.mjs';

const here = import.meta.dirname;
export default defineConfig({
  root: here,
  base: './',
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir: join(here, '..', '..', 'sketches', 'sections', 'guestbook', 'bench'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { index: join(here, 'index.html'), island: join(here, 'island', 'index.html'), 'island-guestbook': join(here, 'island', 'guestbook', 'index.html'), sheet: join(here, 'sheet.html') } },
  },
  plugins: [worldData()],
});
