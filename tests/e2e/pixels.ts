import type { Browser, Locator, Page } from '@playwright/test';

type Rgb = [number, number, number];
const linear = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const brightness = ([r, g, b]: Rgb) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
export const contrast = (a: Rgb, b: Rgb) => { const [x, y] = [brightness(a), brightness(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/** The most common colour that is really on the screen behind an element, taken from a picture of it. */
export async function paintedBehind(browser: Browser, target: Locator | Page): Promise<Rgb> {
  const png = (await target.screenshot({ animations: 'disabled' })).toString('base64');
  const reader = await browser.newPage();
  const rgb = await reader.evaluate(async (data) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const draw = canvas.getContext('2d')!;
    draw.drawImage(bitmap, 0, 0);
    const { data: px } = draw.getImageData(0, 0, canvas.width, canvas.height);
    const count = new Map<number, number>();
    for (let i = 0; i < px.length; i += 4) { const k = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; count.set(k, (count.get(k) ?? 0) + 1); }
    const [k] = [...count].sort((a, b) => b[1] - a[1])[0];
    return [k >> 16, (k >> 8) & 255, k & 255];
  }, png);
  await reader.close();
  return rgb as Rgb;
}
