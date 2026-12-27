import { BRAND } from '../../src/lib/brand';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signInAs, sql } from './people';

test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });

const PAGES = ['/', '/projects', '/map', '/upload', '/join', '/project/shenzhen-middle-school', '/builder/FORMS%20team', '/privacy', '/terms', '/copyright', '/credits', '/about', '/guide', '/guide?for=builders', '/rules', '/contact', '/place?name=Central+Park&lat=40.78&lng=-73.96', '/nope'];
for (const [size, width] of [['desktop', 1280], ['phone', 390]] as const) {
  test(`every page passes the accessibility check on a ${size}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).exclude('.wordmark').exclude('.big-wordmark').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([]);
    }
  });
}

test('the signed-in pages pass it too', async ({ page }) => {
  await signInAs(page.context(), 'owner');
  for (const path of ['/join', '/upload', '/review']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    await page.waitForTimeout(400);
    const { violations } = await new AxeBuilder({ page }).exclude('.wordmark').exclude('.big-wordmark').analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([]);
  }
});

test('the site works with the keyboard alone', async ({ page, isMobile }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  if (isMobile) {
    for (let i = 0; i < 2; i++) await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
    await page.keyboard.press('Enter');
    for (let i = 0; i < 2; i++) await page.keyboard.press('Tab');
  } else for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Projects' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/projects');
  await expect(page.locator('#main')).toBeFocused();
});

test('shared links carry the right title, words and status', async ({ request }) => {
  const read = async (path: string) => { const r = await request.get(path); return { status: r.status(), html: await r.text() }; };
  const school = await read('/project/shenzhen-middle-school');
  expect(school.status).toBe(200);
  expect(school.html).toContain(`<title>Shenzhen Middle School · ${BRAND.name}</title>`);
  expect(school.html).toMatch(new RegExp(`og:title" content="Shenzhen Middle School · ${BRAND.name}"`));
  expect(school.html).toContain('/builds/shenzhen-middle-school.jpg');
  const none = await read('/project/not-there');
  expect(none.status).toBe(404);
  expect(none.html).toContain('noindex');
  expect((await read('/sitemap.xml')).html).toContain('/project/shenzhen-middle-school</loc>');
  expect((await read('/robots.txt')).html).toContain('Sitemap:');
});

test('a hostile name stays text inside the page head', async ({ page }) => {
  const name = '"><script>window.__hit=1</script><b>';
  await page.goto(`/place?${new URLSearchParams({ name, lat: '1', lng: '1' })}`);
  expect(await page.locator('meta[name=description]').getAttribute('content')).toContain(name);
  expect(await page.evaluate(() => [(window as any).__hit, [...document.scripts].filter((s) => s.textContent && s.type !== 'application/ld+json').length])).toEqual([undefined, 0]);
});

test('a page that breaks says so, and the error is counted', async ({ page }) => {
  await page.route('**/api/projects', (r) => r.fulfill({ json: { projects: [{ id: 'x', title: { not: 'text' }, place: 'x', country: 'x', builder: 'x', lat: 1, lng: 1, tag: 'City', story: '', images: [], likes: 0 }] } }));
  const told = page.waitForRequest((r) => r.url().endsWith('/api/pulse') && !!r.postDataJSON().error);
  await page.goto('/projects');
  await expect(page.getByRole('heading', { name: 'A block fell out of place.' })).toBeVisible();
  await (await told).response();
  await expect.poll(() => sql('SELECT COUNT(*) AS n FROM page_errors')).not.toMatch(/"n": 0/);
  const columns = sql('SELECT * FROM page_errors LIMIT 1');
  expect(columns).not.toMatch(/ip|agent|user/i);
});

test('when the shared list fails, the page says it is incomplete', async ({ page }) => {
  await page.route('**/api/projects', (r) => r.fulfill({ status: 500, json: { error: 'x' } }));
  await page.goto('/projects');
  await expect(page.getByText('We could not load the shared projects.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Shenzhen Middle School' })).toBeVisible();
});

test('the daily jobs can be started from outside, once', async ({ request }) => {
  const first = await request.get('/api/nightly');
  expect(first.status()).toBe(200);
  expect(await (await request.get('/api/nightly')).json()).toEqual({ ok: true, ran: false });
});

test('a missing file is a 404, and is never kept for long', async ({ request }) => {
  for (const path of ['/assets/old-1234.js', '/builds/none.webp', '/not-there']) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(404);
    expect(res.headers()['cache-control'] ?? '', path).not.toContain('immutable');
  }
  expect((await request.get('/review')).status()).toBe(200);
});

test('a tab that was open during an update loads the new version', async ({ page, isMobile }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await page.goto('/');
  let gone = true;
  await page.route('**/assets/JoinPage-*.js', (r) => (gone ? r.fulfill({ status: 404, contentType: 'text/html', body: 'gone' }) : r.continue()));
  const again = page.waitForEvent('load');
  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Join' }).click();
  gone = false;
  await again;
  await expect(page.locator('main h1')).toContainText('Put your name on a');
});

test('leaving while a part still loads never pulls the visitor back', async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await page.goto('/');
  let loads = 0;
  page.on('load', () => { loads++; });
  // What Safari does: the part counts as missing just as the page is being left.
  await page.evaluate(() => { window.dispatchEvent(new Event('beforeunload')); window.dispatchEvent(new Event('vite:preloadError', { cancelable: true })); });
  await page.waitForTimeout(900);
  expect(loads).toBe(0);
});
