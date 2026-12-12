#!/usr/bin/env node
// Renders tools/admin/icon.svg to the admin app's PNG icons (site/public/admin/icon-192.png and
// icon-512.png) with headless Chromium. On masamune: `. ~/.local/share/ms-playwright/env.sh` first.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const root = join(import.meta.dirname, '..', '..');
const { chromium } = require(join(root, 'node_modules', '@playwright', 'test'));
const svg = readFileSync(join(import.meta.dirname, 'icon.svg'), 'utf8');
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: join(root, 'site', 'public', 'admin', `icon-${size}.png`) });
  await page.close();
}
await browser.close();
console.log('wrote site/public/admin/icon-192.png and icon-512.png');
