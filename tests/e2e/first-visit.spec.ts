import { expect, test, type Page } from '@playwright/test';
import { contrast, paintedBehind } from './pixels';

// What a first-time visitor finds. One test for each point of the audit of 27 December 2026.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const PARK = '/place?name=Central+Park&full=Central+Park,+New+York,+United+States&lat=40.7829&lng=-73.9654&country=United+States';
/** The live site today: accounts are closed. */
const closed = (page: Page) => page.route('**/api/me', (r) => r.fulfill({ json: { user: null, signIn: false, uploads: true, maxWorldMb: 20 } }));
test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
  await closed(page);
});
const inside = async (page: Page, pin: string) => {
  const a = (await page.locator(pin).first().boundingBox())!;
  const m = (await page.locator('.map').boundingBox())!;
  return { dx: a.x + a.width / 2 - (m.x + m.width / 2), dy: a.y + a.height - (m.y + m.height / 2) };
};

test('1: nothing promises uploads or accounts while they are closed', async ({ page }) => {
  for (const path of ['/', '/projects', '/map', PARK, '/project/shenzhen-middle-school', '/upload', '/join', '/guide', '/guide?for=builders', '/about', '/rules', '/privacy', '/terms', '/copyright', '/credits', '/contact']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
    for (const words of ['Upload a build', 'Upload your place', 'Become a builder', 'Create my profile', 'Claim this place', /walk in\b/]) await expect(page.getByText(words), `${path}: ${words}`).toHaveCount(0);
  }
  await page.goto('/');
  await expect(page.locator('.hero').getByText('Early beta')).toBeVisible();
  await expect(page.locator('.hero').getByText('Uploads open soon')).toBeVisible();
  await page.goto('/join');
  await expect(page.getByRole('heading', { name: 'Not open yet' })).toBeVisible();
  await expect(page.locator('main input, main textarea')).toHaveCount(0);
  await page.goto('/upload');
  await expect(page.getByText('Nothing is sent or published yet.')).toBeVisible();
});

test('2: on a phone the header is one row, and the way in is on the first screen', async ({ page }) => {
  for (const [width, height] of [[320, 568], [390, 664]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    expect((await page.locator('.site-header').boundingBox())!.height).toBeLessThanOrEqual(64);
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    const b = (await page.getByRole('link', { name: 'Find a real place…' }).boundingBox())!;
    expect(b.y + b.height, `at ${width}`).toBeLessThanOrEqual(height * 0.75);
  }
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.click();
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link')).toHaveCount(6);
  await expect(nav.getByRole('link', { name: 'Upload soon' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await nav.getByRole('link', { name: 'Map' }).click();
  await expect(page).toHaveURL('/map');
  await expect(nav).toBeHidden();
});

test('2: on a phone nothing see-through or dark lies behind the hero or the next heading', async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const heading = page.getByRole('heading', { name: 'Places into Worlds.' });
  const hero = (await page.locator('.hero').boundingBox())!;
  expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(hero.y + hero.height);
  for (const s of ['.grid-lines', '.ground-shadow', '.hero .sun']) await expect(page.locator(s)).toBeHidden();
  // The floating picture has no transparent parts, so there is nothing a browser could fill with black.
  const see = await page.locator('.island').evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) clear++;
    return { clear, corner: [...d.slice(0, 3)] };
  });
  expect(see.clear).toBe(0);
  see.corner.forEach((v, i) => expect(Math.abs(v - [247, 246, 236][i])).toBeLessThanOrEqual(1));
  await heading.scrollIntoViewIfNeeded();
  expect(contrast([23, 61, 42], await paintedBehind(browser, heading))).toBeGreaterThan(9);
  // The card in front is complete.
  const card = page.locator('.slide.front');
  await card.scrollIntoViewIfNeeded();
  const b = (await card.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(390);
});

test('3: the place in the address stands in the middle of the map, with a pin and its coordinates', async ({ page }) => {
  for (const [path, name, spot] of [[PARK, 'Central Park', '40.7829, -73.9654'], ['/place?name=Sydney+Opera+House&lat=-33.8568&lng=151.2153', 'Sydney Opera House', '-33.8568, 151.2153'], ['/place?name=Suva&lat=-18.1416&lng=178.4419', 'Suva', '-18.1416, 178.4419']]) {
    await page.goto(path);
    await expect(page.locator('.map-pin.open')).toHaveCount(1);
    const { dx, dy } = await inside(page, '.map-pin.open');
    expect(Math.abs(dx), `${name} sideways`).toBeLessThan(12);
    expect(Math.abs(dy), `${name} up and down`).toBeLessThan(24);
    await expect(page.getByRole('application', { name: `Map around ${name}` })).toBeVisible();
    await expect(page.locator('.map-frame figcaption')).toContainText(spot);
  }
  // The tiles asked for are the ones over Manhattan, not over Brooklyn.
  const tiles: string[] = [];
  page.on('request', (r) => { if (r.url().includes('tile.openstreetmap')) tiles.push(new URL(r.url()).pathname); });
  await page.goto(PARK);
  await expect.poll(() => tiles).toContain('/13/2412/3078.png');
});

test('3: a finger scrolls the page and never pushes the place out of the map', async ({ page, isMobile, browserName }) => {
  test.skip(!isMobile || browserName !== 'chromium', 'real touch events, Chrome on a phone');
  await page.goto(PARK);
  await expect(page.locator('.map-pin.open')).toBeVisible();
  await page.locator('.map').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const before = await inside(page, '.map-pin.open');
  const from = await page.evaluate(() => scrollY);
  const cdp = await page.context().newCDPSession(page);
  const m = (await page.locator('.map').boundingBox())!;
  const y = m.y + m.height * 0.8;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y }] });
  for (let d = 15; d <= 210; d += 15) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: y - d }] }); await page.waitForTimeout(12); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(from + 80);
  const after = await inside(page, '.map-pin.open');
  expect(Math.abs(after.dy - before.dy)).toBeLessThan(3);
});

