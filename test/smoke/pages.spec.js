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

// The Guestbook reads its entries from the API at runtime; the smoke server has none, so every test
// gets an empty guestbook (a test that wants entries routes it again: the newest route wins).
const LANTERN = { piece: 'lantern', choices: { frame: 'charcoal', stand: 'ground', roof: 'peak' }, facing: 0.35 };
const guest = (id, o = {}) => ({ id, created: '2026-12-14T10:00:00.000Z', name: `Guest ${id}`, site: '', place: 'Oaxaca', message: `Hello from guest ${id}.`, spot: null, ...LANTERN, ...o });
async function guestbookApi(page, { entries = [], lobes = [], signed = [] } = {}) {
  await page.route('**/api/guestbook**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/guestbook/ticket') return json(200, { ticket: '1.test' });
    if (path === '/api/guestbook/mine') return json(200, { status: 'gone' });
    if (req.method() === 'POST') { signed.push(req.postDataJSON()); return json(201, { id: 99, token: 'tok' }); }
    return json(200, { entries, lobes });
  });
}
test.beforeEach(({ page }) => guestbookApi(page));

// /admin/ needs the API, so it gets its own test below, with the API mocked.
for (const path of build.paths.filter((p) => p !== '/admin/')) {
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
    if (path.startsWith('/projects/') && path !== '/projects/') await expect(page.locator('.mx, .pf').first()).toBeVisible(); // Memex has a pop-up
    expect(problems).toEqual([]);
  });
}

