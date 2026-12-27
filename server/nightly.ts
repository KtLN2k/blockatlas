// Once a day: save a copy of the database and clear what has expired. Started
// by an ordinary visit or by the daily GitHub job, whichever comes first.
import { deleteFiles } from './files';
import type { Env } from './http';

const TABLES = ['users', 'projects', 'images', 'worlds', 'likes', 'comments', 'claims', 'reports', 'messages', 'review_log', 'page_counts', 'page_errors'];
const PAGE = 1000;
const HOUR = 3_600_000;
type Row = Record<string, string | number | null>;

/** Copies are kept for 30 days in Workers KV, under backup/. Sessions are left out. */
export async function backup(db: D1Database, store: KVNamespace, now = new Date()) {
  const data: Record<string, Row[]> = {};
  for (const table of TABLES) {
    data[table] = [];
    for (let last = 0; ;) {
      const { results } = await db.prepare(`SELECT rowid AS _row, * FROM ${table} WHERE rowid > ? ORDER BY rowid LIMIT ${PAGE}`).bind(last).all<Row & { _row: number }>();
      for (const { _row, ...row } of results) { data[table].push(row); last = _row; }
      if (results.length < PAGE) break;
    }
  }
  const zipped = new Blob([JSON.stringify({ made: now.toISOString(), data })]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = await new Response(zipped).arrayBuffer();
  const key = `backup/${now.toISOString().slice(0, 10)}.json.gz`;
  await store.put(key, bytes, { expirationTtl: 30 * 86_400 });
  return { key, bytes: bytes.byteLength, rows: Object.values(data).reduce((n, r) => n + r.length, 0) };
}

export async function tidy(env: Env, now = Date.now()) {
  const db = env.DB!;
  const stale = "p.status = 'draft' AND p.created_at < datetime('now', '-2 days')";
  const { results } = await db.prepare(`SELECT 'image/' || i.id AS k FROM images i JOIN projects p ON p.id = i.project_id WHERE ${stale}
    UNION ALL SELECT 'world/' || w.id FROM worlds w JOIN projects p ON p.id = w.project_id WHERE ${stale}`).all<{ k: string }>();
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    db.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(now - 24 * HOUR),
    db.prepare("DELETE FROM daily_salts WHERE day < date('now', '-1 day')"),
    db.prepare("DELETE FROM geocode_cache WHERE created_at < datetime('now', '-30 days')"),
    db.prepare("DELETE FROM page_errors WHERE day < date('now', '-30 days')"),
    db.prepare("DELETE FROM reports WHERE status = 'closed' AND COALESCE(closed_at, created_at) < datetime('now', '-180 days')"),
    db.prepare("DELETE FROM messages WHERE status = 'closed' AND closed_at < datetime('now', '-180 days')"),
    db.prepare("DELETE FROM claims WHERE expires_at < datetime('now')"),
    db.prepare("DELETE FROM comments WHERE status = 'removed' AND created_at < datetime('now', '-180 days')"),
    db.prepare("DELETE FROM review_log WHERE created_at < datetime('now', '-730 days')"),
    db.prepare(`DELETE FROM projects AS p WHERE ${stale}`),
  ]);
  await deleteFiles(env, results.map((r) => r.k));
}

/** Runs the daily jobs if they are due. Only one caller ever wins the turn. */
export async function nightly(env: Env, now = Date.now()): Promise<string> {
  if (!env.DB || !env.FILES_KV) return 'not set up';
  const turn = await env.DB.prepare(`INSERT INTO chores (name, last) VALUES ('nightly', ?1)
    ON CONFLICT(name) DO UPDATE SET last = ?1 WHERE last <= ?1 - ${23 * HOUR} RETURNING last`).bind(now).first();
  if (!turn) return 'already done';
  let note: string;
  try {
    const made = await backup(env.DB, env.FILES_KV, new Date(now));
    await tidy(env, now);
    note = `ok, ${made.rows} rows, ${made.bytes} bytes`;
    await env.DB.prepare("UPDATE chores SET note = ? WHERE name = 'nightly'").bind(note).run();
  } catch (err) {
    note = `failed: ${err instanceof Error ? err.message : err}`.slice(0, 200);
    console.error('nightly', note);
    // Open the turn again in an hour instead of tomorrow.
    await env.DB.prepare("UPDATE chores SET note = ?, last = ? WHERE name = 'nightly'").bind(note, now - 22 * HOUR).run();
  }
  return note;
}