test('3: whoever moves the map away gets a way back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'with a mouse');
  await page.goto(PARK);
  await expect(page.locator('.map-pin.open')).toBeVisible();
  await page.locator('.map').scrollIntoViewIfNeeded();
  const m = (await page.locator('.map').boundingBox())!;
  await page.mouse.move(m.x + 300, m.y + 350); await page.mouse.down(); await page.mouse.move(m.x + 300, m.y + 20, { steps: 6 }); await page.mouse.up();
  await page.getByRole('button', { name: 'Back to Central Park' }).click();
  expect(Math.abs((await inside(page, '.map-pin.open')).dy)).toBeLessThan(24);
  await expect(page.getByRole('button', { name: 'Back to Central Park' })).toHaveCount(0);
});

test('3: when the map pictures fail, words take over', async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await page.goto(PARK);
  const said = page.locator('.map-missing');
  await expect(said).toContainText('Central Park is at 40.7829, -73.9654.', { timeout: 12_000 });
  await expect(said.getByRole('link', { name: 'Open on OpenStreetMap' })).toHaveAttribute('href', /mlat=40\.7829&mlon=-73\.9654/);
  await page.unroute('https://tile.openstreetmap.org/**');
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
  await said.getByRole('button', { name: 'Try again' }).click();
  await expect(said).toHaveCount(0);
  await expect(page.locator('.map-pin.open')).toBeVisible();
});

test('4: the world map shows the whole world, what is built and what is open', async ({ page }) => {
  await page.goto('/map');
  await expect(page.getByText('4 builds so far.')).toBeVisible();
  await expect(page.locator('.map-pin.open')).toHaveCount(13);
  const box = (await page.locator('.map').boundingBox())!;
  for (const name of ['Golden Gate Bridge, open', 'Machu Picchu, open', 'Table Mountain, open', 'Sydney Opera House, open', 'BUPT Xitucheng Campus, built']) {
    const p = (await page.getByRole('button', { name }).boundingBox())!;
    expect(p.x, name).toBeGreaterThan(box.x);
    expect(p.x + p.width, name).toBeLessThan(box.x + box.width);
    expect(p.y + p.height, name).toBeLessThan(box.y + box.height);
  }
  const key = page.getByRole('list', { name: 'What the pins mean' });
  await expect(key).toContainText('Built, with a download');
  await key.getByRole('checkbox').uncheck();
  await expect(page.locator('.map-pin.open')).toHaveCount(0);
  await expect(page.locator('.map-pin')).toHaveCount(4);
});

test('5: About and Privacy separate what is true today from what comes', async ({ page }) => {
  for (const path of ['/about', '/privacy', '/rules', '/terms']) {
    await page.goto(path);
    await expect(page.getByText('Early beta: what is true today.')).toBeVisible();
  }
  await page.goto('/privacy');
  await expect(page.getByText('Nobody has an account here, so we hold no names, emails, uploads or messages.')).toBeVisible();
  for (const what of ['If you sign in:', 'If you upload:', 'If you report a project:', 'If you comment or claim a place:']) await expect(page.locator('li', { hasText: what }).getByText('Coming soon')).toBeVisible();
});

