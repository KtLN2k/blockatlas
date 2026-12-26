import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });

test('the home page has everything the mockup has', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Home', 'Projects', 'Map', 'Upload', 'Join']);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Voxely');
  await expect(page.getByText('Pinned on the world map')).toBeVisible();
  await expect(page.getByRole('link', { name: /Hallstatt, Austria/ })).toBeVisible();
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
  await expect(front).toHaveAttribute('aria-label', 'Open Windmills of Kinderdijk');
  await page.getByRole('button', { name: 'Next project' }).click();
  await expect(front).toHaveAttribute('aria-label', 'Open Prague Castle Hill');
  await page.keyboard.press('ArrowRight');
  await expect(front).toHaveAttribute('aria-label', 'Open Jaffa Old Port');
  await page.getByRole('button', { name: 'Show Hallstatt Lakeside' }).click();
  await front.click();
  await expect(page).toHaveURL('/project/hallstatt');
});

test('while accounts are closed, a place can be saved in this browser and found again', async ({ page }) => {
  await page.route('**/api/me', (r) => r.fulfill({ json: { user: null, signIn: false } }));
  await page.goto('/join');
  await page.getByLabel('Builder name').fill('Test Builder');
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await page.getByRole('link', { name: 'Upload your first place' }).click();
  await page.getByLabel('Which real place is it?').fill('Central Park');
  await page.getByRole('button', { name: /^Central Park/ }).click();
  await page.setInputFiles('input[type=file]', 'src/art/windmill-540.webp');
  await expect(page.getByAltText('Screenshot 1')).toBeVisible();
  await page.getByRole('button', { name: 'Save my place' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Central Park' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Central Park' })).toBeVisible();
  await page.goto('/place?name=Central+Park&lat=40.7829&lng=-73.9654');
  await expect(page.getByRole('heading', { name: 'Built here' })).toBeVisible();
});
