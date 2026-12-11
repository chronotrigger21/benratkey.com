// The pop-up workbench's build: a static page under sketches/popups/workbench/, served with the
// gallery (http://masamune:8472/popups/workbench/). `npm run workbench` (tools/popups.mjs) runs it.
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
    outDir: join(here, '..', '..', 'sketches', 'popups', 'workbench'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1000,
    rollupOptions: { input: { index: join(here, 'index.html'), frame: join(here, 'frame.html') } },
  },
  plugins: [worldData()],
});
