import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { request as raw } from 'node:http';
import { expect, test, type APIRequestContext, type APIResponse, type BrowserContext } from '@playwright/test';
import { zip } from '../unit/zip';
import { signInAs, sql } from './people';
import { next } from './wizard';

test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });
const photo = readFileSync('tests/unit/shot.jpg');
/** The same picture with other numbers inside, so it does not count as a copy. */
const fresh = () => { const b = Buffer.from(photo); const at = b.indexOf(Buffer.from([0xff, 0xdb])) + 5; for (let i = 30; i < 60; i++) b[at + i] = 1 + Math.floor(Math.random() * 250); return b; };
const WORLD = zip(['Park/level.dat', 'Park/region/r.0.0.mca']);
const details = { title: 'Old Town', place: 'Prague', country: 'Czechia', lat: 50.1, lng: 14.4, tag: 'City', game: 'Minecraft Java', scale: '1:1', story: 'Before', ownBuild: true };

/** The helper that writes sessions shares one local file with the site and can lock it for a moment. A real error fails three times. */
const steady = async (send: () => Promise<APIResponse>) => { let res = await send(); for (let i = 0; i < 2 && res.status() === 500; i++) { await new Promise((r) => setTimeout(r, 400)); res = await send(); } return res; };
const calls = (request: APIRequestContext, origin: string) => {
  const bytes = (type: string) => ({ origin, 'content-type': type });
  return {
    start: async (more = {}) => (await (await steady(() => request.post('/api/projects', { headers: { origin }, data: { ...details, ...more } }))).json()).id as string,
    image: (id: string, data = fresh()) => steady(() => request.post(`/api/projects/${id}/images`, { headers: bytes('image/jpeg'), data })),
    world: (id: string, data: Uint8Array = WORLD) => steady(() => request.put(`/api/projects/${id}/world?name=park.zip`, { headers: bytes('application/octet-stream'), data: Buffer.from(data) })),
    submit: (id: string) => steady(() => request.post(`/api/projects/${id}/submit`, { headers: { origin } })),
    review: (action: string, id: string, note = '') => steady(() => request.post('/api/admin/review', { headers: { origin }, data: { action, id, note } })),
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
  await next(page);
  await page.getByRole('button', { name: 'Remove screenshot 1' }).click();
  await page.getByLabel('Add screenshots from Minecraft').setInputFiles('public/builds/beijing-1-1600.webp');
  await expect(page.getByAltText('Screenshot 2')).toBeVisible();
  await next(page);
  await expect(page.locator('.chosen')).toContainText('park.zip');
  await next(page);
  await expect(page.getByLabel('Name of your build')).toHaveValue(before.title);
  await page.getByLabel('Story').fill('After');
  await next(page);
  await page.getByRole('checkbox', { name: /my own Minecraft build/ }).check();
  await page.screenshot({ path: info.outputPath('edit.png'), fullPage: true });
  await page.getByRole('button', { name: 'Send it again' }).click();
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
  expect(shown.flags).toContain(`The very same file is already here: First ${run}. Ask who built it before you publish.`);
  expect(shown.sha256).toMatch(/^[0-9a-f]{64}$/);
  expect(shown.history).toMatchObject({ published: 0, strikes: 0, trusted: false });
  expect(messages).toEqual([]);
  const desk = await mod.newPage();
  await desk.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await desk.goto('/review');
  await expect(desk.locator('.review .panel', { hasText: `Copy ${run}` }).getByText(`already here: First ${run}`)).toBeVisible();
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
  await page.locator('.notice').getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Nobody has built Central Park here yet.' })).toBeVisible();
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

test('a visitor needs no account to look around, search and download', async ({ browser, baseURL }) => {
  const visitor = await browser.newContext({ baseURL });
  const page = await visitor.newPage();
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await page.route('**/api/geocode?**', (r) => r.fulfill({ json: { results: [{ name: 'Prague', displayName: 'Prague, Czechia', lat: 50.0874, lng: 14.4212 }] } }));
  await page.goto('/projects');
  await page.getByRole('link', { name: 'Open Shenzhen Middle School' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Shenzhen Middle School' })).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: /Download the world/ }).click()]);
  expect(file.suggestedFilename()).toBe('shenzhen-middle-school.zip');
  await page.goto('/map');
  await page.getByLabel('Search a real place').fill('Prague');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.locator('.place-results').getByRole('button', { name: /^Prague/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Prague' })).toBeVisible();
  for (const path of ['/builder/FORMS%20team', '/rules', '/about']) { await page.goto(path); await expect(page.locator('main h1')).toBeVisible(); }
  expect(await visitor.cookies()).toEqual([]);
  // Taking part is what needs the one tap.
  for (const [method, path, data] of [['post', 'projects', details], ['post', 'claims', { place: 'Prague', lat: 50, lng: 14 }], ['post', 'projects/shenzhen-middle-school/comments', { note: 'Hello there' }]] as const) expect((await visitor.request[method](`/api/${path}`, { headers: { origin: baseURL! }, data })).status(), path).toBe(401);
});

test('trust: three approved builds, then clean ones appear at once, and a removal ends it', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const [ctx, team] = [await browser.newContext({ baseURL }), await browser.newContext({ baseURL })];
  const { id: user } = await signInAs(ctx);
  await signInAs(team, 'owner');
  const [b, o] = [calls(ctx.request, baseURL!), calls(team.request, baseURL!)];
  const file = () => zip([randomUUID(), 'w/level.dat', 'w/region/r.0.0.mca']);
  const make = async (more = {}, world = file(), picture?: Buffer) => {
    const id = await b.start({ title: `Prague ${randomUUID().slice(0, 6)}`, place: 'Prague', lat: 50.0874, lng: 14.4212, osm: 'relation/435514', ...more });
    expect((await b.image(id, picture)).status()).toBe(201);
    expect((await b.world(id, world)).status()).toBe(201);
    return { id, ...(await (await b.submit(id)).json()) } as { id: string; status: string };
  };
  const shared = file();
  for (let i = 0; i < 3; i++) {
    const p = await make({}, i ? undefined : shared);
    expect(p.status, `upload ${i + 1} waits`).toBe('pending');
    expect((await o.review('publish', p.id)).status()).toBe(200);
  }
  const fourth = await make();
  expect(fourth.status).toBe('published');
  // Anything unusual still waits for a person, trusted or not.
  expect((await make({ osm: undefined })).status, 'typed coordinates').toBe('pending');
  expect((await make({ story: 'More at www.spam.example' })).status, 'a link').toBe('pending');
  expect((await make({}, shared)).status, 'a file that is already here').toBe('pending');
  const queue = await o.get('/api/admin/queue');
  expect(queue.alone.map((p: { id: string }) => p.id)).toContain(fourth.id);
  const shown = (await o.get(`/api/builders/${encodeURIComponent((await b.get('/api/me')).user.name)}`)).builder;
  expect(shown).toMatchObject({ trusted: true, places: 4 });
  expect(shown.id).toBeUndefined();

  expect((await o.review('remove', fourth.id, 'Not a real place.')).status()).toBe(200);
  await ctx.request.delete(`/api/projects/${fourth.id}`, { headers: { origin: baseURL! } }); // deleting it does not clean the record
  sql(`DELETE FROM projects WHERE user_id = '${user}' AND status = 'pending'`);
  expect((await make()).status, 'after a removal').toBe('pending');
  await o.review('forgive', (await b.get('/api/me')).user.name);
  sql(`DELETE FROM projects WHERE user_id = '${user}' AND status = 'pending'`);
  expect((await make()).status).toBe('published');
  sql(`DELETE FROM users WHERE id = '${user}'`);
});

test('a pin that is somewhere else is refused, and the country comes from the map', async ({ context, baseURL }) => {
  await signInAs(context);
  const post = (data: object) => context.request.post('/api/projects', { headers: { origin: baseURL! }, data: { ...details, ...data } });
  const wrong = await post({ osm: 'relation/435514', lat: 32, lng: 34 });
  expect(wrong.status()).toBe(400);
  expect((await wrong.json()).error).toContain('does not stand at Prague');
  // A private home or a school keeps only its area, whoever asks.
  const home = (await (await post({ area: true, lat: 50.08741, lng: 14.42128 })).json()).id;
  expect((await (await context.request.get(`/api/projects/${home}`)).json()).project).toMatchObject({ lat: 50.09, lng: 14.42 });
  const { id } = await (await post({ country: 'Atlantis' })).json();
  expect((await (await context.request.get(`/api/projects/${id}`)).json()).project.country).toBe('Czechia');
  expect((await context.request.post(`/api/projects/${id}/images`, { headers: { origin: baseURL!, 'content-type': 'image/jpeg' }, data: readFileSync('tests/unit/with-gps.jpg') })).status()).toBe(415);
});

test('claiming a place, letting it go, and what others see', async ({ page, context, browser, baseURL }, info) => {
  const { name, id: user } = await signInAs(context);
  const path = `/place?name=Prague&full=Prague,+Czechia&lat=50.0874&lng=14.4212&country=Czechia&osm=relation/435514`;
  const guest = await (await browser.newContext({ baseURL })).newPage();
  await guest.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await guest.goto(path);
  await expect(guest.getByRole('link', { name: 'Sign in to claim it' })).toHaveAttribute('href', /^\/api\/auth\/google\?back=%2Fplace/);
  await page.goto(path);
  await page.getByRole('button', { name: 'Claim this place' }).click();
  await expect(page.getByText('You are building this.')).toBeVisible();
  await page.screenshot({ path: info.outputPath('claim.png') });
  await guest.reload();
  await expect(guest.locator('.claims').getByRole('link', { name: name! })).toBeVisible();
  await page.goto('/join');
  await expect(page.getByRole('heading', { name: 'Places you claimed' })).toBeVisible();

  const claim = (data: object) => context.request.post('/api/claims', { headers: { origin: baseURL! }, data: { place: 'Prague', country: 'Czechia', lat: 50.0874, lng: 14.4212, osm: 'relation/435514', ...data } });
  expect((await claim({})).status(), 'twice').toBe(409);
  expect((await claim({ place: 'Buy my coins' })).status(), 'a made-up name').toBe(400);
  expect((await claim({ lat: 10 })).status(), 'another spot').toBe(400);
  expect((await claim({ place: 'Central Park', lat: 40.7829, lng: -73.9654, osm: undefined })).status()).toBe(201);
  expect((await claim({ place: 'Eiffel Tower', lat: 48.8584, lng: 2.2945, osm: undefined })).status()).toBe(201);
  expect((await claim({ place: 'Big Ben', lat: 51.5007, lng: -0.1246, osm: undefined })).status(), 'a fourth').toBe(409);

  await page.goto(path);
  await page.getByRole('button', { name: 'Let it go' }).click();
  await expect(page.getByRole('button', { name: 'Claim this place' })).toBeVisible();
  sql(`DELETE FROM users WHERE id = '${user}'`);
});

test('comments: the first waits, links and rude words never get in, three reports hide one', async ({ page, context, browser, baseURL }) => {
  const project = 'sofia-applied-arts';
  const { id: user, name } = await signInAs(context);
  const team = await browser.newContext({ baseURL });
  await signInAs(team, 'owner');
  const words = `Lovely stairs ${randomUUID().slice(0, 8)}`;
  await page.goto(`/project/${project}`);
  const box = page.getByLabel('Say something to the builder');
  for (const [bad, said] of [['Get coins at www.spam.example', 'Links'], ['this is fucking bad', 'rude words']]) {
    await box.fill(bad);
    await page.getByRole('button', { name: 'Send comment' }).click();
    await expect(page.locator('.comments').getByRole('alert')).toContainText(said);
  }
  await box.fill(words);
  await page.getByRole('button', { name: 'Send comment' }).click();
  await expect(page.getByText('Only you can see this until a person has looked at it.')).toBeVisible();
  const guest = await (await browser.newContext({ baseURL })).newPage();
  await guest.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await guest.goto(`/project/${project}`);
  await expect(guest.getByText('To write, sign in with one tap.')).toBeVisible();
  await expect(guest.getByText(words)).toHaveCount(0);

  const desk = await team.newPage();
  await desk.goto('/review');
  await desk.locator('.said', { hasText: words }).getByRole('button', { name: 'Show it' }).click();
  await expect(desk.locator('.said', { hasText: words })).toHaveCount(0);
  await guest.reload();
  await expect(guest.getByText(words)).toBeVisible();
  const post = (note: string) => context.request.post(`/api/projects/${project}/comments`, { headers: { origin: baseURL! }, data: { note } });
  expect((await post(words)).status(), 'the same again').toBe(409);
  expect(await (await post(`${words} and the roof`)).json()).toEqual({ status: 'visible' });
  expect((await context.request.post('/api/projects/not-there/comments', { headers: { origin: baseURL! }, data: { note: 'Hello' } })).status()).toBe(404);

  await guest.getByRole('button', { name: `Report the comment by ${name}` }).last().click();
  await expect(guest.getByText('Thank you. A person will look at it.')).toBeVisible();
  sql(`UPDATE comments SET reports = 2, status = 'visible' WHERE note = '${words}'; DELETE FROM rate_limits WHERE key LIKE 'comment-report%'`);
  await guest.reload();
  await guest.getByRole('button', { name: `Report the comment by ${name}` }).last().click();
  await expect(guest.getByText('Thank you. A person will look at it.')).toBeVisible();
  await guest.reload();
  await expect(guest.getByText(words, { exact: true })).toHaveCount(0);
  sql(`DELETE FROM users WHERE id = '${user}'`);
});
