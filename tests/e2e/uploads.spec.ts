import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { zip } from '../unit/zip';
import { signInAs, sql } from './people';

const block = (page: Page) => page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
test.beforeEach(({ page }) => block(page));

async function fillIn(page: Page, title: string, worldPath: string) {
  await page.goto('/upload');
  await page.getByLabel('Which real place is it?').fill('Central Park');
  await page.getByRole('button', { name: /^Central Park/ }).click();
  await page.getByLabel('Project title').fill(title);
  await page.setInputFiles('input[accept*="image"]', ['tests/unit/shot.jpg', 'public/builds/beijing-1-1600.webp']);
  await expect(page.getByAltText('Screenshot 2')).toBeVisible();
  await page.getByLabel('Story').fill('Every path and pond, built over one winter.');
  await page.setInputFiles('input[accept*=".zip"]', worldPath);
  await page.getByRole('checkbox', { name: /my own Minecraft build/ }).check();
}

test('upload, review, publish, download, report and remove', async ({ page, browser, baseURL }, info) => {
  const title = `Central Park ${Date.now().toString(36)}`;
  const worldPath = info.outputPath('park.zip');
  writeFileSync(worldPath, zip([`Park/${randomUUID()}`, 'Park/level.dat', 'Park/region/r.0.0.mca']));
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
  const guest = await visitor.newPage();
  await block(guest);
  await guest.goto('/projects');
  await expect(guest.getByRole('link', { name: `Open ${title}` })).toBeVisible();
  await guest.goto('/place?name=Central+Park&lat=40.7829&lng=-73.9654');
  await expect(guest.getByRole('heading', { name: 'Built here' })).toBeVisible();
  await guest.getByRole('link', { name: `Open ${title}` }).click();
  await expect(guest.getByRole('heading', { level: 1, name: title })).toBeVisible();
  const [saved] = await Promise.all([guest.waitForEvent('download'), guest.getByRole('link', { name: /Download the world/ }).click()]);
  expect(saved.suggestedFilename()).toBe('park.zip');
  await guest.getByRole('button', { name: /^Like/ }).click();
  await expect(guest).toHaveURL('/join');

  const like = desk.getByRole('button', { name: /^Like/ });
  await desk.goto(`/project/${mine.id}`);
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await desk.reload();
  await expect(like).toHaveAttribute('aria-label', `Like ${title}, 1 so far`);
  /** The test helper can lock the local database file for a moment. */
  const steady = async (url: string) => { let r = await visitor.request.get(url); for (let i = 0; i < 2 && r.status() >= 500; i++) { await new Promise((ok) => setTimeout(ok, 400)); r = await visitor.request.get(url); } return r; };
  const picture = await steady(shown.images[0]);
  expect(picture.headers()['content-type']).toBe('image/jpeg');
  expect((await picture.body()).includes('SECRET')).toBe(false);
  const file = await steady(shown.world.url);
  expect(file.headers()['content-disposition']).toBe('attachment; filename="park.zip"');
  expect(file.headers()['content-type']).toBe('application/octet-stream');
  expect([...(await file.body()).subarray(0, 2)]).toEqual([0x50, 0x4b]);

  await guest.goto(`/project/${mine.id}`);
  await guest.getByRole('button', { name: 'Report this build' }).click();
  await guest.getByLabel('What is wrong?').selectOption('copyright');
  await guest.getByRole('button', { name: 'Send report' }).click();
  await expect(guest.getByText('Thank you. A person will look at it.')).toBeVisible();
  await desk.goto('/review');
  await desk.locator('.review .panel', { hasText: 'Report: copyright' }).filter({ hasText: title }).getByRole('button', { name: 'Remove the project' }).click();
  await desk.getByRole('button', { name: 'Yes, remove it' }).click();
  await expect.poll(async () => (await visitor.request.get(`/api/projects/${mine.id}`)).status()).toBe(404);
  expect((await visitor.request.get(shown.world.url)).status()).toBe(404);
  await page.goto('/join');
  await expect(page.locator('.places li', { hasText: title })).toContainText('Removed after a report: copyright.');
});

test('only real Minecraft files and screenshots get past the form', async ({ page }, info) => {
  await signInAs(page.context());
  const file = (name: string, data: Uint8Array | string) => { const p = info.outputPath(name); writeFileSync(p, data); return p; };
  await fillIn(page, 'Bad world', file('bad.zip', zip(['level.dat', 'region/r.0.0.mca', 'virus.exe'])));
  const problem = page.getByRole('alert');
  await expect(problem).toContainText('virus.exe');
  for (const [name, data, words] of [['photos.zip', zip(['a.png']), 'no Minecraft world'], ['luanti.zip', zip(['w/map.sqlite', 'w/world.mt']), 'no Minecraft world'], ['fake.schem', 'not a schematic', 'schematic']] as const) {
    await page.setInputFiles('input[accept*=".zip"]', file(name, data));
    await expect(problem, name).toContainText(words);
  }
  await page.setInputFiles('input[accept*="image"]', 'tests/unit/with-gps.jpg');
  await expect(problem).toContainText('photo from a camera');
  await page.setInputFiles('input[accept*="image"]', 'public/favicon.png');
  await expect(problem).toContainText('too small');
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(problem).toContainText('Add the world or schematic file');
  expect((await (await page.request.get('/api/me/projects')).json()).projects).toEqual([]);
  await expect(page.getByLabel('Project title')).toHaveValue('Bad world');
});

