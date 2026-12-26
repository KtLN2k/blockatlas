import { afterAll, beforeAll, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { toSql } from '../../tools/restore.mjs';
import { backup, tidy } from '../../workers/backup/index.js';
import { testDb } from './db';

let a: Awaited<ReturnType<typeof testDb>>;
let b: Awaited<ReturnType<typeof testDb>>;
let store: Awaited<ReturnType<typeof getPlatformProxy<{ FILES_KV: KVNamespace }>>>;
beforeAll(async () => { a = await testDb(); b = await testDb(); store = await getPlatformProxy({ persist: false }); });
afterAll(async () => { await a.close(); await b.close(); await store.dispose(); });

it('a backup restores into an empty database, word for word', async () => {
  const run = (sql: string, ...v: unknown[]) => a.db.prepare(sql).bind(...v).run();
  await run("INSERT INTO users (id, google_sub, name, name_key, bio) VALUES ('u1', 'g1', 'בן', 'בן', ?)", "It's; DROP TABLE users;--\nsecond line");
  await run("INSERT INTO projects (id, user_id, title, place, country, lat, lng, tag, game, status) VALUES ('p1', 'u1', 'O''Brien', 'x', 'y', -1.5, 2.25, 'City', 'Luanti', 'published')");
  await run("INSERT INTO sessions VALUES ('secret-hash', 'u1', 1, 2)");
  for (let i = 0; i < 25; i++) await a.db.batch(Array.from({ length: 50 }, (_, k) => a.db.prepare('INSERT INTO page_counts VALUES (?, ?, 1)').bind(`d${i}`, `p${k}`)));
  const env = { DB: a.db, FILES_KV: store.env.FILES_KV };
  const made = await backup(env, new Date('2026-12-27T01:17:00Z'));
  expect(made).toMatchObject({ key: 'backup/2026-12-27.json.gz', rows: { users: 1, projects: 1, page_counts: 1250 } });
  const gz = Buffer.from((await store.env.FILES_KV.get(made.key, 'arrayBuffer'))!);
  const sql = toSql(gz);
  expect(sql).not.toContain('secret-hash');
  for (const line of sql.split(/;\n(?=INSERT)/)) await b.db.prepare(line.replace(/;$/, '')).run();
  for (const t of ['users', 'projects', 'page_counts']) expect((await b.db.prepare(`SELECT * FROM ${t}`).all()).results).toEqual((await a.db.prepare(`SELECT * FROM ${t}`).all()).results);
});

it('the nightly tidy removes only what has expired', async () => {
  await a.db.batch([
    a.db.prepare("INSERT INTO sessions VALUES ('live', 'u1', 1, ?)").bind(Date.now() + 1e6),
    a.db.prepare("INSERT INTO projects (id, user_id, title, place, country, lat, lng, tag, game, created_at) VALUES ('old', 'u1', 't', 'x', 'y', 1, 1, 'City', 'Luanti', datetime('now', '-3 days'))"),
    a.db.prepare("INSERT INTO projects (id, user_id, title, place, country, lat, lng, tag, game) VALUES ('new', 'u1', 't', 'x', 'y', 1, 1, 'City', 'Luanti')"),
    a.db.prepare("INSERT INTO images VALUES ('i1', 'old', 1, 1, 1, 1)"),
  ]);
  await store.env.FILES_KV.put('image/i1', 'x');
  await tidy({ DB: a.db, FILES_KV: store.env.FILES_KV });
  expect((await a.db.prepare('SELECT token_hash FROM sessions').all()).results).toEqual([{ token_hash: 'live' }]);
  expect((await a.db.prepare('SELECT id FROM projects ORDER BY id').all()).results).toEqual([{ id: 'new' }, { id: 'p1' }]);
  expect(await store.env.FILES_KV.get('image/i1')).toBeNull();
});