test('the world moves between real paths, and back', async ({ page }) => {
  test.setTimeout(90000); // CI's software renderer: the phone fly-in can outlast the 30 s default (failed 2 of 3 runs)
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

// Monoco's pop-up (approved 2026-12-12) opens and builds without errors.
test('Monoco opens its pop-up folder', async ({ page }) => {
  test.setTimeout(90000);
  const problems = watch(page);
  await page.goto('/projects/monoco/');
  await page.waitForFunction(() => window.__popup && document.querySelector('.pf.opened'), null, { timeout: 30000 });
  expect(await page.evaluate(() => window.__popup.state().pieces)).toBe(5);
  expect(problems).toEqual([]);
});

// Hard 17's pop-up (approved 2026-12-12) opens and builds without errors.
test('Hard 17 opens its pop-up folder', async ({ page }) => {
  test.setTimeout(90000);
  const problems = watch(page);
  await page.goto('/projects/hard-17/');
  await page.waitForFunction(() => window.__popup && document.querySelector('.pf.opened'), null, { timeout: 30000 });
  expect(await page.evaluate(() => window.__popup.state().pieces)).toBe(4);
  expect(problems).toEqual([]);
});

// Mosswick's pop-up (approved 2026-12-11) opens and builds without errors.
test('Mosswick opens its pop-up folder', async ({ page }) => {
  test.setTimeout(90000);
  const problems = watch(page);
  await page.goto('/projects/mosswick/');
  await page.waitForFunction(() => window.__popup && document.querySelector('.pf.opened'), null, { timeout: 30000 });
  expect(await page.evaluate(() => window.__popup.state().pieces)).toBe(14);
  expect(problems).toEqual([]);
});

// The pop-up folder (step 3), on Memex's real pop-up (approved 2026-12-11).
test('a project with a pop-up opens the pop-up folder: tabs, a screenshot, back', async ({ page }) => {
  test.setTimeout(120000); // the animated fold-down takes ~20 s on CI's software renderer
  const problems = watch(page);
  await page.goto('/projects/memex/');
  await page.waitForFunction(() => window.__popup && document.querySelector('.pf.opened'), null, { timeout: 30000 });
  expect(await page.evaluate(() => window.__popup.state().pieces)).toBeGreaterThan(0);
  await page.locator('.pf-tab[data-tab="shots"]').click();
  await expect(page).toHaveURL(/\/projects\/memex\/screenshots\/$/);
  await page.locator('.pf-sheet.on .pf-shot[data-fig="2"] button').click();
  await expect(page.locator('.pf-lb')).toBeVisible();
  await page.goBack(); // closes the screenshot, not the folder
  await expect(page.locator('.pf-lb')).toBeHidden();
  await expect(page).toHaveURL(/\/projects\/memex\/screenshots\//);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/projects\/$/);
  // slow under SwiftShader, but it must finish (r3-06's phone close could stall forever)
  await expect(page.locator('.pf')).toBeHidden({ timeout: 75000 });
  // a project without a model still opens the plain kraft folder
  await page.locator('#panel .items .item', { hasText: 'Lumiere' }).first().click();
  await expect(page.locator('.mx')).toBeVisible();
  expect(problems).toEqual([]);
});

// The admin app (step 4), with /api/admin/* mocked: the smoke server has no API.
test('/admin/: logs in, lists the copy slots, saves one', async ({ page }) => {
  const problems = watch(page);
  let loggedIn = false;
  const saves = [];
  await page.route('**/api/admin/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/admin/login') { loggedIn = route.request().postDataJSON().password === 'a long test password'; return json(loggedIn ? 200 : 403, loggedIn ? { ok: true } : { error: 'That password isn’t right.', login: true }); }
    if (!loggedIn) return json(403, { error: 'Log in first.', login: true });
    if (path === '/api/admin/me') return json(200, { ok: true, env: 'staging', source: 'github:o/r@reboot', maxValue: 4000 });
    if (path === '/api/admin/copy' && route.request().method() === 'GET') {
      return json(200, { files: [{ file: 'content/site.yaml', title: 'Site-wide', sha: 'a1', slots: [{ id: 'site.description', key: ['description'], required: true, prompt: 'One sentence for link previews', value: '' }] }] });
    }
    if (path === '/api/admin/guestbook') return json(200, { pending: [], approved: [], island: { lobes: [], version: 0 } });
    if (path === '/api/admin/copy') { saves.push(route.request().postDataJSON()); return json(200, { file: 'content/site.yaml', sha: 'b2', commit: 'abcdef123', slots: [{ id: 'site.description', value: 'Words.' }] }); }
    return json(404, { error: 'Not found.' });
  });
  const res = await page.goto('/admin/');
  expect(res.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/admin/manifest.webmanifest');
  await page.locator('#adm-pw').fill('a long test password');
  await page.locator('.adm-login button').click();
  await expect(page.locator('.adm-summary')).toHaveText('1 slots · 1 empty (1 required)');
  await page.locator('textarea').fill('Words.');
  await expect(page.locator('.adm-preview .slot-text')).toHaveText('Words.');
  await page.locator('.adm-slot .adm-btn').click();
  await expect(page.locator('.adm-status')).toHaveText('Saved · commit abcdef1');
  expect(saves).toEqual([{ file: 'content/site.yaml', key: ['description'], value: 'Words.', sha: 'a1' }]);
  const manifest = await page.request.get('/admin/manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  // the 403 from the first /me check is expected
  expect(problems.filter((p) => !/403/.test(p))).toEqual([]);
});

// The Telegram tab (step 4, part 2), with /api/admin/* mocked: the charge, the 200-word limit,
// the slip preview, then send, edit and delete, each one call.
test('/admin/#telegram: writes within the charge, sends, edits, deletes', async ({ page }) => {
  const problems = watch(page);
  const calls = [];
  const first = { path: 'content/wire/2026/2026-12-01T0900.md', slug: '2026-12-01T0900', sha: 's1', sent: '2026-12-01T09:00:00-08:00', from: '', edited: null, projects: [], text: 'The first one.', charge: 3, no: 1 };
  await page.route('**/api/admin/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/admin/me') return json(200, { ok: true, env: 'staging', source: 'github:o/r@reboot', maxValue: 4000 });
    if (path === '/api/admin/guestbook') return json(200, { pending: [], approved: [], island: { lobes: [], version: 0 } });
    if (path !== '/api/admin/wire') return json(404, { error: 'Not found.' });
    if (req.method() === 'GET') return json(200, { telegrams: [first], broken: [], maxWords: 200, maxChars: 2000, maxFrom: 80 });
    const body = req.postDataJSON();
    calls.push([req.method(), body]);
    if (req.method() === 'POST') {
      return json(201, { commit: 'aaaa1111', telegram: { path: 'content/wire/2026/2026-12-11T1432.md', slug: '2026-12-11T1432', sha: 's2', sent: '2026-12-11T14:32:07-08:00', from: body.from, edited: null, projects: body.projects, text: body.text.trim(), charge: 3 } });
    }
    if (req.method() === 'PUT') return json(200, { commit: 'bbbb2222', telegram: { ...first, sha: 's3', text: body.text, charge: 4, edited: '2026-12-11T15:00:00-08:00' } });
    if (req.method() === 'DELETE') return json(200, { ok: true, commit: 'cccc3333' });
  });
  await page.goto('/admin/#telegram');
  await page.evaluate(() => localStorage.clear());
  await expect(page.locator('.adm-tab[data-tab="telegram"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.adm-tlist .adm-titem')).toHaveCount(1);
  await expect(page.locator('.adm-summary')).toHaveText('1 telegram on the wire');
  await expect(page.locator('#adm-main')).not.toContainText('null');

  const box = page.locator('#tg-new-text');
  const send = page.locator('.adm-compose button[type="submit"]');
  await expect(send).toBeDisabled();
  await box.fill(Array.from({ length: 201 }, (_, i) => `w${i}`).join(' '));
  await expect(page.locator('.adm-compose .adm-charge')).toHaveAttribute('data-over', 'true');
  await expect(page.locator('.adm-compose .adm-charge')).toContainText('Charge 201 wds · 1 over the 200-word limit');
  await expect(send).toBeDisabled();

  await box.fill('Mushrooms after rain.');
  await expect(page.locator('.adm-compose .adm-charge')).toContainText('Charge 3 wds · 197 left');
  await page.locator('#tg-new-from').fill('Portland, OR');
  await page.locator('.adm-pchip', { hasText: 'Mosswick' }).click();
  const preview = page.locator('.adm-tpreview .slip');
  await expect(preview.locator('.slip-fields dd').first()).toHaveText('002');
  await expect(preview.locator('.slip-msg')).toHaveText('Mushrooms after rain.');
  await expect(preview).toContainText('Connected to Mosswick');
  // the draft survives a reload
  await page.reload();
  await expect(page.locator('#tg-new-text')).toHaveValue('Mushrooms after rain.');
  await expect(page.locator('.adm-pchip', { hasText: 'Mosswick' })).toHaveAttribute('aria-pressed', 'true');

  await send.click();
  await expect(page.locator('.adm-compose .adm-status')).toContainText('Sent · No. 002 · commit aaaa111');
  expect(calls[0][0]).toBe('POST');
  expect(calls[0][1]).toMatchObject({ text: 'Mushrooms after rain.', from: 'Portland, OR', projects: ['mosswick'] });
  expect(typeof calls[0][1].timeZone).toBe('string');
  await expect(page.locator('#tg-new-text')).toHaveValue('');
  await expect(page.locator('.adm-titem')).toHaveCount(2);
  await expect(page.locator('.adm-titem').first().locator('.slip-fields dd').first()).toHaveText('002');

  // edit No. 001
  const old = page.locator('.adm-titem').nth(1);
  await old.getByRole('button', { name: 'Edit' }).click();
  const save = old.locator('button[type="submit"]');
  await expect(save).toBeDisabled(); // nothing changed yet
  await old.locator('textarea').fill('The very first one.');
  await save.click();
  await expect(page.locator('.adm-titem').nth(1).locator('.adm-status')).toHaveText('Saved · commit bbbb222');
  await expect(page.locator('.adm-titem').nth(1).locator('.slip-foot')).toContainText('Corrected');
  expect(calls[1]).toEqual(['PUT', { path: first.path, sha: 's1', text: 'The very first one.', from: '', projects: [], timeZone: calls[0][1].timeZone }]);

  // delete No. 001: No. 002 becomes No. 001
  page.once('dialog', (d) => d.accept());
  await page.locator('.adm-titem').nth(1).getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.adm-titem')).toHaveCount(1);
  expect(calls[2]).toEqual(['DELETE', { path: first.path, sha: 's3' }]);
  await expect(page.locator('.adm-titem .slip-fields dd').first()).toHaveText('001');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'page scrolls sideways').toBeLessThanOrEqual(0);
  expect(problems).toEqual([]);
});