test('the server keeps the same rules when the form is skipped', async ({ browser, baseURL }) => {
  const headers = { origin: baseURL! };
  const c = await browser.newContext({ baseURL });
  await signInAs(c, 'owner');
  const details = { title: 'Half done', place: 'Prague', country: 'Czechia', lat: 50, lng: 14, tag: 'City', game: 'Minecraft Java', scale: '', story: '', ownBuild: true };
  for (const wrong of [{ ownBuild: false }, { ownBuild: undefined }, { game: 'Luanti' }, { game: 'Other voxel game' }]) expect((await c.request.post('/api/projects', { headers, data: { ...details, ...wrong } })).status(), JSON.stringify(wrong)).toBe(400);
  const { id } = await (await c.request.post('/api/projects', { headers, data: details })).json();
  const submit = () => c.request.post(`/api/projects/${id}/submit`, { headers });
  const world = (name: string, data: Uint8Array) => c.request.put(`/api/projects/${id}/world?name=${name}`, { headers: { ...headers, 'content-type': 'application/octet-stream' }, data: Buffer.from(data) });
  sql(`INSERT INTO images (id, project_id, width, height, bytes, created_at) VALUES ('${randomUUID()}', '${id}', 640, 480, 9, 1)`);
  expect((await submit()).status()).toBe(409); // pictures alone are not enough
  expect((await world('a.zip', zip(['a.png']))).status()).toBe(415);
  expect((await world('a.zip', zip(['w/map.sqlite', 'w/world.mt']))).status()).toBe(415);
  // Even a row that was published by mistake stays hidden without its download.
  sql(`UPDATE projects SET status = 'published', published_at = datetime('now') WHERE id = '${id}'`);
  const guest = await browser.newContext({ baseURL });
  expect((await guest.request.get(`/api/projects/${id}`)).status()).toBe(404);
  sql(`UPDATE projects SET status = 'draft' WHERE id = '${id}'`);
  expect((await world('a.zip', zip(['w/level.dat', 'w/region/r.0.0.mca']))).status()).toBe(201);
  expect((await submit()).status()).toBe(200);
  expect((await guest.request.get(`/api/projects/${id}`)).status()).toBe(200);
  await c.request.delete(`/api/projects/${id}`, { headers });
});

test('people cannot touch what is not theirs', async ({ browser, baseURL }) => {
  const headers = { origin: baseURL! };
  const details = { title: 'Mine', place: 'Prague', country: 'Czechia', lat: 50, lng: 14, tag: 'City', game: 'Minecraft Java', scale: '', story: '', ownBuild: true };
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

test('deleting an account takes its places along', async ({ page, browser, baseURL }, info) => {
  const world = info.outputPath('w.zip');
  writeFileSync(world, zip(['level.dat', 'region/r.0.0.mca']));
  await signInAs(page.context(), 'owner');
  await fillIn(page, 'Short lived', world);
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByRole('heading', { name: 'It’s on the map.' })).toBeVisible();
  const [p] = (await (await page.request.get('/api/me/projects')).json()).projects;
  await page.request.delete('/api/me', { headers: { origin: baseURL! } });
  expect((await (await browser.newContext({ baseURL })).request.get(`/api/projects/${p.id}`)).status()).toBe(404);
});

test('the area search is exact, also across the date line', async ({ browser, baseURL }) => {
  const headers = { origin: baseURL! };
  const c = await browser.newContext({ baseURL });
  await signInAs(c, 'owner');
  const make = async (title: string, lng: number) => {
    const { id } = await (await c.request.post('/api/projects', { headers, data: { title, place: title, country: 'Fiji', lat: -16.8, lng, tag: 'Nature', game: 'Minecraft Bedrock', scale: '', story: '', ownBuild: true } })).json();
    sql(`INSERT INTO images (id, project_id, width, height, bytes, created_at) VALUES ('${randomUUID()}', '${id}', 640, 480, 9, 1); INSERT INTO worlds (project_id, id, name, bytes) VALUES ('${id}', '${randomUUID()}', 'w.zip', 9)`);
    expect((await c.request.post(`/api/projects/${id}/submit`, { headers })).status()).toBe(200);
    return id;
  };
  const [near, far] = [await make('Taveuni', -179.95), await make('Nadi', 177.4)];
  const ids = (await (await c.request.get('/api/projects?near=-16.8,179.95')).json()).projects.map((p: { id: string }) => p.id);
  expect(ids).toContain(near);
  expect(ids).not.toContain(far);
  expect((await c.request.get('/api/projects?near=abc')).status()).toBe(400);
  for (const id of [near, far]) await c.request.delete(`/api/projects/${id}`, { headers });
});

test('a builder page shows the profile and only published places', async ({ page, browser, baseURL }) => {
  const { name } = await signInAs(page.context());
  await page.request.put('/api/me', { headers: { origin: baseURL! }, data: { name, bio: 'Bridges and boats.', location: 'Haifa', color: '#123456' } });
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  await visitor.goto(`/builder/${encodeURIComponent(name!)}`);
  await expect(visitor.getByText('Bridges and boats.')).toBeVisible();
  await expect(visitor.getByText('No places yet.')).toBeVisible();
});
