import { expect, type Page } from '@playwright/test';

export const PICTURES = ['tests/unit/shot.jpg', 'public/builds/beijing-1-1600.webp'];
export const next = (page: Page) => page.locator('.wizard-nav').getByRole('button', { name: 'Next' }).click();
export const step = (page: Page, n: number) => expect(page.getByText(`Step ${n} of 5`, { exact: true })).toBeVisible();

/** Goes through the five steps as a builder would, up to the last button. */
export async function fillIn(page: Page, title: string, world: string, more: { pictures?: string[]; story?: string } = {}) {
  await page.goto('/upload');
  await page.getByLabel('Name of the real place').fill('Central Park');
  await page.getByRole('button', { name: /^Central Park/ }).first().click();
  await next(page);
  await page.getByLabel('Add screenshots from Minecraft').setInputFiles(more.pictures ?? PICTURES);
  await expect(page.getByAltText(`Screenshot ${(more.pictures ?? PICTURES).length}`)).toBeVisible();
  await next(page);
  await page.getByLabel('Add the world or schematic').setInputFiles(world);
  await expect(page.locator('.chosen')).toBeVisible();
  await next(page);
  await page.getByLabel('Name of your build').fill(title);
  if (more.story) { await page.getByText('Tell its story, if you like').click(); await page.getByLabel('Story').fill(more.story); }
  await next(page);
  await page.getByRole('checkbox', { name: /my own Minecraft build/ }).check();
}