// ---------- the Gazette (step 5) ----------

// The Wire on a first visit: the newest telegrams "arrive", typed onto their slips; Receive all
// finishes them at once.
test('the Wire receives new telegrams', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/writing/wire/');
  await page.evaluate(() => localStorage.removeItem('br:wire-seen'));
  await page.reload();
  const slips = page.locator('.slip[data-telegram]');
  const fresh = Math.min(3, await slips.count());
  await expect(page.locator('.wire-status')).toBeVisible();
  if (fresh) {
    await page.locator('.receive-all').click();
    await expect(page.locator('.wire-status-text')).toHaveText(`Line idle · ${fresh} received`, { timeout: 15000 });
    await expect(page.locator('.slip.done')).toHaveCount(fresh);
    await expect(page.locator('.slip .ch')).toHaveCount(0); // the letters are put back as plain text
  }
  // seen now: a second visit has nothing new
  await page.reload();
  await expect(page.locator('.wire-status-text')).toHaveText('Line idle · nothing new');
  expect(problems).toEqual([]);
});

// The hand-off: the Writing island raises a sheet of newsprint and the Gazette loads under it;
// "← benratkey.com" goes back to the world, which takes its paper away.
test('the Writing island hands off to the Gazette, and back', async ({ page }) => {
  test.setTimeout(120000); // SwiftShader draws the glide slowly
  const problems = watch(page);
  await page.goto('/');
  await page.waitForFunction(() => window.__ml?.()?.count > 0, null, { timeout: 30000 });
  await page.evaluate(() => document.querySelector('.chart button[data-go="writing"]').click());
  await expect(page.locator('.gz-handoff')).toBeAttached();
  await page.waitForURL('**/writing/', { timeout: 60000 });
  await expect(page.locator('body.gz-front .masthead')).toBeVisible();
  await expect(page).toHaveTitle('What Hath God Wrought · Ben Ratkey');
  await page.locator('.topbar a.back').click();
  await page.waitForURL((u) => u.pathname === '/', { timeout: 30000 });
  await page.waitForFunction(() => window.__ml?.()?.count > 0, null, { timeout: 30000 });
  await expect(page.locator('html')).not.toHaveClass(/from-gazette/, { timeout: 15000 });
  expect(problems).toEqual([]);
});