test('6: every download says what it is and what it takes before the click', async ({ page }) => {
  await page.goto('/projects');
  for (const [title, words] of [['School of Applied Arts', 'Schematic · Java 1.21.3 · needs a paste tool · MIT licence'], ['BUPT Xitucheng Campus', 'World · Java 1.15.2 · GNU GPL v3']]) await expect(page.locator('.card', { hasText: title }).locator('.file-line')).toHaveText(words);
  await expect(page.getByRole('link', { name: 'Download schematic 80 KB of School of Applied Arts, Java 1.21.3' })).toBeVisible();
  await page.goto('/project/sofia-applied-arts');
  const box = page.locator('.download');
  for (const words of ['Schematic', 'Java 1.21.3', '80 KB', 'WorldEdit or Litematica', 'MIT licence', 'The builders’ own release', 'not a whole world', 'Independent fan platform. Not by Mojang or Microsoft.']) await expect(box).toContainText(words);
  const licence = (await box.getByRole('link', { name: 'MIT licence' }).boundingBox())!;
  expect(licence.y).toBeLessThan((await box.getByRole('link', { name: /^Download/ }).boundingBox())!.y);
  await page.getByRole('link', { name: 'Report this build' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Report School of Applied Arts.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Report it on the public page' })).toHaveAttribute('href', /issues\/new\?title=Report%3A\+School/);
});

test('7: the hero is calm: one way in, and one tap leads to the search with its examples', async ({ page, isMobile }) => {
  await page.goto('/');
  const hero = page.locator('.hero');
  await expect(hero.locator('input, button, .btn, .chip')).toHaveCount(0);
  await expect(hero.locator('.hero-text a')).toHaveText(['Early beta', 'Find a real place…', 'How it works']);
  const pill = hero.getByRole('link', { name: 'Find a real place…' });
  expect((await pill.boundingBox())!.width).toBeLessThan(320);
  if (isMobile) await pill.tap(); else await pill.click();
  await expect(page).toHaveURL('/projects?find=1');
  const field = page.getByLabel('Search the builds, or any real place');
  await expect(field).toBeFocused();
  await expect(field).toBeInViewport();
  // Ready at once: nothing has to be tapped again before typing.
  await page.keyboard.type('sofia');
  await expect(page.locator('.card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Your school' }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
  await expect(field).toHaveAttribute('placeholder', 'Name of your school and town');
  await expect(page.getByRole('button', { name: 'Eiffel Tower' })).toBeVisible();
  await page.getByRole('button', { name: 'Central Park' }).click();
  await expect(page.getByRole('heading', { name: 'Nobody has built Central Park here yet.' })).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(pill).toBeVisible();
});

test('8: the search page tells searching the world from filtering the builds', async ({ page }) => {
  await page.route('**/api/geocode?**', (r) => r.fulfill({ json: { results: [{ name: 'Atlantis Bahamas', displayName: 'Atlantis, Nassau, Bahamas', lat: 25.08, lng: -77.32, country: 'Bahamas' }] } }));
  await page.goto('/projects');
  await expect(page.locator('main input')).toHaveCount(1);
  await expect(page.getByText('Search finds any real place in the world, built or not. Typing also filters the builds below.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Builds so far' })).toBeVisible();
  const field = page.getByLabel('Search the builds, or any real place');
  await field.fill('sofia');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.results')).toContainText('1 of 4 builds');
  await page.getByRole('button', { name: 'Clear the search' }).click();
  await expect(field).toBeFocused();
  await expect(page.locator('.card')).toHaveCount(4);
  await field.fill('atlantis');
  await expect(page.getByRole('heading', { name: 'None of our 4 builds matches “atlantis”.' })).toBeVisible();
  await expect(page.getByText('That only means it is not here.')).toBeVisible();
  await expect(page.locator('.empty').getByRole('button', { name: 'Look for “atlantis” on the world map' })).toBeVisible();
  await page.getByRole('search').getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: /^Atlantis Bahamas/ }).click();
  await expect(page.getByRole('heading', { name: 'Nobody has built Atlantis Bahamas here yet.' })).toBeVisible();
});

test('9: who we are not is said in the hero and beside each download', async ({ page }) => {
  for (const [path, where] of [['/', '.hero'], ['/project/bupt-xitucheng', '.download']]) { await page.goto(path); await expect(page.locator(where).getByText('Independent fan platform. Not by Mojang or Microsoft.')).toBeVisible(); }
});

test('10: the upload and project pages say who checks, and homes and schools get no exact pin', async ({ page }) => {
  for (const path of ['/upload', '/project/shenzhen-middle-school']) {
    await page.goto(path);
    const trust = page.getByRole('region', { name: 'Who checks this?' });
    if (path === '/upload') await trust.getByText('Who checks this?').click();
    for (const words of ['The first builds', 'open licence', 'a person looks at the pictures', 'If something is not right', 'stolen or bad build', 'exact spot of a private home or a school', 'at least 13']) await expect(trust, path).toContainText(words);
  }
  await expect(page.locator('.facts')).toContainText('About 22.56, 114.12');
  await expect(page.locator('.map-frame figcaption')).toContainText('The pin shows the area, not the exact spot.');
});

