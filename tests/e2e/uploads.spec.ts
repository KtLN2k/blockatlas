import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { zip } from '../unit/zip';
import { signInAs } from './people';

const block = (page: Page) => page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
test.beforeEach(({ page }) => block(page));

async function fillIn(page: Page, title: string, worldPath?: string) {
  await page.goto('/upload');
  await page.getByLabel('Which real place is it?').fill('Central Park');
  await page.getByRole('button', { name: /^Central Park/ }).click();
  await page.getByLabel('Project title').fill(title);
  await page.setInputFiles('input[accept*="image"]', ['tests/unit/with-gps.jpg', 'src/art/windmill-540.webp']);
  await expect(page.getByAltText('Screenshot 2')).toBeVisible();
  await page.getByLabel('Story').fill('Every path and pond, built over one winter.');
  if (worldPath) await page.setInputFiles('input[accept*=".zip"]', worldPath);
}

test('upload, review, publish, download, report and remove', async ({ page, browser, baseURL }, info) => {
  const title = `Central Park ${Date.now().toString(36)}`;
  const worldPath = info.outputPath('park.zip');
  writeFileSync(worldPath, zip(['Park/level.dat', 'Park/region/r.0.0.mca']));
  const builder = await signInAs(page.context());

  await fillIn(page, title, worldPath);
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByRole('heading', { name: 'Your place is in review.' })).toBeVisible();
  const mine = (await (await page.request.get('/api/me/projects')).json()).projects[0];
  expect(mine).toMatchObject({ title, status: 'pending' });
  expect(mine.images).toHaveLength(2);

  // Until it is approved, nobody else sees any part of it.
  const visitor = await browser.newContext({ baseURL });
  expect((await visitor.request.get(`/api/projects/${mine.id}`)).status()).toBe(404);
  expect((await visitor.request.get(mine.images[0])).status()).toBe(404);
  expect((await visitor.request.get(mine.world.url)).status()).toBe(404);
  expect((await page.request.get(mine.images[0])).headers()['cache-control']).toContain('no-store');

  const mod = await browser.newContext({ baseURL });
  await signInAs(mod, 'moderator');
  const desk = await mod.newPage();
  await block(desk);
  await desk.goto('/review');
  const card = desk.locator('.review .panel', { hasText: title });
  await card.getByRole('button', { name: 'Publish' }).click();
  await expect(card).toHaveCount(0);

  const list = (await (await visitor.request.get('/api/projects')).json()).projects;
  const shown = list.find((p: { id: string }) => p.id === mine.id);
  expect(shown).toMatchObject({ title, builder: builder.name, mine: false });
  expect(shown.status).toBeUndefined();
  const picture = await visitor.request.get(shown.images[0]);
  expect(picture.headers()['content-type']).toBe('image/jpeg');
  expect((await picture.body()).includes('SECRET')).toBe(false);
  const file = await visitor.request.get(shown.world.url);
  expect(file.headers()['content-disposition']).toBe('attachment; filename="park.zip"');
  expect(file.headers()['content-type']).toBe('application/octet-stream');
  expect([...(await file.body()).subarray(0, 2)]).toEqual([0x50, 0x4b]);

  expect((await visitor.request.post(`/api/projects/${mine.id}/report`, { headers: { origin: baseURL! }, data: { reason: 'copyright', note: 'This is mine.' } })).status()).toBe(201);
  await desk.reload();
  await desk.locator('.review .panel', { hasText: 'Report: copyright' }).filter({ hasText: title }).getByRole('button', { name: 'Remove the project' }).click();
  await expect.poll(async () => (await visitor.request.get(`/api/projects/${mine.id}`)).status()).toBe(404);
  expect((await visitor.request.get(shown.world.url)).status()).toBe(404);
  await page.goto('/join');
  await expect(page.locator('.places li', { hasText: title })).toContainText('Removed after a report: copyright.');
});

test('a refused world file is explained and leaves nothing behind', async ({ page }, info) => {
  await signInAs(page.context());
  const bad = info.outputPath('bad.zip');
  writeFileSync(bad, zip(['level.dat', 'virus.exe']));
  await fillIn(page, 'Bad world', bad);
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByRole('alert')).toContainText('virus.exe');
  expect((await (await page.request.get('/api/me/projects')).json()).projects).toEqual([]);
  await expect(page.getByLabel('Project title')).toHaveValue('Bad world');
});

test('people cannot touch what is not theirs', async ({ browser, baseURL }) => {
  const headers = { origin: baseURL! };
  const details = { title: 'Mine', place: 'Prague', country: 'Czechia', lat: 50, lng: 14, tag: 'City', game: 'Luanti', scale: '', story: '' };
  const [a, b] = [await browser.newContext({ baseURL }), await browser.newContext({ baseURL })];
  await signInAs(a);
  await signInAs(b);
  const { id } = await (await a.request.post('/api/projects', { headers, data: details })).json();
  const jpeg = { ...headers, 'content-type': 'image/jpeg' };
  expect((await b.request.post(`/api/projects/${id}/images`, { headers: jpeg, data: Buffer.from('x') })).status()).toBe(404);
  expect((await b.request.delete(`/api/projects/${id}`, { headers })).status()).toBe(404);
  expect((await b.request.get(`/api/projects/${id}`)).status()).toBe(404);
  expect((await a.request.post(`/api/projects/${id}/images`, { headers: jpeg, data: Buffer.from('<script>'.repeat(50)) })).status()).toBe(415);
  expect((await a.request.post(`/api/projects/${id}/submit`, { headers })).status()).toBe(409);
  for (const c of [a, b]) {
    expect((await c.request.get('/api/admin/queue')).status()).toBe(404);
    expect((await c.request.post('/api/admin/review', { headers, data: { action: 'publish', id } })).status()).toBe(404);
  }
  for (const wrong of [{ lat: 91 }, { lat: '50' }, { tag: 'Casino' }, { title: '' }, { country: '' }]) expect((await a.request.post('/api/projects', { headers, data: { ...details, ...wrong } })).status(), JSON.stringify(wrong)).toBe(400);
  expect((await a.request.delete(`/api/projects/${id}`, { headers })).status()).toBe(200);
});

test('only the owner can suspend, and a suspended builder disappears', async ({ browser, baseURL }) => {
  const headers = { origin: baseURL! };
  const [builder, mod, owner] = [await browser.newContext({ baseURL }), await browser.newContext({ baseURL }), await browser.newContext({ baseURL })];
  const { name } = await signInAs(builder);
  await signInAs(mod, 'moderator');
  const boss = await signInAs(owner, 'owner');
  const act = (c: typeof mod, action: string, id: string) => c.request.post('/api/admin/review', { headers, data: { action, id } });
  expect((await act(mod, 'suspend', name!)).status()).toBe(403);
  expect((await act(owner, 'suspend', boss.name!)).status()).toBe(404);
  expect((await act(owner, 'suspend', name!)).status()).toBe(200);
  expect((await (await builder.request.get('/api/me')).json()).user).toBeNull();
});

test('deleting an account takes its places along', async ({ page, browser, baseURL }) => {
  await signInAs(page.context(), 'moderator');
  await fillIn(page, 'Short lived');
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByRole('heading', { name: 'It’s on the map.' })).toBeVisible();
  const [p] = (await (await page.request.get('/api/me/projects')).json()).projects;
  await page.request.delete('/api/me', { headers: { origin: baseURL! } });
  expect((await (await browser.newContext({ baseURL })).request.get(`/api/projects/${p.id}`)).status()).toBe(404);
});
