import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { request as raw } from 'node:http';
import { expect, test, type APIRequestContext, type BrowserContext } from '@playwright/test';
import { zip } from '../unit/zip';
import { signInAs, sql } from './people';

test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });
const photo = readFileSync('tests/unit/with-gps.jpg');
const WORLD = zip(['Park/level.dat', 'Park/region/r.0.0.mca']);
const details = { title: 'Old Town', place: 'Prague', country: 'Czechia', lat: 50.1, lng: 14.4, tag: 'City', game: 'Minecraft Java', scale: '1:1', story: 'Before', ownBuild: true };

const calls = (request: APIRequestContext, origin: string) => {
  const bytes = (type: string) => ({ origin, 'content-type': type });
  return {
    start: async (more = {}) => (await (await request.post('/api/projects', { headers: { origin }, data: { ...details, ...more } })).json()).id as string,
    image: (id: string) => request.post(`/api/projects/${id}/images`, { headers: bytes('image/jpeg'), data: photo }),
    world: (id: string, data: Uint8Array = WORLD) => request.put(`/api/projects/${id}/world?name=park.zip`, { headers: bytes('application/octet-stream'), data: Buffer.from(data) }),
    submit: (id: string) => request.post(`/api/projects/${id}/submit`, { headers: { origin } }),
    review: (action: string, id: string, note = '') => request.post('/api/admin/review', { headers: { origin }, data: { action, id, note } }),
    get: async (path: string) => (await request.get(path)).json(),
  };
};
/** Starts an upload, waits in the middle, and finishes it when told. */
async function slowUpload(context: BrowserContext, baseURL: string, path: string, method: string, body: Buffer) {
  const cookie = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
  let finish!: () => void;
  const status = new Promise<number>((ok, no) => {
    const req = raw(new URL(path, baseURL), { method, headers: { cookie, origin: baseURL, 'content-type': 'application/octet-stream', 'content-length': body.length } }, (res) => { res.resume(); ok(res.statusCode!); });
    req.on('error', no);
    req.write(body.subarray(0, 50));
    finish = () => req.end(body.subarray(50));
  });
  await new Promise((r) => setTimeout(r, 1200));
  return { status, finish };
}

test('nothing can be slipped into a project after it was sent for review', async ({ context, baseURL }) => {
  await signInAs(context);
  const me = calls(context.request, baseURL!);
  const id = await me.start();
  expect((await me.image(id)).status()).toBe(201);
  expect((await me.world(id)).status()).toBe(201);
  const late = [
    await slowUpload(context, baseURL!, `/api/projects/${id}/images`, 'POST', photo),
    await slowUpload(context, baseURL!, `/api/projects/${id}/world?name=other.zip`, 'PUT', Buffer.from(zip(['x/level.dat', 'x/region/r.1.1.mca']))),
  ];
  expect((await me.submit(id)).status()).toBe(200);
  late.forEach((l) => l.finish());
  for (const l of late) expect(await l.status).toBeGreaterThanOrEqual(400);
  const { project } = await me.get(`/api/projects/${id}`);
  expect(project).toMatchObject({ status: 'pending', world: { name: 'park.zip' } });
  expect(project.images).toHaveLength(1);
});

test('a place that needs changes can be changed and sent again', async ({ page, context, browser, baseURL }, info) => {
  await signInAs(context);
  const me = calls(context.request, baseURL!);
  const id = await me.start({ title: `Fix me ${Date.now().toString(36)}` });
  await me.image(id); await me.image(id); await me.world(id); await me.submit(id);
  const mod = await browser.newContext({ baseURL });
  await signInAs(mod, 'moderator');
  expect((await calls(mod.request, baseURL!).review('reject', id, 'Please add a picture from the street.')).status()).toBe(200);

  const before = (await me.get(`/api/projects/${id}`)).project;
  await page.goto('/join');
  await page.getByRole('link', { name: /^Change Fix me/ }).click();
  await expect(page.getByText('Please add a picture from the street.')).toBeVisible();
  await expect(page.getByLabel('Project title')).toHaveValue(before.title);
  await page.getByRole('button', { name: 'Remove screenshot 1' }).click();
  await page.setInputFiles('input[accept*="image"]', 'public/builds/beijing-1-1600.webp');
  await expect(page.getByAltText('Screenshot 2')).toBeVisible();
  await page.getByLabel('Story').fill('After');
  await page.getByRole('checkbox').check();
  await page.screenshot({ path: info.outputPath('edit.png'), fullPage: true });
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByRole('heading', { name: 'Your place is in review.' })).toBeVisible();

  const after = (await me.get(`/api/projects/${id}`)).project;
  expect(after).toMatchObject({ status: 'pending', story: 'After', world: { url: before.world.url } });
  expect(after.note).toBeUndefined();
  expect(after.images).toHaveLength(2);
  expect(after.images[0]).toBe(before.images[1]);
  expect((await context.request.get(before.images[0])).status()).toBe(404);
  // Once it waits for review it is closed again, and never open to others.
  const change = (c: BrowserContext) => c.request.put(`/api/projects/${id}`, { headers: { origin: baseURL! }, data: { ...details, keep: [] } });
  expect((await change(context)).status()).toBe(409);
  expect((await change(mod)).status()).toBe(409);
});

