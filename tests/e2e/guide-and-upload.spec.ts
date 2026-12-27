import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { zip } from '../unit/zip';
import { signInAs } from './people';
import { fillIn, next, PICTURES, step } from './wizard';

const closed = (page: Page) => page.route('**/api/me', (r) => r.fulfill({ json: { user: null, signIn: false, uploads: true, maxWorldMb: 20 } }));
const park = (info: { outputPath: (n: string) => string }) => { const p = info.outputPath('park.zip'); writeFileSync(p, zip([`Park/${randomUUID()}`, 'Park/level.dat', 'Park/region/r.0.0.mca'])); return p; };
const axe = async (page: Page, where: string) => {
  const { violations } = await new AxeBuilder({ page }).exclude('.wordmark').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
  expect(violations.map((v) => `${where} ${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([]);
};
test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });

test('the guide is one tap from the first screen, and leads on for visitors and builders', async ({ page }) => {
  await closed(page);
  await page.goto('/');
  const way = page.locator('.hero').getByRole('link', { name: 'How it works' });
  await expect(way).toBeInViewport();
  await way.click();
  await expect(page).toHaveURL('/guide');
  await expect(page.getByRole('heading', { level: 1, name: 'How it works.' })).toBeVisible();
  await expect(page.locator('.guide-steps h2')).toHaveText(['Find a real place', 'See if it is built or still open', 'Open it in your own Minecraft']);
  const paths = page.getByRole('navigation', { name: 'What would you like to do?' });
  await paths.getByRole('link', { name: /build/ }).click();
  await expect(page).toHaveURL('/guide?for=builders');
  await expect(page.locator('.guide-steps h2')).toHaveText(['Pick a real place', 'Build it in Minecraft', 'Add pictures and the file', 'A person checks, then it is on the map']);
  // The two steps that are not possible yet say so.
  await expect(page.locator('.guide-steps').getByText('Opens soon')).toHaveCount(2);
  await expect(page.locator('main').getByText('Independent fan platform. Not by Mojang or Microsoft.')).toBeVisible();
  await page.getByRole('link', { name: 'Try the five steps' }).click();
  await step(page, 1);
});

test('the pictures in the guide load, and nothing moves when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['/guide', '/guide?for=builders']) {
    await page.goto(path);
    for (const img of await page.locator('.scene img').all()) { await img.scrollIntoViewIfNeeded(); await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(60); }
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), path).toBe(0);
  }
});

test('while uploads are closed: a dry run to the end, honest words, and the draft is still there tomorrow', async ({ page, isMobile }, info) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' && !r.url().endsWith('/api/pulse')) sent.push(r.url()); });
  await closed(page);
  await fillIn(page, 'My quiet park', park(info));
  const card = page.getByRole('article', { name: 'How your build will look' });
  for (const words of ['My quiet park', 'Central Park, United States', 'World · Java', '2 pictures']) await expect(card).toContainText(words);
  await expect(page.getByText('This is a preview. Nothing is sent.')).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();
  const done = page.getByRole('heading', { level: 1, name: 'Your draft is ready.' });
  await expect(done).toBeFocused();
  for (const words of ['Nothing was sent', 'Keep your own copy', 'A person looks at it.', 'we cannot promise a time']) await expect(page.locator('main')).toContainText(words);
  await page.getByText('The rules in short').click();
  for (const words of ['After 3 approved builds', 'Anybody can report a build', 'No exact homes or schools', 'at least 13']) await expect(page.locator('.finish .more')).toContainText(words);
  if (!isMobile) await axe(page, 'end');
  await page.getByRole('button', { name: 'Look at it again' }).click();
  await step(page, 5);
  await expect(page.getByText('Saved in this browser')).toBeVisible();

  await page.goto('/upload');
  await expect(page.getByText('Welcome back.')).toBeVisible();
  await step(page, 5);
  await expect(page.locator('.checks')).toContainText('2 pictures');
  await page.getByRole('button', { name: 'Change the pictures' }).click();
  await expect.poll(() => page.getByAltText('Screenshot 2').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Yes, delete the draft' }).click();
  await step(page, 1);
  await page.goto('/upload');
  await expect(page.getByLabel('Name of the real place')).toHaveValue('');
  await expect(page.getByText('Welcome back.')).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('every step asks for one thing, says kindly what is missing, and passes the accessibility check', async ({ page }, info) => {
  test.setTimeout(90_000);
  await closed(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/upload');
  const problem = page.getByRole('alert');
  await expect(page.getByRole('navigation', { name: 'Steps' }).getByRole('button', { name: /Pictures/ })).toBeDisabled();
  await next(page);
  await expect(problem).toHaveText('Search for the place first, or put a pin on the map.');
  await expect(problem).toBeInViewport();
  await expect(page.getByLabel('Name of the real place')).toBeFocused();
  await axe(page, 'step 1 with an error');
  await page.getByLabel('Name of the real place').fill('Central Park');
  await page.getByRole('button', { name: /^Central Park/ }).first().click();
  await expect(problem).toHaveCount(0);
  await expect(page.getByRole('group', { name: /^Chosen place: Central Park/ })).toBeFocused();
  await next(page);
  await expect(page.getByRole('heading', { name: 'Step 2 of 5: Show it from inside the game' })).toBeFocused();
  await expect(page.getByRole('navigation', { name: 'Steps' }).locator('[aria-current=step]')).toContainText('Pictures');
  await page.getByLabel('Add screenshots from Minecraft').setInputFiles([...PICTURES, PICTURES[0]]);
  await expect(problem).toHaveText('You already added that picture.');
  await expect(page.locator('.thumbs li')).toHaveCount(2);
  const second = await page.getByAltText('Screenshot 2').getAttribute('src');
  await page.getByRole('button', { name: 'Make cover, screenshot 2' }).click();
  await expect(page.getByAltText('Screenshot 1')).toHaveAttribute('src', second!);
  await expect(page.locator('.preview-card img')).toHaveAttribute('src', second!);
  await axe(page, 'step 2');
  await next(page);
  await axe(page, 'step 3');
  await page.getByLabel('Add the world or schematic').setInputFiles(park(info));
  await expect(page.locator('.chosen')).toContainText('World · Java');
  await next(page);
  // The name, the kind and the edition are filled in already.
  const name = page.getByLabel('Name of your build');
  await expect(name).toHaveValue('Central Park');
  await expect(page.getByRole('radio', { name: 'Nature' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Minecraft Java' })).toBeChecked();
  await name.fill('');
  await expect(name).toHaveValue('');
  await next(page);
  await expect(problem).toContainText('at least three letters');
  await expect(name).toBeFocused();
  await name.fill('See www.example.com');
  await expect(page.getByText('We do not allow links')).toBeVisible();
  await name.fill('Park');
  await axe(page, 'step 4');
  await next(page);
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(problem).toHaveText('Please confirm that this is your own build.');
  await axe(page, 'step 5');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await step(page, 4);
  await expect(name).toHaveValue('Park');
});

test('pictures can be dropped onto the page or pasted', async ({ page, isMobile }) => {
  test.skip(isMobile, 'with a mouse');
  await closed(page);
  await page.goto('/upload');
  await page.getByLabel('Name of the real place').fill('Central Park');
  await page.getByRole('button', { name: /^Central Park/ }).first().click();
  await next(page);
  const give = (file: string, type: 'drop' | 'paste') => page.evaluate(([data, how]) => {
    const dt = new DataTransfer();
    dt.items.add(new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], 'shot', { type: 'image/webp' }));
    if (how === 'paste') window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    else for (const t of ['dragover', 'drop']) document.querySelector('.zone')!.dispatchEvent(new DragEvent(t, { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, [readFileSync(file).toString('base64'), type]);
  await give('public/builds/beijing-1-1600.webp', 'drop');
  await expect(page.getByAltText('Screenshot 1')).toBeVisible();
  await give('public/builds/beijing-2-1600.webp', 'paste');
  await expect(page.getByAltText('Screenshot 2')).toBeVisible();
});

test('a place can be chosen with a tap on the map or by its coordinates', async ({ page }) => {
  await closed(page);
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }));
  await page.goto('/upload');
  await page.getByRole('button', { name: 'Put a pin on the map' }).click();
  const use = page.getByRole('button', { name: 'Use this spot' });
  await expect(use).toBeDisabled();
  const map = page.locator('.map.leaflet-container');
  await expect(map).toBeVisible();
  await map.scrollIntoViewIfNeeded();
  const box = (await map.boundingBox())!;
  await map.click({ position: { x: box.width * 0.5, y: box.height * 0.45 } });
  await expect(page.locator('.map-pin.open')).toHaveCount(1);
  // A second tap right on the pin still counts as a tap on the map.
  await map.click({ position: { x: box.width * 0.5, y: box.height * 0.5 - 20 } });
  await expect(page.getByText('nobody has built it here')).toHaveCount(0);
  await use.click();
  // The map can guess wrong, for example the lift instead of the tower around it.
  await expect(page.getByLabel('Name of the place')).toHaveValue('Somewhere');
  await expect(page.getByLabel('Name of the place')).toBeFocused();
  await page.getByLabel('Name of the place').fill('Little tower');
  await expect(page.getByLabel('Country')).toHaveValue('Fiji');
  await page.getByRole('button', { name: 'Use this place' }).click();
  await expect(page.getByRole('group', { name: 'Chosen place: Little tower, Fiji' })).toBeFocused();
  await page.getByRole('button', { name: 'Change', exact: true }).click();
  await page.getByRole('button', { name: 'Type coordinates' }).click();
  await page.getByLabel('Latitude').fill('95');
  await page.getByLabel('Longitude').fill('14.4');
  await expect(page.getByText('Latitude runs from -90 to 90')).toBeVisible();
  await expect(use).toBeDisabled();
  await page.getByLabel('Latitude').fill('50,0874');
  await use.click();
  await expect(page.getByText('This is what the map says.')).toBeVisible();
  await page.getByRole('button', { name: 'Use this place' }).click();
  await expect(page.getByRole('group', { name: 'Chosen place: Somewhere, Czechia' })).toBeVisible();
  await expect(page.locator('.wizard .map-frame figcaption')).toContainText('50.0874, 14.4');
  // A private place shows only its area, also in the preview of the map.
  await page.getByRole('checkbox', { name: /private home or a school/ }).check();
  await expect(page.locator('.wizard .map-frame figcaption')).toContainText('50.09, 14.4');
  await expect(page.locator('.wizard .map-frame figcaption')).not.toContainText('50.0874');
});

test('when the map has no name for a spot, the builder gives one', async ({ page }) => {
  await closed(page);
  await page.route('**/api/geocode?at=**', (r) => r.fulfill({ status: 503, json: { error: 'x' } }));
  await page.goto('/upload');
  await page.getByRole('button', { name: 'Type coordinates' }).click();
  await page.getByLabel('Latitude').fill('32.8');
  await page.getByLabel('Longitude').fill('35');
  await page.getByRole('button', { name: 'Use this spot' }).click();
  await page.getByLabel('Name of the place').fill('Old mill');
  await page.getByLabel('Country').fill('Israel');
  await page.getByRole('button', { name: 'Use this place' }).click();
  await expect(page.getByRole('group', { name: 'Chosen place: Old mill, Israel' })).toBeVisible();
});

test('when open: nobody signs in before the last step, and a signed-in builder sends it from the same draft', async ({ page, browserName }, info) => {
  await fillIn(page, `Later ${Date.now().toString(36)}`, park(info));
  await expect(page.getByText('Last thing: sign in.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send it' })).toHaveCount(0);
  await expect(page.getByText('Saved in this browser')).toBeVisible();
  await page.waitForTimeout(600);
  // Safari's engine refuses the secure session cookie on http://localhost, so the signed-in half cannot run there.
  if (browserName === 'webkit') return;
  await signInAs(page.context());
  await page.goto('/upload');
  await expect(page.getByText('Welcome back.')).toBeVisible();
  await page.getByRole('button', { name: 'Send it' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your place is in review.' })).toBeFocused();
  await expect(page.locator('.next-steps li')).toHaveCount(3);
  const { projects } = await (await page.request.get('/api/me/projects')).json();
  expect(projects).toHaveLength(1);
  expect(projects[0]).toMatchObject({ status: 'pending', place: 'Central Park', tag: 'Nature', game: 'Minecraft Java' });
  // Sent means gone from here, so it cannot be sent twice.
  await page.goto('/upload');
  await expect(page.getByLabel('Name of the real place')).toBeVisible();
  await expect(page.getByText('Welcome back.')).toHaveCount(0);
});

test('a place chosen elsewhere never throws an unfinished draft away', async ({ page }, info) => {
  await closed(page);
  await fillIn(page, 'Half finished', park(info));
  await page.waitForTimeout(600);
  await page.goto('/place?name=Eiffel+Tower&full=Eiffel+Tower,+Paris,+France&lat=48.8584&lng=2.2945&country=France');
  await page.locator('main').getByRole('button', { name: /draft/i }).or(page.locator('main').getByRole('link', { name: /draft/i })).first().click();
  await expect(page.getByText('You have an unfinished draft for Central Park.')).toBeVisible();
  await page.getByRole('button', { name: 'Go on with it' }).click();
  await step(page, 5);
  await expect(page.locator('.checks')).toContainText('Half finished');
});

test('every step fits a small phone, with large targets and no sideways scrolling', async ({ page }, info) => {
  await closed(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fillIn(page, 'A rather long name for a small park in a very big city', park(info));
  for (const n of [5, 4, 3, 2, 1]) {
    await step(page, n);
    await page.evaluate(() => window.scrollTo(500, scrollY));
    expect(await page.evaluate(() => scrollX), `step ${n}`).toBe(0);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.wizard button, .wizard summary, .wizard .choices label, .wizard input:not([type=checkbox]):not([type=radio])')].flatMap((e) => { const r = e.getBoundingClientRect(); if (!r.width) return []; const small = r.height < 34; return small || r.right > innerWidth + 1 || r.left < -1 ? [`${e.outerHTML.slice(0, 70)} ${Math.round(r.width)}x${Math.round(r.height)} right ${Math.round(r.right)}`] : []; }));
    expect(bad, `step ${n}`).toEqual([]);
    if (n > 1) await page.getByRole('button', { name: 'Back', exact: true }).click();
  }
});

test('nothing in the guide pictures is cut off on phones', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 390]) for (const path of ['/guide', '/guide?for=builders']) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(path);
    await expect(page.locator('.scene').first()).toBeVisible();
    const cut = await page.evaluate(() => [...document.querySelectorAll('.scene-chip, .scene-upload img, .scene-upload span, .scene-checks li, .scene-search span, .scene-search li')].filter((e) => { const r = e.getBoundingClientRect(); const b = e.closest('.scene')!.getBoundingClientRect(); return r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom; }).map((e) => e.className || e.textContent));
    expect(cut, `${path} at ${width}`).toEqual([]);
  }
});

test('on the first screen of a phone the search field is in sight, with nothing over it', async ({ page }) => {
  await closed(page);
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/upload');
  const field = page.getByLabel('Name of the real place');
  await expect(field).toBeInViewport({ ratio: 1 });
  expect(await field.evaluate((e) => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.bottom - 3) === e; })).toBe(true);
});

test('a school found by a pin stays pinned to its area, also under another name', async ({ page }) => {
  await closed(page);
  await page.route('**/api/geocode?at=**', (r) => r.fulfill({ json: { results: [{ name: 'Hill School', displayName: 'Hill School, Haifa, Israel', lat: 32.81234, lng: 34.98765, country: 'Israel', type: 'school', osm: 'way/9' }] } }));
  await page.goto('/upload');
  await page.getByRole('button', { name: 'Type coordinates' }).click();
  await page.getByLabel('Latitude').fill('32.81234');
  await page.getByLabel('Longitude').fill('34.98765');
  await page.getByRole('button', { name: 'Use this spot' }).click();
  await page.getByLabel('Name of the place').fill('My old school');
  await page.getByLabel('Name of the place').press('Enter');
  const box = page.getByRole('checkbox', { name: /private home or a school/ });
  await expect(box).toBeChecked();
  await expect(box).toBeDisabled();
  await expect(page.locator('.wizard figcaption')).toContainText('32.81, 34.99');
});
