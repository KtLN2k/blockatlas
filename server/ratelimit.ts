// Fixed-window rate limits. With D1 bound the count is shared by every
// Cloudflare location; without it (local dev) it is kept in memory.
const memory = new Map<string, { count: number; reset: number }>();

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Addresses are never stored: only a hash whose random salt is replaced daily. */
async function visitorKey(db: D1Database, ip: string, now: number): Promise<string> {
  const day = new Date(now).toISOString().slice(0, 10);
  await db.prepare('INSERT OR IGNORE INTO daily_salts (day, salt) VALUES (?, ?)').bind(day, crypto.randomUUID()).run();
  const row = await db.prepare('SELECT salt FROM daily_salts WHERE day = ?').bind(day).first<{ salt: string }>();
  return (await sha256(`${row!.salt}:${ip}`)).slice(0, 32);
}

export type Limit = { name: string; max: number; windowSec: number };

/** Counts one use. Returns 0 when allowed, otherwise the seconds to wait. */
export async function useLimit(db: D1Database | undefined, limit: Limit, who: string, now = Date.now()): Promise<number> {
  const windowMs = limit.windowSec * 1000;
  const start = Math.floor(now / windowMs) * windowMs;
  const wait = Math.max(1, Math.ceil((start + windowMs - now) / 1000));
  if (!db) {
    const key = `${limit.name}:${who}`;
    const hit = memory.get(key);
    const count = hit && hit.reset === start ? hit.count + 1 : 1;
    if (memory.size > 5000) memory.clear();
    memory.set(key, { count, reset: start });
    return count > limit.max ? wait : 0;
  }
  const key = `${limit.name}:${who === '*' ? '*' : await visitorKey(db, who, now)}`;
  const row = await db
    .prepare(`INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
      ON CONFLICT(key) DO UPDATE SET
        count = CASE WHEN window_start = ?2 THEN count + 1 ELSE 1 END,
        window_start = ?2
      RETURNING count`)
    .bind(key, start)
    .first<{ count: number }>();
  // Sweep old rows now and then so hashes do not outlive their use.
  if (now % 50 === 0) {
    await db.batch([
      db.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(now - 86_400_000),
      db.prepare("DELETE FROM daily_salts WHERE day < date('now', '-1 day')"),
    ]);
  }
  return row!.count > limit.max ? wait : 0;
}

export const clientIp = (request: Request): string => request.headers.get('cf-connecting-ip') || 'local';
