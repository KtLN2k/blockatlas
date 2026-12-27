export type Role = 'builder' | 'moderator' | 'owner';
export type User = { id: string; name: string | null; bio: string; location: string; color: string; role: Role; status: 'active' | 'suspended'; created_at: string; strikes: number };

const DAY = 86_400_000;
export const SESSION_DAYS = 30;
// The __Host- prefix makes browsers refuse the cookie unless it is secure and
// belongs to exactly this host.
const COOKIE = '__Host-session';

export const randomToken = (bytes = 32): string =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function sha256Url(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return null;
}
const cookie = (value: string, maxAge: number) => `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;

/** Only a hash of the token is stored, so a copy of the database opens no account. */
export async function startSession(db: D1Database, userId: string, now = Date.now()): Promise<string> {
  const token = randomToken();
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sha256Url(token), userId, now, now + SESSION_DAYS * DAY),
  ]);
  return cookie(token, SESSION_DAYS * 86_400);
}

export async function currentUser(db: D1Database | undefined, request: Request, now = Date.now()): Promise<User | null> {
  const token = readCookie(request, COOKIE);
  if (!db || !token || token.length > 100) return null;
  return db.prepare(`SELECT u.id, u.name, u.bio, u.location, u.color, u.role, u.status, u.created_at, u.strikes
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`)
    .bind(await sha256Url(token), now).first<User>();
}

export async function endSession(db: D1Database, request: Request): Promise<string> {
  const token = readCookie(request, COOKIE);
  if (token) await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Url(token)).run();
  return cookie('', 0);
}
export const endAllSessions = (db: D1Database, userId: string) => db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
