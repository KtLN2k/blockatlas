import { chromium, expect, test, type Browser, type Page } from '@playwright/test';
import { brightness, contrast, paintedBehind } from './pixels';

// The hero was seen with a black background and dark text on a phone. These
// tests look at the pixels that are really painted, not at the style sheet.
const HERO_TEXT: [string, number][] = [['.hero .eyebrow', 4.5], ['.big-wordmark', 3], ['.hero .sub', 3], ['.hero .lede', 4.5], ['.hero .stats', 4.5]];

async function heroIsLightAndReadable(browser: Browser, page: Page, setting: string) {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const [selector, needed] of HERO_TEXT) {
    const text = page.locator(selector).first();
    await text.scrollIntoViewIfNeeded();
    const behind = await paintedBehind(browser, text);
    expect(brightness(behind), `${setting}: background behind ${selector} is ${behind}`).toBeGreaterThan(0.85);
    const color = (await text.evaluate((e) => getComputedStyle(e).color)).match(/\d+/g)!.slice(0, 3).map(Number) as [number, number, number];
    expect(contrast(color, behind), `${setting}: contrast of ${selector}`).toBeGreaterThanOrEqual(needed);
  }
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the hero is light and readable with the ${colorScheme} setting`, async ({ browser, page }) => {
    await page.emulateMedia({ colorScheme });
    await heroIsLightAndReadable(browser, page, colorScheme);
  });
}

test('light and dark settings paint the same page', async ({ page }) => {
  await page.route('**/api/projects', (r) => r.fulfill({ json: { projects: [] } }));
  // The words depend on whether accounts are open. Without a fixed answer the first photo could be taken before it was known.
  await page.route('**/api/me', (r) => r.fulfill({ json: { user: null, signIn: false, uploads: true, maxWorldMb: 20 } }));
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  const shots: Buffer[] = [];
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].slice(0, 2).map((i) => i.decode().catch(() => {}))); });
    shots.push(await page.screenshot());
  }
  expect(shots[0].equals(shots[1])).toBe(true);
});

test('a browser that turns pages dark by itself leaves this one light', async ({ baseURL, browserName, isMobile }) => {
  test.skip(browserName !== 'chromium', 'only Chrome has this switch');
  const args = ['--no-sandbox', '--blink-settings=forceDarkModeEnabled=true'];
  const forced = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args });
  try {
    const context = await forced.newContext({ baseURL, colorScheme: 'dark', viewport: isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 } });
    // Proof that the switch works: a page without our declaration does turn dark.
    const plain = await context.newPage();
    await plain.setContent('<body style="background:#fff">x</body>');
    expect(brightness(await paintedBehind(forced, plain))).toBeLessThan(0.2);
    await heroIsLightAndReadable(forced, await context.newPage(), 'forced dark');
  } finally { await forced.close(); }
});

test('nothing behind the hero can turn dark when transparency is lost', async ({ page }) => {
  await page.goto('/');
  for (const selector of ['html', 'body', '.hero', '.grid-lines', '.hero-art', '.ground-shadow', '.sun']) {
    const s = await page.locator(selector).first().evaluate((e) => { const c = getComputedStyle(e); return { paint: `${c.backgroundColor} ${c.backgroundImage}`, mask: c.maskImage || c.getPropertyValue('-webkit-mask-image'), animation: c.animationName }; });
    // The opacity is ignored on purpose: every colour must be light on its own.
    for (const [, r, g, b, a] of s.paint.matchAll(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/g)) {
      if (a === '0' && r + g + b === '000') { expect(s.paint, `${selector} fades to transparent black`).toMatch(/^rgba\(0, 0, 0, 0\) none$|^rgba\(0, 0, 0, 0\) (?!.*rgba\(0, 0, 0, 0\))/); continue; }
      expect(brightness([+r, +g, +b]), `${selector}: ${s.paint}`).toBeGreaterThan(0.6);
    }
    expect(s.mask, selector).toBe('none');
    expect(s.animation, selector).toBe('none');
  }
});