test('a moderator cannot approve their own work, and sees when a file is already here', async ({ browser, baseURL }) => {
  const [mod, other] = [await browser.newContext({ baseURL }), await browser.newContext({ baseURL })];
  await signInAs(mod, 'moderator');
  await signInAs(other);
  const [m, o] = [calls(mod.request, baseURL!), calls(other.request, baseURL!)];
  const file = zip([`${randomUUID()}/level.dat`, 'w/region/r.0.0.mca']);
  const run = randomUUID().slice(0, 8);
  const first = await m.start({ title: `First ${run}` });
  await m.image(first); await m.world(first, file);
  expect(await (await m.submit(first)).json()).toEqual({ status: 'pending' });
  expect((await m.review('publish', first)).status()).toBe(409);
  const copy = await o.start({ title: `Copy ${run}` });
  await o.image(copy); await o.world(copy, file); await o.submit(copy);
  const { pending, messages } = await m.get('/api/admin/queue');
  const shown = pending.find((p: { id: string }) => p.id === copy);
  expect(shown.check.same).toBe(`First ${run}`);
  expect(shown.check.sha256).toMatch(/^[0-9a-f]{64}$/);
  expect(messages).toEqual([]);
  const desk = await mod.newPage();
  await desk.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await desk.goto('/review');
  await expect(desk.locator('.review .panel', { hasText: `Copy ${run}` }).getByText(`already here from someone else: First ${run}`)).toBeVisible();
  await expect(desk.getByRole('link', { name: /^Me ?\d+ waiting for review/ })).toBeVisible();
});

test('a private message reaches the owner and nobody else', async ({ page, browser, baseURL }) => {
  sql("DELETE FROM rate_limits WHERE key LIKE 'contact%'");
  const words = `My build was removed by mistake ${randomUUID()}`;
  await page.goto('/contact');
  await page.getByLabel('What is it about?').selectOption('copyright');
  await page.getByLabel('Your message').fill(words);
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Your message arrived.')).toBeVisible();
  const [mod, owner] = [await browser.newContext({ baseURL }), await browser.newContext({ baseURL })];
  await signInAs(mod, 'moderator');
  await signInAs(owner, 'owner');
  expect((await calls(mod.request, baseURL!).get('/api/admin/queue')).messages).toEqual([]);
  const { messages } = await calls(owner.request, baseURL!).get('/api/admin/queue');
  const { id } = messages.find((m: { note: string }) => m.note === words);
  expect((await calls(mod.request, baseURL!).review('close-message', id)).status()).toBe(403);
  const desk = await owner.newPage();
  await desk.goto('/review');
  await desk.locator('.review .panel', { hasText: words }).getByRole('button', { name: 'Done' }).click();
  await expect(desk.getByText(words)).toHaveCount(0);
});

test('the owner manages people from the review page', async ({ page, browser, baseURL }) => {
  await signInAs(page.context(), 'owner');
  const other = await browser.newContext({ baseURL });
  const { name } = await signInAs(other);
  await page.goto('/review');
  const doIt = async (what: string) => { await page.getByLabel('Builder name').fill(name!.toUpperCase()); await page.getByLabel('What to do').selectOption({ label: what }); await page.getByRole('button', { name: 'Do it' }).click(); };
  await doIt('Make a moderator');
  await expect(page.getByText('can now review uploads and reports.')).toBeVisible();
  expect((await other.request.get('/api/admin/queue')).status()).toBe(200);
  await doIt('Suspend');
  await expect(page.getByText('their places are hidden.')).toBeVisible();
  expect((await other.request.get('/api/admin/queue')).status()).toBe(404);
});

