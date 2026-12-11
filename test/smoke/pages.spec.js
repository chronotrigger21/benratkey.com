// Every prerendered path loads on phone and desktop with no console errors,
// no failed requests and no sideways scrolling, as its plain page (?nogl: what
// visitors without WebGL 2 or JavaScript get). The path list comes from the
// build itself (dist/build.json), so new routes are covered automatically.
// Then the world itself starts on a few of them (WebGL through SwiftShader).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const build = JSON.parse(readFileSync(join(import.meta.dirname, '../../dist/build.json'), 'utf8'));

// `documentStatus404`: Chrome logs the 404 page's own status as a console
// error; ignore that one line (and only it) when a 404 is the point.
function watch(page, { documentStatus404 = false } = {}) {
  const problems = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (documentStatus404 && m.location().url === page.url() && /status of 404/.test(m.text())) return;
    problems.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => {
    // The 404 page's own document is meant to be a 404; nothing else is.
    if (r.status() >= 400 && r.request().resourceType() !== 'document') problems.push(`${r.status()}: ${r.url()}`);
  });
  return problems;
}

for (const path of build.paths) {
  test(`${path} loads cleanly`, async ({ page }) => {
    const problems = watch(page);
    const res = await page.goto(`${path}?nogl`, { waitUntil: 'networkidle' });
    expect(res.status()).toBe(200);
    await expect(page).toHaveTitle(/\S/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    const robots = page.locator('meta[name="robots"]');
    if (build.env === 'production') await expect(robots).toHaveCount(0);
    else await expect(robots).toHaveAttribute('content', /noindex/);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, 'page scrolls sideways').toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}

// The world: it starts, lands where the path says, and titles the tab to match.
const WORLD = [
  ['/', null],
  ['/projects/', 'Projects'],
  ['/projects/memex/', 'Memex'],
  ['/projects/memex/notes/', 'Memex: Notes'],
  ['/about/', 'About'],
];
for (const [path, title] of WORLD) {
  test(`${path}: the world starts`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(path);
    await page.waitForFunction(() => window.__ml?.()?.count > 0, null, { timeout: 30000 });
    await expect(page.locator('html')).toHaveClass(/\bworld\b/);
    await expect(page.locator('#plain')).toBeHidden();
    await expect(page).toHaveTitle(title ? `${title} · Ben Ratkey` : 'Ben Ratkey');
    expect(new URL(page.url()).pathname).toBe(path);
    if (path.startsWith('/projects/') && path !== '/projects/') await expect(page.locator('.mx')).toBeVisible();
    expect(problems).toEqual([]);
  });
}

test('the world moves between real paths, and back', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  await page.waitForFunction(() => window.__ml?.()?.count > 0, null, { timeout: 30000 });
  await page.locator('.chart button[data-go="projects"]').click();
  await expect(page).toHaveURL(/\/projects\/$/);
  await expect(page).toHaveTitle('Projects · Ben Ratkey');
  await page.locator('#panel .items .item').first().click();
  await expect(page).toHaveURL(/\/projects\/[a-z0-9-]+\/$/);
  await page.locator('.mx-tab[data-tab="notes"]').click();
  await expect(page).toHaveURL(/\/projects\/[a-z0-9-]+\/notes\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/projects\/$/);
  expect(problems).toEqual([]);
});

test('an unknown path gets the 404 page with status 404', async ({ page }) => {
  const problems = watch(page, { documentStatus404: true });
  const res = await page.goto('/no-such-page/', { waitUntil: 'networkidle' });
  expect(res.status()).toBe(404);
  await expect(page.getByRole('link', { name: /back to benratkey\.com/i })).toBeVisible();
  expect(problems).toEqual([]);
});

// The pop-up folder (step 3): ?popups=stand-ins gives Monoco, Memex and Mosswick r3-06's stand-in
// models (not in production builds, where the hook is off).
test('a project with a pop-up opens the pop-up folder: tabs, a screenshot, back', async ({ page }) => {
  test.skip(build.env === 'production', 'the ?popups hook is off in production');
  test.setTimeout(120000); // the animated fold-down takes ~20 s on CI's software renderer
  const problems = watch(page);
  await page.goto('/projects/memex/?popups=stand-ins');
  await page.waitForFunction(() => window.__popup && document.querySelector('.pf.opened'), null, { timeout: 30000 });
  expect(await page.evaluate(() => window.__popup.state().pieces)).toBeGreaterThan(0);
  await page.locator('.pf-tab[data-tab="shots"]').click();
  await expect(page).toHaveURL(/\/projects\/memex\/screenshots\/\?popups=stand-ins$/);
  await page.locator('.pf-sheet.on .pf-shot[data-fig="2"] button').click();
  await expect(page.locator('.pf-lb')).toBeVisible();
  await page.goBack(); // closes the screenshot, not the folder
  await expect(page.locator('.pf-lb')).toBeHidden();
  await expect(page).toHaveURL(/\/projects\/memex\/screenshots\//);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/projects\/\?popups=stand-ins$/);
  // slow under SwiftShader, but it must finish (r3-06's phone close could stall forever)
  await expect(page.locator('.pf')).toBeHidden({ timeout: 75000 });
  // a project without a model still opens the plain kraft folder
  await page.locator('#panel .items .item', { hasText: 'Hard 17' }).first().click();
  await expect(page.locator('.mx')).toBeVisible();
  expect(problems).toEqual([]);
});
