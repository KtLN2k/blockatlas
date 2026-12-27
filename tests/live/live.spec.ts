import { expect, test } from '@playwright/test';
import { brightness, contrast, paintedBehind } from '../e2e/pixels';

// Reads the live site after a deployment. Changes nothing there.
test('every page opens without an error, with a real map', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => { if (r.status() >= 500) problems.push(`${r.status()} ${r.url()}`); });
  for (const path of ['/', '/projects', '/map', '/upload', '/join', '/project/shenzhen-middle-school', '/builder/FORMS%20team', '/privacy', '/terms', '/copyright', '/credits', '/about', '/guide', '/guide?for=builders', '/contact', '/rules']) {
    const res = await page.goto(path);
    expect(res!.status(), path).toBe(200);
    await expect(page.locator('main h1'), path).toBeVisible();
    await page.evaluate(() => scrollTo(500, 0));
    expect(await page.evaluate(() => scrollX), path).toBe(0);
  }
  await page.goto('/map');
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible();
  await expect(page.locator('.map-pin').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test('a real search finds Central Park and tells whether it is built', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero input, .hero button, .hero .btn')).toHaveCount(0);
  await page.getByRole('link', { name: 'Find a real place…' }).click();
  await page.getByLabel('Search the builds, or any real place').fill('Central Park, New York');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByText('Results © OpenStreetMap contributors')).toBeVisible({ timeout: 15_000 });
  await page.locator('.place-results').getByRole('button', { name: /^Central Park/ }).first().click();
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible();
  await expect(page.locator('.map-frame figcaption')).toContainText(/Central Park: 40\.7\d+, -73\.9\d+/);
  await expect(page.getByRole('heading', { name: /Nobody has built Central Park here yet\.|Built here/ })).toBeVisible({ timeout: 15_000 });
});

test('the doors that must be closed are closed', async ({ request, baseURL }) => {
  const origin = { origin: new URL(baseURL!).origin };
  expect((await request.get('/api/admin/queue')).status()).toBe(404);
  expect((await request.post('/api/projects', { headers: origin, data: {} })).status()).toBe(401);
  expect((await request.delete('/api/me', { headers: { origin: 'https://evil.example' } })).status()).toBe(403);
  expect((await request.get('/api/projects?near=x')).status()).toBe(400);
  const home = await request.get('/');
  expect(home.headers()).toMatchObject({ 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff' });
  expect(home.headers()['strict-transport-security']).toContain('max-age=');
  expect((await request.get('/project/not-there')).status()).toBe(404);
});

test('the newest version is live, and all its parts work', async ({ page, request }) => {
  await page.goto('/');
  const wanted = process.env.GITHUB_EVENT_NAME === 'push' ? process.env.GITHUB_SHA : undefined;
  if (wanted) await expect(page.locator('meta[name=version]')).toHaveAttribute('content', wanted);
  expect(await (await request.get('/api/health')).json()).toMatchObject({ ok: true, database: true, files: true });
  for (const path of ['/project/shenzhen-middle-school', '/contact', '/not-there']) {
    const h = (await request.get(path)).headers();
    expect(h, path).toMatchObject({ 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff' });
    expect(h['content-security-policy'], path).toContain("frame-ancestors 'none'");
  }
});

test('the world map shows the Americas and says how early this is', async ({ page }) => {
  await page.goto('/map');
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible();
  await expect(page.getByText(/^\d+ builds? so far\.$/)).toBeVisible();
  const box = (await page.locator('.map').boundingBox())!;
  for (const name of ['Golden Gate Bridge, open', 'Machu Picchu, open', 'Sydney Opera House, open']) {
    const p = (await page.getByRole('button', { name }).boundingBox())!;
    expect(p.x, name).toBeGreaterThan(box.x);
    expect(p.x + p.width, name).toBeLessThan(box.x + box.width);
  }
});

test('while accounts are closed, no page promises them', async ({ page, request }) => {
  test.skip((await (await request.get('/api/me')).json()).signIn, 'accounts are open');
  for (const path of ['/', '/upload', '/guide', '/guide?for=builders', '/join', '/project/sofia-applied-arts', '/about']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    for (const words of ['Upload a build', 'Upload your place', 'Become a builder', 'Create my profile']) await expect(page.getByText(words), `${path}: ${words}`).toHaveCount(0);
  }
});

test('the old address forwards here', async ({ page, baseURL }) => {
  await page.goto('https://ktln2k.github.io/blockatlas/#/project/shenzhen-middle-school');
  await expect(page).toHaveURL(`${new URL(baseURL!).origin}/project/shenzhen-middle-school`);
  await expect(page.getByRole('heading', { level: 1, name: 'Shenzhen Middle School' })).toBeVisible();
});

test('every build is a real one: pictures load and the download is there', async ({ page, request }) => {
  await page.goto('/projects');
  const cards = page.locator('.card:not(.ghost)');
  await expect(cards.first()).toBeVisible();
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
    const file = await request.head((await card.locator('a.has-world').getAttribute('href'))!);
    expect(file.status()).toBe(200);
  }
  await expect(page.getByText('NOT AN OFFICIAL MINECRAFT SERVICE.')).toBeAttached();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the hero is light and readable with the ${colorScheme} setting`, async ({ browser, page }, info) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.island').evaluate((i: HTMLImageElement) => i.decode());
    await page.screenshot({ path: `live-pictures/${info.project.name}-${colorScheme}.jpg`, type: 'jpeg', quality: 70, scale: 'css' });
    for (const [selector, needed] of [['.hero .eyebrow', 4.5], ['.big-wordmark', 3], ['.hero .lede', 4.5]] as const) {
      const text = page.locator(selector).first();
      const behind = await paintedBehind(browser, text);
      expect(brightness(behind), `${selector} stands on ${behind}`).toBeGreaterThan(0.85);
      const color = (await text.evaluate((e) => getComputedStyle(e).color)).match(/\d+/g)!.slice(0, 3).map(Number) as [number, number, number];
      expect(contrast(color, behind), selector).toBeGreaterThanOrEqual(needed);
    }
    await page.locator('.featured h2').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `live-pictures/${info.project.name}-${colorScheme}-below.jpg`, type: 'jpeg', quality: 70, scale: 'css' });
  });
}

test('the main pages, photographed in both settings', async ({ page }, info) => {
  test.setTimeout(120_000);
  for (const colorScheme of ['light', 'dark'] as const) for (const [name, path] of [['search', '/projects?find=1'], ['map', '/map'], ['project', '/project/sofia-applied-arts'], ['open-place', '/place?name=Central+Park&full=Central+Park,+New+York&lat=40.7829&lng=-73.9654'], ['guide', '/guide'], ['guide-build', '/guide?for=builders'], ['upload', '/upload'], ['join', '/join'], ['rules', '/rules']] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), `${name} ${colorScheme}`).toBe('rgb(247, 246, 236)');
    await page.screenshot({ path: `live-pictures/${info.project.name}-${colorScheme}-${name}.jpg`, type: 'jpeg', quality: 60, scale: 'css' });
    // The place page once more, scrolled to its map.
    if (name === 'open-place') { await page.locator('.map').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(1500); await page.screenshot({ path: `live-pictures/${info.project.name}-${colorScheme}-place-map.jpg`, type: 'jpeg', quality: 60, scale: 'css' }); }
  }
});
