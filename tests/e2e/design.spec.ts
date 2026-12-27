import { BRAND } from '../../src/lib/brand';
import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { zip } from '../unit/zip';

test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });

test('the home page has everything the mockup has', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Home', 'Projects', 'Map', 'Upload', 'Join']);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(BRAND.name);
  await expect(page.getByText('Pinned on the world map')).toBeVisible();
  await expect(page.getByRole('link', { name: /Shenzhen, China/ })).toBeVisible();
  for (const name of ['Places into Worlds.', 'Building with Purpose.', 'From real place to shared world.', 'Have a place in mind?']) await expect(page.getByRole('heading', { name })).toBeAttached();
});

test('the island floats: it moves, and nothing boxes it in', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const island = page.locator('.island');
  const seen = new Set<number>();
  for (let i = 0; i < 6; i++) { seen.add(Math.round((await island.boundingBox())!.y)); await page.waitForTimeout(350); }
  expect(seen.size).toBeGreaterThan(1);
  const box = await island.evaluate((e) => { const a = [e, e.parentElement!, e.closest('section')!].map((x) => getComputedStyle(x)); return a.map((s) => [s.backgroundColor, s.borderTopWidth, s.boxShadow]); });
  for (const s of box) expect(s).toEqual(['rgba(0, 0, 0, 0)', '0px', 'none']);
});

test('the featured cards turn with buttons and keys', async ({ page }) => {
  await page.goto('/');
  const front = page.locator('.slide.front');
  await expect(front).toContainText('BUPT Xitucheng Campus');
  await page.getByRole('button', { name: 'Next project' }).click();
  await expect(front).toContainText('Shenzhen Middle School');
  await page.keyboard.press('ArrowRight');
  await expect(front).toContainText('School of Applied Arts');
  await page.getByRole('button', { name: 'Show Li Wenzheng Library' }).click();
  await front.click();
  await expect(page).toHaveURL('/project/southeast-university');
});

test('while accounts are closed, a place can be saved in this browser and found again', async ({ page }, info) => {
  const world = info.outputPath('park.zip');
  writeFileSync(world, zip(['Park/level.dat', 'Park/region/r.0.0.mca']));
  await page.route('**/api/me', (r) => r.fulfill({ json: { user: null, signIn: false } }));
  await page.goto('/join');
  await page.getByLabel('Builder name').fill('Test Builder');
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await page.getByRole('link', { name: 'Upload your first place' }).click();
  await page.getByLabel('Which real place is it?').fill('Central Park');
  await page.getByRole('button', { name: /^Central Park/ }).click();
  const save = page.getByRole('button', { name: 'Save my draft' });
  await save.click();
  await expect(page.getByRole('alert')).toContainText('screenshot taken inside Minecraft');
  await page.setInputFiles('input[accept*="image"]', 'public/builds/beijing-1-1600.webp');
  await expect(page.getByAltText('Screenshot 1')).toBeVisible();
  await save.click();
  await expect(page.getByRole('alert')).toContainText('world or schematic file');
  await page.setInputFiles('input[accept*=".zip"]', world);
  await expect(page.getByText('park.zip')).toBeVisible();
  await save.click();
  await expect(page.getByRole('alert')).toContainText('your own build');
  await page.getByRole('checkbox').check();
  await save.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Central Park' })).toBeVisible();
  await expect(page.getByText('park.zip')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Central Park' })).toBeVisible();
  await page.goto('/place?name=Central+Park&lat=40.7829&lng=-73.9654');
  await expect(page.getByRole('heading', { name: 'Built here' })).toBeVisible();
});

test('every build shown can be downloaded, and the site says whose it is', async ({ page, request }) => {
  await page.goto('/projects');
  const links = page.locator('.card a.has-world');
  await expect(links.first()).toBeVisible();
  await expect(links).toHaveCount(await page.locator('.card:not(.ghost)').count());
  for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')!))) {
    const res = await request.get(href);
    expect(res.status(), href).toBe(200);
    expect(res.headers()['content-disposition'], href).toContain('attachment');
    expect((await res.body()).length, href).toBeGreaterThan(href.startsWith('/worlds/') ? 50_000 : 0);
  }
  await page.getByRole('link', { name: 'Open Shenzhen Middle School' }).click();
  await expect(page.getByRole('link', { name: /Download the world/ })).toHaveAttribute('href', '/worlds/shenzhen-middle-school.zip');
  await expect(page.getByText('They did not upload it themselves.')).toBeVisible();
  await expect(page.getByRole('contentinfo').getByText('NOT AN OFFICIAL MINECRAFT SERVICE. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.')).toBeVisible();
  await page.getByRole('link', { name: 'Credits' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Credits' })).toBeVisible();
  await expect(page.locator('.prose section')).toHaveCount(4);
});

test('the site says what it is, and leads to places nobody has built', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(BRAND.slogan)).toBeVisible();
  await page.getByRole('link', { name: `What ${BRAND.name} is` }).click();
  await expect(page).toHaveURL('/about');
  for (const q of [`Is ${BRAND.name} a Minecraft server or a game?`, 'How is this different from BuildTheEarth?']) await expect(page.getByRole('heading', { name: q })).toBeVisible();
  await page.goto('/map');
  await expect(page.getByRole('heading', { name: 'Still open' })).toBeVisible();
  await page.getByRole('link', { name: 'Eiffel Tower' }).click();
  await expect(page.getByRole('heading', { name: 'Nobody has built Eiffel Tower yet.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in to claim it' })).toBeVisible();
  await page.goto('/projects');
  await page.getByLabel('Filter projects').fill('atlantis');
  await expect(page.getByRole('link', { name: 'Find an open place' })).toBeVisible();
});

test('while sign-in is closed, the rules say so instead of promising it', async ({ page }) => {
  await page.route('**/api/me', (r) => r.fulfill({ json: { user: null, signIn: false, uploads: true, maxWorldMb: 20 } }));
  for (const path of ['/rules', '/about']) { await page.goto(path); await expect(page.getByText('Sign-in opens soon.'), path).toBeVisible(); }
});
