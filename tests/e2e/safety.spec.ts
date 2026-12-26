import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
});
const answer = (page: Page, results: unknown[], status = 200) =>
  page.route('**/api/geocode?**', (r) => r.fulfill({ status, json: status === 200 ? { results } : { error: 'Place search is busy. Please try again in a moment.' } }));

test('text in a place link is never run as code', async ({ page }) => {
  const name = '<img src=x onerror="window.__hit=1">';
  await page.goto(`/#/place/${new URLSearchParams({ name, lat: '0', lng: '-140' })}`);
  await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  await page.locator('.ba-pin').click();
  await expect(page.locator('.leaflet-popup')).toContainText(name);
  expect(await page.evaluate(() => (window as any).__hit)).toBeUndefined();
});

test('a broken link opens the home page instead of failing', async ({ page }) => {
  await page.goto('/#/project/%E0%A4%A');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('search waits for submit and shows an open place', async ({ page }) => {
  let calls = 0;
  page.on('request', (r) => { if (r.url().includes('/api/geocode')) calls++; });
  await answer(page, [{ name: 'Ramat Gan', displayName: 'Ramat Gan, Israel', lat: 32.0684, lng: 34.8248, country: 'Israel', osm: 'relation/1382923' }]);
  await page.goto('/#/projects');
  await page.getByLabel('Search a real place').fill('Ramat Gan');
  await page.waitForTimeout(700);
  expect(calls).toBe(0);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: /^Ramat Gan/ }).click();
  await expect(page.getByText('OPEN PLACE')).toBeVisible();
  await expect(page.getByText('Jaffa Old Port')).toBeVisible();
  expect(calls).toBe(1);
});

test('a failed search says so', async ({ page }) => {
  await answer(page, [], 503);
  await page.goto('/#/projects');
  await page.getByLabel('Search a real place').fill('Paris');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Place search is busy')).toBeVisible();
});

for (const width of [320, 390, 768]) {
  test(`no page scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ['', 'projects', 'map', 'upload', 'join', 'project/jaffa', 'builder/BenK', 'place/name=Central+Park&lat=40.78&lng=-73.96']) {
      await page.goto(`/#/${path}`);
      await page.waitForTimeout(150);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path || 'home').toBeLessThanOrEqual(width);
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
  const other = await request.get('/api/projects', { headers: { origin: 'https://evil.example' } });
  expect(other.headers()['access-control-allow-origin']).toBeUndefined();
});

test('the content policy blocks nothing the site needs', async ({ page }) => {
  const blocked: string[] = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text()); });
  for (const path of ['', 'projects', 'map', 'upload', 'join', 'project/jaffa']) { await page.goto(`/#/${path}`); await page.waitForTimeout(150); }
  expect(blocked).toEqual([]);
});
