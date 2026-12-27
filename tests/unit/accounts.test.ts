import { BRAND } from '../../src/lib/brand';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { beginSignIn, finishSignIn, safeBack, userFor } from '../../server/google';
import { clean, fromOwnSite } from '../../server/http';
import { checkProfile, nameKey } from '../../server/profile';
import { currentUser, endSession, startSession } from '../../server/session';
import { testDb } from './db';

let t: Awaited<ReturnType<typeof testDb>>;
beforeAll(async () => { t = await testDb(); });
afterAll(() => t.close());

const SITE = 'https://site.test';
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');

/** Runs a whole sign-in against a pretend Google and returns the outcome. */
async function signIn(change: { claims?: object; state?: string; cookie?: string; status?: number; code?: string } = {}) {
  const start = await beginSignIn(new Request(`${SITE}/api/auth/google?back=/upload`), 'client');
  const to = new URL(start.headers.get('location')!);
  const cookie = start.headers.get('set-cookie')!.split(';')[0];
  const claims = { iss: 'https://accounts.google.com', aud: 'client', sub: 'g-1', nonce: to.searchParams.get('nonce'), exp: Date.now() / 1000 + 60, email: 'Ben@Example.com', email_verified: true, ...change.claims };
  const google = vi.fn(async () => new Response(JSON.stringify({ id_token: `x.${b64(claims)}.y` }), { status: change.status ?? 200 }));
  const url = `${SITE}/api/auth/callback?${new URLSearchParams({ state: change.state ?? to.searchParams.get('state')!, code: change.code ?? 'abc' })}`;
  const out = await finishSignIn(new Request(url, { headers: { cookie: change.cookie ?? cookie } }), 'client', 'secret', google as unknown as typeof fetch);
  return { out, to, start, google };
}

describe('Google sign-in', () => {
  it('works from start to finish', async () => {
    const { out, to, start, google } = await signIn();
    expect(out).toEqual({ account: { sub: 'g-1', email: 'ben@example.com' }, back: '/upload' });
    expect(to.origin + to.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(to.searchParams.get('code_challenge_method')).toBe('S256');
    expect(to.searchParams.get('redirect_uri')).toBe(`${SITE}/api/auth/callback`);
    expect(start.headers.get('set-cookie')).toMatch(/HttpOnly; Secure; SameSite=Lax/);
    expect(String((google.mock.calls[0] as unknown[])[1] && ((google.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toContain('code_verifier=');
  });
  it.each([
    ['another state', { state: 'other' }], ['no cookie', { cookie: 'a=b' }], ['a nonce from elsewhere', { claims: { nonce: 'x' } }],
    ['a token for another app', { claims: { aud: 'other' } }], ['an expired token', { claims: { exp: 1 } }], ['another issuer', { claims: { iss: 'https://evil.example' } }],
    ['a refused code', { status: 400 }], ['no code', { code: '' }],
  ])('refuses %s', async (_, change) => { expect((await signIn(change)).out).toHaveProperty('problem'); });
  it('ignores an unverified email', async () => {
    expect((await signIn({ claims: { email_verified: false } })).out).toMatchObject({ account: { email: null } });
  });
  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/api/auth/signout', null, '/a\nb'])('never forwards to %j', (v) => { expect(safeBack(v)).toBe('/join'); });
  it('makes one account per person and an owner only from the list', async () => {
    const a = await userFor(t.db, { sub: 'p1', email: 'a@x.com' }, 'ben@x.com');
    const b = await userFor(t.db, { sub: 'p1', email: 'a@x.com' }, 'ben@x.com');
    expect(a.id).toBe(b.id);
    const ben = await userFor(t.db, { sub: 'p2', email: 'ben@x.com' }, ' Ben@x.com ,c@x.com');
    expect(a.name).toMatch(/^Builder \d{6}$/); // ready at once: no form
    expect((await t.db.prepare('SELECT terms_at FROM users WHERE id = ?').bind(a.id).first<{ terms_at: string }>())!.terms_at).toBeTruthy();
    const roles = await t.db.prepare('SELECT id, role FROM users').all<{ id: string; role: string }>();
    expect(roles.results.find((r) => r.id === a.id)!.role).toBe('builder');
    expect(roles.results.find((r) => r.id === ben.id)!.role).toBe('owner');
    expect(JSON.stringify((await t.db.prepare('SELECT * FROM users').all()).results)).not.toContain('@');
  });
});

describe('sessions', () => {
  const ask = (cookie: string) => new Request(SITE, { headers: { cookie } });
  it('open, close and expire', async () => {
    const u = await userFor(t.db, { sub: 's1', email: null });
    const set = await startSession(t.db, u.id);
    expect(set).toMatch(/^__Host-session=.{43}; Path=\/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax$/);
    const cookie = set.split(';')[0];
    expect((await currentUser(t.db, ask(cookie)))?.id).toBe(u.id);
    expect(await currentUser(t.db, ask(cookie), Date.now() + 31 * 86_400_000)).toBeNull();
    const stored = await t.db.prepare('SELECT token_hash FROM sessions').all();
    expect(JSON.stringify(stored.results)).not.toContain(cookie.split('=')[1]);
    expect(await endSession(t.db, ask(cookie))).toContain('Max-Age=0');
    expect(await currentUser(t.db, ask(cookie))).toBeNull();
    expect(await currentUser(t.db, ask('__Host-session=guess'))).toBeNull();
  });
});

describe('profiles', () => {
  it('accepts names from any language', () => {
    for (const name of ['Ben K', 'בן קטלן', 'José_9', '山田太郎']) expect(checkProfile({ name })).toMatchObject({ name });
  });
  it.each(['', 'a', ' ', '<b>x</b>', 'x'.repeat(31), BRAND.name, 'A d m i n', '-_-', '\u202Eevil!'])('refuses %j', (name) => { expect(checkProfile({ name })).toHaveProperty('error'); });
  it('treats look-alike spellings as one name', () => { expect(nameKey('Ben_K')).toBe(nameKey('ben k')); });
  it('drops hidden characters and falls back to a safe colour', () => {
    expect(clean('a\u0000b\u202Ec', 10)).toBe('a b c');
    expect(clean('one\n\n\n\ntwo', 20, true)).toBe('one\n\ntwo');
    expect(checkProfile({ name: 'Ben', color: 'red;x' })).toMatchObject({ color: '#57a639' });
  });
});

describe('requests from other sites', () => {
  const post = (origin?: string) => new Request(`${SITE}/api/me`, { method: 'POST', headers: origin ? { origin } : {} });
  it('are refused', () => {
    expect(fromOwnSite(post(SITE))).toBe(true);
    for (const o of ['https://evil.example', 'null', 'https://site.test.evil.example', undefined]) expect(fromOwnSite(post(o))).toBe(false);
  });
});
