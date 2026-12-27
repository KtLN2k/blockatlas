// "Sign in with Google": authorization code flow with PKCE, state and nonce.
import { nameKey } from './profile';
import { randomToken, readCookie, sha256Url } from './session';

const FLOW = '__Secure-signin';
type Flow = { state: string; verifier: string; nonce: string; back: string };
export type GoogleAccount = { sub: string; email: string | null };

/** Only a path on this site, so sign-in can never forward someone elsewhere. */
export const safeBack = (v: string | null): string => (v && /^\/(?![/\\])[\w\-./?=&%+,]*$/.test(v) && !v.startsWith('/api/') ? v.slice(0, 500) : '/join');

export async function beginSignIn(request: Request, clientId: string): Promise<Response> {
  const url = new URL(request.url);
  const flow: Flow = { state: randomToken(), verifier: randomToken(48), nonce: randomToken(), back: safeBack(url.searchParams.get('back')) };
  const to = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  to.search = new URLSearchParams({
    client_id: clientId, redirect_uri: `${url.origin}/api/auth/callback`, response_type: 'code', scope: 'openid email',
    state: flow.state, nonce: flow.nonce, code_challenge: await sha256Url(flow.verifier), code_challenge_method: 'S256', prompt: 'select_account',
  }).toString();
  return new Response(null, {
    status: 302,
    headers: { location: to.href, 'cache-control': 'no-store', 'set-cookie': `${FLOW}=${encodeURIComponent(JSON.stringify(flow))}; Path=/api/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax` },
  });
}
export const clearFlow = `${FLOW}=; Path=/api/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

export async function finishSignIn(request: Request, clientId: string, clientSecret: string, fetcher: typeof fetch = fetch, now = Date.now()): Promise<{ account: GoogleAccount; back: string } | { problem: string }> {
  const url = new URL(request.url);
  let flow: Flow;
  try { flow = JSON.parse(decodeURIComponent(readCookie(request, FLOW) ?? '')) as Flow; } catch { return { problem: 'expired' }; }
  if (!flow?.state || url.searchParams.get('state') !== flow.state) return { problem: 'expired' };
  const code = url.searchParams.get('code');
  if (!code) return { problem: 'cancelled' };

  const res = await fetcher('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: `${url.origin}/api/auth/callback`, grant_type: 'authorization_code', code_verifier: flow.verifier }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) { console.error('google token answer', res.status); return { problem: 'failed' }; }
  const { id_token: idToken } = (await res.json()) as { id_token?: string };
  // The token comes straight from Google over TLS, so its claims are checked here
  // and its signature needs no second check (OpenID Connect Core 3.1.3.7).
  let claims: Record<string, unknown>;
  try {
    const body = idToken!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body), (c) => c.charCodeAt(0)))) as Record<string, unknown>;
  } catch { return { problem: 'failed' }; }
  const good = (claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com')
    && claims.aud === clientId && claims.nonce === flow.nonce && typeof claims.exp === 'number' && claims.exp * 1000 > now
    && typeof claims.sub === 'string' && claims.sub.length > 0;
  if (!good) return { problem: 'failed' };
  return { account: { sub: claims.sub as string, email: claims.email_verified === true && typeof claims.email === 'string' ? claims.email.toLowerCase() : null }, back: safeBack(flow.back) };
}

/**
 * Finds or creates the account. A new one gets a plain name and is ready at
 * once, so signing in is all there is to joining. The terms stand next to the
 * button. The email is only compared with the owner list, never stored.
 */
export async function userFor(db: D1Database, account: GoogleAccount, ownerEmails = ''): Promise<{ id: string; name: string | null; status: string }> {
  const owner = !!account.email && ownerEmails.toLowerCase().split(',').map((s) => s.trim()).filter(Boolean).includes(account.email);
  for (let attempt = 1; ; attempt++) {
    const name = `Builder ${100_000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900_000)}`;
    try {
      return (await db.prepare(`INSERT INTO users (id, google_sub, role, name, name_key, terms_at) VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'))
        ON CONFLICT(google_sub) DO UPDATE SET role = CASE WHEN ?3 = 'owner' THEN 'owner' ELSE role END
        RETURNING id, name, status`).bind(crypto.randomUUID(), account.sub, owner ? 'owner' : 'builder', name, nameKey(name)).first<{ id: string; name: string | null; status: string }>())!;
    } catch (err) { if (attempt === 5 || !String(err).includes('name_key')) throw err; }
  }
}
