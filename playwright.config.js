import { defineConfig, devices } from '@playwright/test';

// Smoke test of the built site (dist/), served the way nginx serves it.
// Run `npm run build` first. On masamune, run tools/smoke-masamune.sh, which
// points PW_CHROMIUM_PATH at the persistent headless shell.
const port = 4317;
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: 'test/smoke',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    launchOptions: { executablePath },
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `node tools/serve-dist.mjs ${port}`,
    url: `http://localhost:${port}/build.json`,
    reuseExistingServer: false,
  },
});
