import { defineConfig } from 'vite';
import { prerenderDev, worldData } from './tools/prerender/vite-plugin.mjs';

// Vite only bundles the JS and CSS; tools/prerender.mjs writes the HTML
// (one file per route) from Vite's manifest. In dev, the plugin renders the
// same pages on request.
export default defineConfig(({ command }) => ({
  root: 'site',
  publicDir: 'public',
  appType: 'custom',
  build: {
    rollupOptions: {
      input: {
        world: 'entries/world.js',
        plain: 'entries/plain.js',
        admin: 'entries/admin.js',
        gazette: 'entries/gazette.js',
      },
    },
    outDir: '../dist',
    emptyOutDir: true,
    manifest: true,
    // Emit every asset as a file: the CSP doesn't allow data: fonts.
    assetsInlineLimit: 0,
    // The world's main chunk is mostly three.js (about 190 kB gzipped).
    chunkSizeWarningLimit: 800,
  },
  plugins: [worldData(), prerenderDev()],
  // Reachable as http://masamune:5173 over the tailnet.
  // /api/ goes to the API in dev (`npm run api`), as nginx passes it through on the VPS.
  server: { allowedHosts: ['masamune'], proxy: { '/api/': 'http://127.0.0.1:8787' } },
  // The build's environment, known when bundling: code behind __SITE_ENV__ !== 'production' (the
  // Guestbook's demo visitors) is dropped from the production bundle.
  define: { __SITE_ENV__: JSON.stringify(command === 'serve' ? 'development' : (process.env.SITE_ENV ?? 'staging')) },
}));
