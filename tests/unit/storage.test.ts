import { afterAll, beforeAll, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { FREE, keepFile, noRoom, sha256Hex } from '../../server/files';
import { noteError } from '../../server/http';
import { testDb } from './db';

let t: Awaited<ReturnType<typeof testDb>>;
let store: Awaited<ReturnType<typeof getPlatformProxy<{ FILES_KV: KVNamespace }>>>;
beforeAll(async () => { t = await testDb(); store = await getPlatformProxy({ persist: false }); });
afterAll(async () => { await t.close(); await store.dispose(); });
const env = () => ({ DB: t.db, FILES_KV: store.env.FILES_KV });

it('a file whose row is refused, or fails, does not stay behind', async () => {
  const data = new Uint8Array([1, 2, 3]);
  expect(await keepFile(env(), 'image/a', data, async () => ({ id: 'a' }))).toBe(true);
  expect(await keepFile(env(), 'image/b', data, async () => null)).toBe(false);
  await expect(keepFile(env(), 'image/c', data, async () => { throw new Error('database is busy'); })).rejects.toThrow('busy');
  expect(await Promise.all(['a', 'b', 'c'].map(async (k) => !!(await store.env.FILES_KV.get(`image/${k}`))))).toEqual([true, false, false]);
});

it('uploads stop before the free storage is full', async () => {
  expect(await noRoom(env(), 1000)).toBeNull();
  await t.db.batch([
    t.db.prepare("INSERT INTO users (id, google_sub) VALUES ('u', 'g')"),
    t.db.prepare("INSERT INTO projects (id, user_id, title, place, country, lat, lng, tag, game) VALUES ('p', 'u', 't', 'x', 'y', 1, 1, 'City', 'Minecraft Java')"),
    t.db.prepare("INSERT INTO worlds (project_id, id, name, bytes) VALUES ('p', 'w', 'w.zip', ?)").bind(FREE.bytes - 500),
  ]);
  expect(await noRoom(env(), 400)).toBeNull();
  expect(await noRoom(env(), 600)).toContain('full');
  expect(await noRoom({ ...env(), FILES: {} as R2Bucket }, 600)).toBeNull();
});

it('a fingerprint is the usual SHA-256', async () => {
  expect(await sha256Hex(new Uint8Array(Buffer.from('abc')))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

it('an error of the server is written down without ids', async () => {
  await noteError(t.db, new Request('https://x.test/api/projects/secret-id/images?name=private', { method: 'POST' }), new Error('storage is\nbroken'));
  await noteError(undefined, new Request('https://x.test/media/123'), 'x');
  expect((await t.db.prepare('SELECT page, message, count FROM page_errors').all()).results).toEqual([{ page: 'server', message: 'POST /api/projects storage is broken', count: 1 }]);
});
