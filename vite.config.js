import { defineConfig } from 'vite';
import { prerenderDev } from './tools/prerender/vite-plugin.mjs';

// Vite only bundles the JS and CSS; tools/prerender.mjs writes the HTML
// (one file per route) from Vite's manifest. In dev, the plugin renders the
// same pages on request.
export default defineConfig({
  root: 'site',
  publicDir: 'public',
  appType: 'custom',
  input: {
    world: 'entries/world.js',
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    manifest: true,
    // Emit every asset as a file: the CSP doesn't allow data: fonts.
    assetsInlineLimit: 0,
  },
  plugins: [prerenderDev()],
  // Reachable as http://masamune:5173 over the tailnet.
  server: { allowedHosts: ['masamune'] },
});
