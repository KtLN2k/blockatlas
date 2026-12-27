import { afterAll, beforeAll, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { toSql } from '../../tools/restore.mjs';
import { backup, nightly, tidy } from '../../server/nightly';
import { testDb } from './db';

let a: Awaited<ReturnType<typeof testDb>>;
let b: Awaited<ReturnType<typeof testDb>>;
let store: Awaited<ReturnType<typeof getPlatformProxy<{ FILES_KV: KVNamespace }>>>;
beforeAll(async () => { a = await testDb(); b = await testDb(); store = await getPlatformProxy({ persist: false }); });
afterAll(async () => { await a.close(); await b.close(); await store.dispose(); });

it('a backup restores into an empty database, word for word', async () => {
  const run = (sql: string, ...v: unknown[]) => a.db.prepare(sql).bind(...v).run();
  await run("INSERT INTO users (id, google_sub, name, name_key, bio) VALUES ('u1', 'g1', 'בן', 'בן', ?)", "It's; DROP TABLE users;--\nsecond line");
  await run("INSERT INTO projects (id, user_id, title, place, country, lat, lng, tag, game, status) VALUES ('p1', 'u1', 'O''Brien', 'x', 'y', -1.5, 2.25, 'City', 'Minecraft Java', 'published')");
  await run("INSERT INTO sessions VALUES ('secret-hash', 'u1', 1, 2)");
  for (let i = 0; i < 25; i++) await a.db.batch(Array.from({ length: 50 }, (_, k) => a.db.prepare('INSERT INTO page_counts VALUES (?, ?, 1)').bind(`d${i}`, `p${k}`)));
  const made = await backup(a.db, store.env.FILES_KV, new Date('2026-12-27T01:17:00Z'));
  expect(made).toMatchObject({ key: 'backup/2026-12-27.json.gz', rows: 1252 });
  const gz = Buffer.from((await store.env.FILES_KV.get(made.key, 'arrayBuffer'))!);
  const sql = toSql(gz);
  expect(sql).not.toContain('secret-hash');
  for (const line of sql.split(/;\n(?=INSERT)/)) await b.db.prepare(line.replace(/;$/, '')).run();
  for (const t of ['users', 'projects', 'page_counts']) expect((await b.db.prepare(`SELECT * FROM ${t}`).all()).results).toEqual((await a.db.prepare(`SELECT * FROM ${t}`).all()).results);
});

it('the nightly tidy removes only what has expired', async () => {
  await a.db.batch([
    a.db.prepare("INSERT INTO sessions VALUES ('live', 'u1', 1, ?)").bind(Date.now() + 1e6),
    a.db.prepare("INSERT INTO projects (id, user_id, title, place, country, lat, lng, tag, game, created_at) VALUES ('old', 'u1', 't', 'x', 'y', 1, 1, 'City', 'Minecraft Java', datetime('now', '-3 days'))"),
    a.db.prepare("INSERT INTO projects (id, user_id, title, place, country, lat, lng, tag, game) VALUES ('new', 'u1', 't', 'x', 'y', 1, 1, 'City', 'Minecraft Java')"),
    a.db.prepare("INSERT INTO images (id, project_id, width, height, bytes, created_at) VALUES ('i1', 'old', 1, 1, 1, 1)"),
  ]);
  for (const [id, status, age] of [['m1', 'closed', 200], ['m2', 'closed', 10], ['m3', 'open', 400]] as const) await a.db.prepare(`INSERT INTO messages (id, topic, note, status, created_at, closed_at) VALUES (?1, 'other', 'x', ?2, datetime('now', ?3), CASE ?2 WHEN 'closed' THEN datetime('now', ?3) END)`).bind(id, status, `-${age} days`).run();
  await store.env.FILES_KV.put('image/i1', 'x');
  await tidy({ DB: a.db, FILES_KV: store.env.FILES_KV });
  expect((await a.db.prepare('SELECT token_hash FROM sessions').all()).results).toEqual([{ token_hash: 'live' }]);
  expect((await a.db.prepare('SELECT id FROM projects ORDER BY id').all()).results).toEqual([{ id: 'new' }, { id: 'p1' }]);
  expect((await a.db.prepare('SELECT id FROM messages ORDER BY id').all()).results).toEqual([{ id: 'm2' }, { id: 'm3' }]);
  expect(await store.env.FILES_KV.get('image/i1')).toBeNull();
});

it('the daily jobs run once a day, even with many visitors at once', async () => {
  const env = { DB: a.db, FILES_KV: store.env.FILES_KV };
  const now = Date.UTC(2026, 11, 28, 3);
  const runs = await Promise.all(Array.from({ length: 8 }, () => nightly(env, now)));
  expect(runs.filter((r) => r.startsWith('ok'))).toHaveLength(1);
  expect(await nightly(env, now + 3_600_000)).toBe('already done');
  expect(await nightly(env, now + 24 * 3_600_000)).toMatch(/^ok/);
});

it('a failed backup is written down and tried again after an hour', async () => {
  const now = Date.UTC(2027, 0, 5);
  const broken = { DB: a.db, FILES_KV: { put: async () => { throw new Error('storage is full'); } } as unknown as KVNamespace };
  expect(await nightly(broken, now)).toBe('failed: storage is full');
  const env = { DB: a.db, FILES_KV: store.env.FILES_KV };
  expect(await nightly(env, now + 60_000)).toBe('already done');
  expect(await nightly(env, now + 3_700_000)).toMatch(/^ok/);
});
