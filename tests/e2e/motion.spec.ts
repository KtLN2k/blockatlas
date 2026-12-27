import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });
const front = (page: Page) => page.locator('.slide.front strong');
const toCards = async (page: Page) => { await page.goto('/'); await page.locator('.stage').evaluate((e) => e.scrollIntoView({ block: 'center' })); };

test('the featured cards take turns by themselves, and glide while doing so', async ({ page }) => {
  await toCards(page);
  const first = (await front(page).textContent())!;
  // The same element must travel to its new spot over time, not be replaced or jump.
  const path = await page.locator('.slide.front').evaluate((card) => new Promise<{ seconds: number; place: string; stillThere: boolean }>((done) => {
    const from = card.getBoundingClientRect().left;
    const tell = (seconds: number) => done({ seconds, place: card.className, stillThere: card.isConnected && Math.abs(card.getBoundingClientRect().left - from) > 20 });
    card.addEventListener('transitionend', (e) => { if (e.target === card && (e as TransitionEvent).propertyName === 'transform') tell((e as TransitionEvent).elapsedTime); });
    setTimeout(() => tell(0), 10_000);
  }));
  expect(path.stillThere).toBe(true);
  expect(path.place).toContain('left');
  expect(path.seconds, 'seconds on the way').toBeGreaterThan(0.3);
  await expect(front(page)).not.toHaveText(first);
});

test('the cards wait when paused, pointed at or picked by hand', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await toCards(page);
  await page.getByRole('button', { name: 'Pause the changing cards' }).click();
  const name = (await front(page).textContent())!;
  await page.mouse.move(0, 0);
  await page.waitForTimeout(6000);
  await expect(front(page)).toHaveText(name);
  await page.getByRole('button', { name: 'Let the cards change by themselves' }).click();
  if (!isMobile) {
    await page.mouse.move(0, 0);
    await page.locator('.slide.front').hover();
    await page.waitForTimeout(6000);
    await expect(front(page)).toHaveText(name);
    await page.mouse.move(0, 0);
  }
  await page.mouse.move(0, 0);
  await expect(front(page)).not.toHaveText(name, { timeout: 8000 });
  await page.getByRole('button', { name: 'Next project' }).click();
  await expect(page.getByRole('button', { name: 'Let the cards change by themselves' })).toBeVisible();
});

test('parts rise into view on scrolling, and nothing is ever left hidden', async ({ page }) => {
  await page.goto('/');
  const hidden = () => page.evaluate(() => [...document.querySelectorAll('main *, footer *')].filter((e) => (e as HTMLElement).dataset.reveal === 'wait').length);
  expect(await hidden(), 'before scrolling everything is there').toBe(0);
  await page.evaluate(() => window.scrollTo(0, 60));
  await expect.poll(hidden).toBeGreaterThan(2);
  for (;;) {
    const more = await page.evaluate(() => { const before = scrollY; scrollBy({ top: 350, behavior: 'instant' }); return scrollY > before; });
    await page.waitForTimeout(80);
    if (!more) break;
  }
  await expect.poll(() => page.locator('[data-reveal]').count()).toBe(0);
  // One long jump, as with the End key: what was passed on the way is shown too.
  await page.goto('/about');
  await expect(page.locator('main h1')).toBeVisible();
  await page.goto('/', { waitUntil: 'load' });
  const last = page.getByRole('heading', { name: 'Have a place in mind?' });
  await last.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(last).toBeInViewport();
  await expect.poll(() => page.locator('.landscape .cta').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((e) => e.getBoundingClientRect().bottom < innerHeight).length)).toBe(0);
});

test('motion moves nothing else: no layout shift and no sideways scrolling', async ({ page, browserName }) => {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await page.evaluate(() => { (window as any).shift = 0; try { new PerformanceObserver((l) => l.getEntries().forEach((e: any) => { (window as any).shift += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch { /* not in Safari */ } });
    await page.waitForTimeout(600);
    let widest = 0;
    for (let y = 0; y < 4500; y += 300) { await page.evaluate((top) => window.scrollTo({ top, left: 400, behavior: 'instant' }), y); await page.waitForTimeout(90); widest = Math.max(widest, await page.evaluate(() => scrollX)); }
    await page.locator('.stage').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.getByRole('button', { name: 'Next project' }).click();
    for (let i = 0; i < 8; i++) { await page.evaluate(() => window.scrollTo({ left: 400, top: scrollY, behavior: 'instant' })); widest = Math.max(widest, await page.evaluate(() => scrollX)); await page.waitForTimeout(110); }
    expect(widest, `sideways at ${width}`).toBe(0);
    if (browserName === 'chromium') expect(await page.evaluate(() => (window as any).shift), `layout shift at ${width}`).toBeLessThan(0.01);
  }
});

test('with less motion asked for, everything stands still and is complete', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toCards(page);
  const name = (await front(page).textContent())!;
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  await expect(page.getByRole('button', { name: /changing cards|change by themselves/ })).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 1500));
  expect(await page.locator('[data-reveal]').count()).toBe(0);
  await page.waitForTimeout(6000);
  await expect(front(page)).toHaveText(name);
  await page.getByRole('button', { name: 'Next project' }).click();
  await expect(front(page)).not.toHaveText(name);
});

test('the site says it is independent wherever that matters', async ({ page }) => {
  const words = /is an independent platform\. It is not affiliated with, endorsed by or connected to Mojang, Microsoft or Minecraft\./;
  for (const path of ['/', '/projects', '/map', '/upload', '/join']) { await page.goto(path); await expect(page.getByRole('contentinfo').getByText(words), path).toBeVisible(); }
  for (const path of ['/about', '/terms', '/upload']) { await page.goto(path); await expect(page.locator('main').getByText(words).first(), path).toBeVisible(); }
  await page.goto('/about');
  await expect(page.locator('.prose section', { hasText: 'Is this an official Minecraft site?' })).toContainText(words);
});
