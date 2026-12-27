import { expect, test } from '@playwright/test';

// Compares each page with an approved picture in tests/visual. After a wanted
// change, look at the new pictures and run: npx playwright test visual -u
const PAGES = { home: '/', projects: '/projects', map: '/map', upload: '/upload', guide: '/guide?for=builders', join: '/join', project: '/project/shenzhen-middle-school', open: '/place?name=Central+Park&full=Central+Park,+New+York&lat=40.7829&lng=-73.9654' };

for (const [size, width] of [['desktop', 1440], ['phone', 390]] as const) {
  // The dark setting is compared with the same pictures: the design is light everywhere.
  for (const colorScheme of ['light', 'dark'] as const) for (const [name, path] of Object.entries(PAGES)) {
    test(`${name} looks as approved on a ${size}, ${colorScheme} setting`, async ({ page }) => {
      await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
      await page.route('**/api/projects**', (r) => r.fulfill({ json: { projects: [] } }));
      await page.route('**/api/me', (r) => r.fulfill({ json: { user: null, signIn: true, uploads: true, maxWorldMb: 20 } }));
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      await page.evaluate(async () => {
        document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
        await document.fonts.ready;
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
      });
      await expect(page.locator('.map.loading')).toHaveCount(0);
      await expect(page).toHaveScreenshot(`${name}-${size}.png`, { fullPage: name === 'home' });
    });
  }
}
