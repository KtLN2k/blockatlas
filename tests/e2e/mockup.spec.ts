import { expect, test } from '@playwright/test';

// Where things stand in the approved mockup, measured in it at 1440 x 900.
// [left, top, right, bottom] in pixels.
const MOCKUP: Record<string, [string, [number, number, number, number]]> = {
  'menu': ['.site-header nav', [537, 15, 928, 61]],
  'header button': ['.header-cta', [1116, 18, 1272, 58]],
  'first button': ['.hero .btn.dark', [168, 508, 372, 560]],
  'second button': ['.hero .btn.light', [384, 507, 605, 561]],
  'map label': ['.pill.top', [1059, 120, 1260, 156]],
  'place label': ['.pill.bottom', [748, 648, 1029, 684]],
  'sun': ['.sun', [1065, 176, 1169, 280]],
};
const COLOURS: [string, string, string][] = [
  ['body', 'background-color', 'rgb(247, 246, 236)'], ['.big-wordmark', 'color', 'rgb(23, 61, 42)'], ['.big-wordmark span', 'color', 'rgb(87, 166, 57)'],
  ['.hero .btn.dark', 'background-color', 'rgb(18, 53, 36)'], ['.pill.top', 'background-color', 'rgb(40, 72, 55)'], ['.hero .eyebrow', 'color', 'rgb(46, 125, 70)'],
];

test('the hero stands where the approved mockup has it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const [what, [selector, want]] of Object.entries(MOCKUP)) {
    const b = (await page.locator(selector).first().boundingBox())!;
    const got = [b.x, b.y, b.x + b.width, b.y + b.height];
    want.forEach((v, i) => expect(Math.abs(got[i] - v), `${what} ${['left', 'top', 'right', 'bottom'][i]}: mockup ${v}, here ${got[i].toFixed(1)}`).toBeLessThanOrEqual(5));
  }
  for (const [selector, property, value] of COLOURS) expect(await page.locator(selector).first().evaluate((e, p) => getComputedStyle(e).getPropertyValue(p), property), selector).toBe(value);
  // The old name typed into the new wordmark is as wide as it was in the mockup.
  const width = await page.locator('.big-wordmark').evaluate((h) => { h.firstChild!.textContent = 'Block'; h.lastElementChild!.textContent = 'Atlas'; const r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().width; });
  expect(Math.abs(width - 432)).toBeLessThanOrEqual(8);
});
