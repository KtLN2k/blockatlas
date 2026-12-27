import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });
const answer = (page: Page, results: unknown[], status = 200) =>
  page.route('**/api/geocode?**', (r) => r.fulfill({ status, json: status === 200 ? { results } : { error: 'Place search is busy. Please try again in a moment.' } }));

test('text in a place link is never run as code', async ({ page }) => {
  const name = '<img src=x onerror="window.__hit=1">';
  await page.goto(`/place?${new URLSearchParams({ name, lat: '0', lng: '-140' })}`);
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }));
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await page.locator('.map-pin.open').click();
  await expect(page.locator('.leaflet-popup')).toContainText(name);
  expect(await page.evaluate(() => (window as any).__hit)).toBeUndefined();
});

test('broken and unknown links explain themselves', async ({ page }) => {
  for (const path of ['/project/%E0%A4%A', '/nope', '/place?name=x&lat=999&lng=0', '/projects/extra/deep']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: 'This page is still an empty plot.' }), path).toBeVisible();
  }
  await page.goto('/project/no-such-project');
  await expect(page.getByRole('heading', { level: 1, name: /can’t find that project/ })).toBeVisible();
});

test('links from the first version still work', async ({ page }) => {
  await page.goto('/#/project/shenzhen-middle-school');
  await expect(page).toHaveURL('/project/shenzhen-middle-school');
  await page.goto('about:blank');
  await page.goto('/#/place/name=Central+Park&lat=40.78&lng=-73.96');
  await expect(page.getByRole('heading', { level: 1, name: 'Central Park' })).toBeVisible();
});

test('search waits for submit and shows an open place', async ({ page }) => {
  let calls = 0;
  page.on('request', (r) => { if (r.url().includes('/api/geocode')) calls++; });
  await answer(page, [{ name: 'Ramat Gan', displayName: 'Ramat Gan, Israel', lat: 32.0684, lng: 34.8248, country: 'Israel', osm: 'relation/1382923' }]);
  await page.goto('/map');
  await page.getByLabel('Search a real place').fill('Ramat Gan');
  await page.waitForTimeout(700);
  expect(calls).toBe(0);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: /^Ramat Gan/ }).click();
  await expect(page.getByRole('heading', { name: 'Nobody has built Ramat Gan here yet.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'School of Applied Arts' })).toBeVisible();
  expect(calls).toBe(1);
});

test('a built place shows its build', async ({ page }) => {
  await page.goto('/place?name=Shenzhen+Middle+School&lat=22.5556&lng=114.1168');
  await expect(page.getByRole('heading', { name: 'Built here' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Shenzhen Middle School' })).toBeVisible();
});

test('a failed search says so', async ({ page }) => {
  await answer(page, [], 503);
  await page.goto('/map');
  await page.getByLabel('Search a real place').fill('Paris');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Place search is busy')).toBeVisible();
});

test('a search that never gets an answer says so instead of spinning on', async ({ page }) => {
  test.setTimeout(45_000);
  await page.route('**/api/geocode?**', () => { /* never answered */ });
  await page.goto('/map');
  await page.getByLabel('Search a real place').fill('Paris');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Searching…' })).toBeVisible();
  await expect(page.getByText('Place search is not available right now.')).toBeVisible({ timeout: 25_000 });
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeEnabled();
});

const PAGES = ['/', '/projects', '/map', '/upload', '/join', '/project/shenzhen-middle-school', '/builder/FORMS%20team', '/privacy', '/terms', '/credits', '/about', '/guide', '/guide?for=builders', '/place?name=Central+Park&lat=40.78&lng=-73.96'];
for (const width of [320, 390, 768, 1024, 1440]) {
  test(`no page scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const path of PAGES) {
      await page.goto(path);
      await page.waitForTimeout(150);
      await page.evaluate(() => window.scrollTo(500, 0));
      expect(await page.evaluate(() => window.scrollX), path).toBe(0);
      const spill = await page.evaluate(() => [...document.querySelectorAll('main h1, main h2, main p, main input, main .btn, main .panel, main .card, nav a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('[aria-hidden=true]') && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.outerHTML.slice(0, 80)));
      expect(spill, path).toEqual([]);
    }
  });
}

test('server: headers, closed posting, checked input', async ({ request }) => {
  const home = await request.get('/');
  expect(home.headers()['x-frame-options']).toBe('DENY');
  expect(home.headers()['x-content-type-options']).toBe('nosniff');
  expect(await home.text()).toContain('Content-Security-Policy');
  expect((await request.post('/api/projects', { data: { title: 'x' } })).status()).toBe(403);
  const short = await request.get('/api/geocode?q=a');
  expect(short.status()).toBe(400);
  expect(short.headers()['x-content-type-options']).toBe('nosniff');
});

test('no page logs an error or breaks the content policy', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('net::ERR_FAILED')) problems.push(m.text()); });
  for (const path of PAGES) { await page.goto(path); await page.waitForTimeout(200); }
  expect(problems).toEqual([]);
});