// The Guestbook tab (step 6), with /api/admin/* mocked: the push's deep link, the queue with each
// entry's spot worked out here, approve (sending the spot and the island's version), and remove.
test('/admin/#guestbook/7: approves an entry with its spot, removes one', async ({ page }) => {
  const problems = watch(page);
  const calls = [];
  const approved = [guest(3, { spot: { kind: 'land', at: [20, 12] } })];
  await page.route('**/api/admin/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/admin/me') return json(200, { ok: true, env: 'staging', source: 'github:o/r@reboot', maxValue: 4000 });
    if (path === '/api/admin/guestbook') return json(200, { pending: [guest(8), guest(7, { message: 'Line one.\nLine two.' })], approved, island: { lobes: [], version: 4 } });
    calls.push([req.method(), path, req.method() === 'POST' ? req.postDataJSON() : null]);
    if (path.endsWith('/approve')) return json(200, { ok: true, version: 5 });
    if (req.method() === 'DELETE') return json(200, { ok: true, version: 6 });
    return json(404, { error: 'Not found.' });
  });
  page.on('dialog', (d) => d.accept());
  await page.goto('/admin/#guestbook/7');
  await expect(page.locator('.adm-tab[data-tab="guestbook"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.adm-badge')).toHaveText('2');
  await expect(page.locator('.adm-gqueue .adm-gitem')).toHaveCount(2);
  await expect(page.locator('#gb-7')).toHaveClass(/is-focus/);
  await expect(page.locator('#gb-7 .adm-gmsg')).toHaveText('Line one.\nLine two.');
  await expect(page.locator('#gb-7 canvas.adm-gmap')).toBeVisible();
  await page.locator('#gb-7 .adm-btn').click();
  await expect(page.locator('.adm-gqueue .adm-gitem')).toHaveCount(1);
  await expect(page.locator('.adm-badge')).toHaveText('1');
  const [, path, body] = calls[0];
  expect(path).toBe('/api/admin/guestbook/7/approve');
  expect(body.version).toBe(4);
  expect(body.changes.find((c) => c.id === 7).spot).toMatchObject({ kind: expect.stringMatching(/^(land|beach)$/), at: [expect.any(Number), expect.any(Number)] });
  await expect(page.locator('.adm-glist .adm-gitem')).toHaveCount(2);
  await page.locator('.adm-glist #gb-3 .adm-danger').click();
  await expect(page.locator('.adm-glist .adm-gitem')).toHaveCount(1);
  expect(calls[1].slice(0, 2)).toEqual(['DELETE', '/api/admin/guestbook/3']);
  expect(problems).toEqual([]);
});

