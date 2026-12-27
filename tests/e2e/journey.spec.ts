import { BRAND } from '../../src/lib/brand';
import { expect, test } from '@playwright/test';

// One visitor's way through the site, on a computer and on a phone.
test('from the home page to an open place, and on to building it', async ({ page, isMobile }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  // As on the live site until sign-in is switched on: claiming starts a draft in this browser.
  // Other tests publish places at the same time; this visitor sees the site as it opened.
  await page.route('**/api/projects**', (r) => r.fulfill({ json: { projects: [] } }));
  await page.route('**/api/me', (r) => r.fulfill({ json: { user: null, signIn: false, uploads: true, maxWorldMb: 20 } }));
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Main' });
  for (const [name, title] of [['Projects', 'Places people built.'], ['Map', 'One map, many builders.'], ['Upload', 'Prepare your place.'], ['Join', 'Put your name on a place.'], ['Home', BRAND.name]]) {
    if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
    await menu.getByRole('link', { name: new RegExp(`^${name}( soon)?$`) }).click();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page.locator('.site-header nav a.active')).toHaveAttribute('aria-current', 'page');
  }
  await page.getByRole('link', { name: 'Find a real place…' }).click();
  await page.getByRole('button', { name: 'Central Park' }).click();
  await expect(page.getByRole('heading', { name: 'Nobody has built Central Park here yet.' })).toBeVisible();
  await page.getByRole('button', { name: 'Prepare a draft for this place' }).click();
  await expect(page.getByRole('group', { name: /^Chosen place: Central Park/ })).toBeVisible();
  await expect(page.locator('.wizard figcaption')).toContainText('40.7829, -73.9654');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Central Park' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/projects?find=1');
});

test('buttons are large enough for a finger', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  for (const path of ['/', '/projects', '/upload', '/join', '/project/shenzhen-middle-school']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    const small = await page.evaluate(() => [...document.querySelectorAll('.btn, .chip, .site-header nav a, .round.solid, .like, .dots button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 36 || r.width < 24); }).map((e) => `${e.className} ${e.textContent?.slice(0, 20)}`));
    expect(small, path).toEqual([]);
  }
});
