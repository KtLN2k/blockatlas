import { expect, test } from '@playwright/test';
import { signInAs, sql } from './people';

test.beforeEach(async ({ page }) => { await page.route('https://tile.openstreetmap.org/**', (r) => r.abort()); });

test('a visitor is offered Google sign-in, with every protection on', async ({ page, request }) => {
  await page.goto('/join');
  await expect(page.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute('href', '/api/auth/google?back=%2Fjoin');
  const res = await request.get('/api/auth/google', { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  const to = new URL(res.headers().location);
  expect(to.hostname).toBe('accounts.google.com');
  for (const k of ['state', 'nonce', 'code_challenge']) expect(to.searchParams.get(k)!.length).toBeGreaterThan(40);
  expect(to.searchParams.get('scope')).toBe('openid email');
  expect(res.headers()['set-cookie']).toMatch(/HttpOnly; Secure; SameSite=Lax/);
});

test('a returning link that was not started here is refused', async ({ page }) => {
  await page.goto('/api/auth/callback?state=made-up&code=stolen');
  await expect(page).toHaveURL('/join');
  await expect(page.getByRole('alert')).toContainText('took too long');
});

test('a new builder picks a name, edits it, signs out', async ({ page, context }) => {
  await signInAs(context, 'builder', null);
  const name = `Maya ${Date.now().toString(36)}`;
  await page.goto('/join');
  await page.getByLabel('Builder name').fill(name);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Hello, ${name}.` })).toBeVisible();
  await page.reload();
  await page.getByLabel('Town').fill('Rotterdam');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.goto('/join');
  await expect(page.getByRole('link', { name: 'Continue with Google' })).toBeVisible();
});

test('a taken name is refused in words', async ({ page, context }) => {
  const taken = `Taken ${Date.now().toString(36)}`;
  await signInAs(context, 'builder', taken);
  await context.clearCookies();
  await signInAs(context, 'builder', null);
  await page.goto('/join');
  await page.getByLabel('Builder name').fill(taken.replace(' ', '_').toUpperCase());
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByRole('alert')).toContainText('taken');
});

test('deleting an account removes it from the database', async ({ page, context }) => {
  const { id } = await signInAs(context);
  await page.goto('/join');
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page).toHaveURL('/');
  expect(sql(`SELECT COUNT(*) AS n FROM users WHERE id = '${id}'`)).toMatch(/"n": 0/);
});

test('another site cannot act for a signed-in visitor', async ({ context }) => {
  await signInAs(context);
  for (const origin of ['https://evil.example', 'null']) {
    const res = await context.request.delete('/api/me', { headers: { origin } });
    expect(res.status()).toBe(403);
  }
  expect((await (await context.request.get('/api/me')).json()).user).not.toBeNull();
});

test('nobody becomes a moderator by asking', async ({ context, baseURL }) => {
  await signInAs(context);
  await context.request.put('/api/me', { headers: { origin: baseURL! }, data: { name: `Sneaky ${Date.now().toString(36)}`, role: 'owner', status: 'active', terms: true } });
  expect((await (await context.request.get('/api/me')).json()).user.role).toBe('builder');
});