test('a builder can take their data along and sign out everywhere', async ({ page, browser, baseURL }) => {
  const { id, name } = await signInAs(page.context());
  const again = await browser.newContext({ baseURL });
  const token = randomUUID();
  const hash = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))).toString('base64url');
  sql(`INSERT INTO sessions VALUES ('${hash}', '${id}', ${Date.now()}, ${Date.now() + 3_600_000})`);
  await again.addCookies([{ name: '__Host-session', value: token, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }]);
  await calls(page.request, baseURL!).start({ title: 'In my export' });
  await page.goto('/join');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download my data' }).click()]);
  const text = readFileSync((await file.path())!, 'utf8');
  expect(JSON.parse(text)).toMatchObject({ account: { name }, projects: [{ title: 'In my export' }], sessions: [{}, {}] });
  expect(text).not.toContain(hash);
  expect((await (await again.request.get('/api/me')).json()).user.name).toBe(name);
  await page.getByRole('button', { name: 'Sign out on all devices' }).click();
  await expect(page).toHaveURL('/');
  expect((await (await again.request.get('/api/me')).json()).user).toBeNull();
});

test('a place is only called open when we really looked', async ({ page }) => {
  await page.route('**/api/projects?near=*', (r) => r.fulfill({ status: 500, json: { error: 'x' } }));
  await page.goto('/place?name=Central+Park&lat=40.7829&lng=-73.9654');
  await expect(page.getByText('We could not check whether Central Park is built.')).toBeVisible();
  await expect(page.getByText('Nobody has built')).toHaveCount(0);
  await page.unroute('**/api/projects?near=*');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Nobody has built Central Park yet.' })).toBeVisible();
});

test('a builder page opens in any spelling, and says so when there is no such builder', async ({ page, context, browser, baseURL }) => {
  const { name } = await signInAs(context, 'owner');
  const me = calls(context.request, baseURL!);
  const id = await me.start({ title: 'Spelled out' });
  await me.image(id); await me.world(id); await me.submit(id);
  const guest = await (await browser.newContext({ baseURL })).newPage();
  await guest.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await guest.goto(`/builder/${encodeURIComponent(name!.toUpperCase())}`);
  await expect(guest.getByRole('heading', { level: 1, name: name! })).toBeVisible();
  await expect(guest.getByRole('link', { name: 'Open Spelled out' })).toBeVisible();
  await page.goto('/builder/nobody-here');
  await expect(page.getByRole('heading', { name: 'No builder has that name.' })).toBeVisible();
  await context.request.delete(`/api/projects/${id}`, { headers: { origin: baseURL! } });
});

test('search engines and pages without scripts get the facts, and nothing can break out of them', async ({ context, request, browser, baseURL }) => {
  await signInAs(context, 'owner');
  const me = calls(context.request, baseURL!);
  const id = await me.start({ title: 'Evil </script><img src=x onerror=alert(1)>', story: '"><script>alert(2)</script>' });
  await me.image(id); await me.world(id); await me.submit(id);
  const html = await (await request.get(`/project/${id}`)).text();
  for (const javaScriptEnabled of [true, false]) {
    const guest = await (await browser.newContext({ baseURL, javaScriptEnabled })).newPage();
    let popups = 0;
    guest.on('dialog', (d) => { popups++; void d.dismiss(); });
    await guest.route('https://tile.openstreetmap.org/**', (r) => r.abort());
    await guest.goto(`/project/${id}`);
    await expect(guest.getByRole('heading', { level: 1, name: /^Evil/ })).toBeVisible();
    await expect(guest.locator('img[src="x"]')).toHaveCount(0);
    expect(popups).toBe(0);
  }
  const data = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
  expect(data.at(-1)).toMatchObject({ '@type': 'CreativeWork', name: 'Evil </script><img src=x onerror=alert(1)>', contentLocation: { geo: { latitude: 50.1 } } });
  await context.request.delete(`/api/projects/${id}`, { headers: { origin: baseURL! } });
  const seed = await (await request.get('/project/shenzhen-middle-school')).text();
  expect(seed).toContain('Download shenzhen-middle-school.zip</a>');
  expect(seed).toContain('og:image" content="' + baseURL + '/builds/shenzhen-middle-school.jpg');
});

test('every kind of page and answer carries the protective headers', async ({ request }) => {
  for (const path of ['/', '/projects', '/project/shenzhen-middle-school', '/contact', '/not-there', '/api/projects', '/api/health', '/api/nothing', '/worlds/sofia-applied-arts.schem']) {
    const h = (await request.get(path)).headers();
    expect(h, path).toMatchObject({ 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' });
    expect(h['content-security-policy'], path).toContain("frame-ancestors 'none'");
    expect(h['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
  }
  expect(await (await request.get('/api/health')).json()).toMatchObject({ ok: true, database: true, files: true });
  expect(await (await request.get('/.well-known/security.txt')).text()).toContain('/contact');
});

test('a request that is far too large is cut off', async ({ context, baseURL }) => {
  await signInAs(context);
  expect((await context.request.post('/api/projects', { headers: { origin: baseURL! }, data: { ...details, story: 'x'.repeat(200_000) } })).status()).toBe(400);
});