// The Guestbook in the world: approved entries stand on the island; the door leads into the lobby.
test('/guestbook/: the island shows the approved entries, the door opens the lobby', async ({ page }) => {
  test.setTimeout(60000); // software WebGL under load: the walk in through the door can be slow
  const problems = watch(page);
  await guestbookApi(page, { entries: [guest(1, { spot: { kind: 'land', at: [20, 12] } }), guest(2, { spot: { kind: 'land', at: [-24, 30] } })] });
  await page.goto('/guestbook/');
  await page.waitForFunction(() => window.__world?.island('guestbook')?.isl.props.filter((p) => p.entry).length === 2, null, { timeout: 30000 });
  await expect(page.locator('.gb-odo')).toContainText('visitors');
  await page.locator('.fd-door').evaluate((b) => b.click());
  await expect(page.locator('.c10-bookhit')).toBeVisible({ timeout: 25000 });
  expect(problems).toEqual([]);
});

// The Guestbook on the plain page: the book from the API, and the signer without the place step.
test('/guestbook/?nogl: reads the book and signs it', async ({ page }) => {
  test.setTimeout(45000); // the signer waits out the API's few seconds between opening and sending
  const problems = watch(page);
  const signed = [];
  await guestbookApi(page, { entries: [guest(1, { spot: { kind: 'land', at: [20, 12] } })], signed });
  await page.goto('/guestbook/?nogl');
  await expect(page.locator('.plain-guestbook .gl-total')).toHaveText('1 signature so far');
  await page.locator('.plain-guestbook .gl-sign').click();
  const signer = page.locator('.gb-plain-signer');
  await expect(signer).toBeVisible();
  await expect(signer.locator('.gb-steps li')).toHaveCount(3);
  await signer.locator('.gb-pick').first().click();
  await signer.locator('.gb-fwd').click();
  await signer.locator('[name="name"]').fill('A smoke test');
  await signer.locator('[name="message"]').fill('Hello.');
  await signer.locator('.gb-do').click();
  await expect(signer).toBeHidden({ timeout: 20000 });
  expect(signed).toHaveLength(1);
  expect(signed[0]).toMatchObject({ ticket: '1.test', name: 'A smoke test', message: 'Hello.', hp: '' });
  await expect(page.locator('.plain-guestbook .gl-count')).toContainText('of 2');
  expect(problems).toEqual([]);
});

test('the old sites’ URLs redirect to their new pages', async ({ request }) => {
  for (const [from, to] of [
    ['/advice-to-my-past-self/', '/writing/advice-to-my-past-self/'],
    ['/weekly-round-up-01', '/writing/weekly-round-up-01/'],
    ['/rss/', '/writing/feed.xml'],
    ['/tag/books/', '/writing/'],
    ['/philadelphia-01.html', '/writing/philadelphia-and-vibecamp/'],
  ]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(301);
    expect(new URL(res.headers().location, 'http://x').pathname, from).toBe(to);
    expect((await request.get(from)).ok(), `${from} lands`).toBe(true);
  }
});

test('the feeds are valid Atom', async ({ page }) => {
  await page.goto('/writing/?nogl');
  for (const path of ['/feed.xml', '/writing/feed.xml', '/writing/wire/feed.xml']) {
    const result = await page.evaluate(async (p) => {
      const res = await fetch(p);
      const doc = new DOMParser().parseFromString(await res.text(), 'application/xml');
      return { type: res.headers.get('content-type'), error: doc.querySelector('parsererror')?.textContent ?? null, root: doc.documentElement.localName, entries: doc.querySelectorAll('entry').length };
    }, path);
    expect(result, path).toMatchObject({ error: null, root: 'feed' });
    expect(result.type, path).toMatch(/atom\+xml/);
    expect(result.entries, path).toBeGreaterThan(0);
  }
});