test('11: all words of the hero are there in full at once, and pause stops everything', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('.hero .lede').waitFor();
  expect(await page.evaluate(() => [...document.querySelectorAll('.hero-text, .hero-text *')].filter((e) => getComputedStyle(e).opacity !== '1' || getComputedStyle(e).animationName !== 'none').length)).toBe(0);
  await page.locator('.carousel').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Pause the changing cards' }).click();
  await page.waitForTimeout(500);
  const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => ((a as CSSAnimation).animationName ?? 'transition') + ' ' + ((a.effect as KeyframeEffect).target as Element)?.className));
  expect(await running()).toEqual([]);
  // The choice holds on the next pages of this visit.
  await page.reload();
  await page.locator('.carousel').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  expect(await running()).toEqual([]);
  await page.getByRole('button', { name: 'Let the cards change by themselves' }).click();
  expect((await running()).length).toBeGreaterThan(0);
});

test('11: parts rise once in a visit, and words never fade', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, 60));
  await expect.poll(() => page.locator('[data-reveal]').count()).toBeGreaterThan(2);
  expect(await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((e) => getComputedStyle(e).opacity !== '1').length)).toBe(0);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => page.locator('[data-reveal]').count()).toBe(0);
  await page.getByRole('contentinfo').getByRole('link', { name: 'About' }).click();
  await page.locator('.logo').click();
  await page.evaluate(() => window.scrollTo(0, 60));
  await page.waitForTimeout(300);
  expect(await page.locator('[data-reveal]').count()).toBe(0);
});

test('12: slow and failed loading explain themselves and offer another try', async ({ page }) => {
  let hold = true;
  await page.route('**/assets/UploadPage-*.js', async (r) => { while (hold) await new Promise((ok) => setTimeout(ok, 100)); await r.continue(); });
  await page.goto('/upload');
  await expect(page.getByRole('heading', { level: 1, name: 'Share your place.' })).toBeVisible();
  await expect(page.getByText('Getting the upload form ready.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible({ timeout: 12_000 });
  hold = false;
  await expect(page.getByRole('heading', { level: 1, name: 'Prepare your place.' })).toBeVisible();

  await page.unroute('**/api/me');
  await page.route('**/api/me', (r) => r.fulfill({ status: 500, json: { error: 'x' } }));
  await page.goto('/join');
  await expect(page.getByText('We could not reach our server.')).toBeVisible();
  await page.unroute('**/api/me');
  await closed(page);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Not open yet' })).toBeVisible();

  await page.route('**/api/geocode?**', (r) => r.fulfill({ status: 503, json: { error: 'Place search is busy. Please try again in a moment.' } }));
  // The search page itself: working, failed with another try, found.
  let slow = true;
  await page.route('**/api/geocode?**', async (r) => { while (slow) await new Promise((ok) => setTimeout(ok, 50)); await r.fulfill({ status: 503, json: { error: 'Place search is busy. Please try again in a moment.' } }); });
  await page.goto('/projects?find=1');
  await page.getByLabel('Search the builds, or any real place').fill('Paris');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Looking for “Paris” on the world map…')).toBeVisible();
  slow = false;
  await expect(page.getByText('Place search is busy.')).toBeVisible();
  await page.route('**/api/geocode?**', (r) => r.fulfill({ json: { results: [{ name: 'Paris', displayName: 'Paris, France', lat: 48.85, lng: 2.35 }] } }));
  await page.locator('.place-search').getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('button', { name: /^Paris/ })).toBeVisible();
});

test('minor: kinds are real filters, and the hero picture names its source', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.hero .source')).toHaveText('The real Minecraft world, pictured from above by the FORMS team, MIT licence');
  await page.getByRole('link', { name: 'Campuses 2' }).click();
  await expect(page).toHaveURL('/projects?kind=Campus');
  await expect(page.locator('.card')).toHaveCount(2);
  await page.getByRole('link', { name: 'Landmark 2' }).click();
  await expect(page.locator('.card').first()).toContainText('School of Applied Arts');
  await page.locator('.card').first().getByRole('link', { name: 'Show every build of the kind Landmark' }).click();
  await expect(page).toHaveURL('/projects?kind=Landmark');
  await page.getByRole('button', { name: 'Show all' }).click();
  await expect(page.locator('.card')).toHaveCount(4);
});
