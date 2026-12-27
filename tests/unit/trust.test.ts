import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { checkSpot, toArea } from '../../server/geocode';
import { seedProjects } from '../../src/data/projects';
import { fileFacts, isArea } from '../../src/lib/file';
import { historyOf, isTrusted, TRUST } from '../../server/trust';
import { fromCamera } from '../../src/lib/picture';
import { testDb } from './db';

let t: Awaited<ReturnType<typeof testDb>>;
beforeAll(async () => { t = await testDb(); await t.db.prepare("INSERT INTO users (id, google_sub) VALUES ('u', 'g')").run(); });
afterAll(() => t.close());

const add = (id: string, status: string, auto = 0) => t.db.prepare("INSERT INTO projects (id, user_id, title, place, country, lat, lng, tag, game, status, auto) VALUES (?, 'u', 't', 'x', 'y', 1, 1, 'City', 'Minecraft Java', ?, ?)").bind(id, status, auto).run();

it('trust needs builds that a person approved, and one removal ends it', async () => {
  for (const [i, s] of ['published', 'published', 'pending', 'rejected', 'draft'].entries()) await add(`p${i}`, s);
  await add('alone', 'published', 1);
  expect(isTrusted(await historyOf(t.db, 'u'))).toBe(false); // the one published alone does not count
  await add('p9', 'published');
  const h = await historyOf(t.db, 'u');
  expect(h).toMatchObject({ approved: TRUST.approved, published: 4, rejected: 1, strikes: 0 });
  expect(isTrusted(h)).toBe(true);
  await t.db.prepare("UPDATE users SET strikes = 1 WHERE id = 'u'").run();
  expect(isTrusted(await historyOf(t.db, 'u'))).toBe(false);
});
it('the rules page names the same number as the server', () => {
  expect(readFileSync('src/pages/Legal.tsx', 'utf8')).toContain(`export const TRUSTED_AFTER = ${TRUST.approved};`);
});

const prague = { osm_type: 'relation', osm_id: 435514, name: 'Prague', display_name: 'Prague, Czechia', lat: '50.0874', lon: '14.4212', boundingbox: ['49.94', '50.17', '14.22', '14.70'], address: { country: 'Czechia' } };
const answer = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
const spot = { place: 'Prague', country: 'Nowhere', lat: 50.1, lng: 14.4, osm: 'relation/435514' };
const go = (s: Partial<typeof spot> | { osm: null }, f: typeof fetch) => checkSpot({}, { ...spot, ...s }, f);

it('a place from the search has to stand where the map has it', async () => {
  expect(await go({}, answer([prague]))).toEqual({ country: 'Czechia', flags: [] });
  expect(await go({ lat: 32, lng: 34 }, answer([prague]))).toHaveProperty('error');
  expect(await go({ place: 'My cool house' }, answer([prague]))).toMatchObject({ flags: [expect.stringContaining('does not match the map, which says Prague')] });
});
it('homes and schools are pinned to their area only', async () => {
  for (const type of ['school', 'kindergarten', 'house', 'apartments']) expect(await go({}, answer([{ ...prague, type }])), type).toMatchObject({ area: true });
  expect(await go({}, answer([{ ...prague, type: 'castle' }]))).not.toHaveProperty('area');
  expect(toArea({ lat: 50.08741, lng: -14.42128 })).toEqual({ lat: 50.09, lng: -14.42 });
  expect(isArea(50.09, -14.42)).toBe(true);
  expect(isArea(50.0874, 14.4212)).toBe(false);
  for (const id of ['shenzhen-middle-school', 'sofia-applied-arts']) { const p = seedProjects.find((x) => x.id === id)!; expect(isArea(p.lat, p.lng), id).toBe(true); expect(p.osm, id).toBeUndefined(); expect(p.story, id).not.toMatch(/street|boulevard|avenue|road/i); }
});
it('a download says what it is and what it takes', () => {
  const facts = (name: string, game = 'Minecraft Java', version?: string) => fileFacts({ world: { name, bytes: 5_000_000 }, game, version })!;
  expect(facts('a.zip', 'Minecraft Java', '1.15.2')).toMatchObject({ kind: 'World', version: 'Java 1.15.2', size: '4.8 MB', needs: 'Your own Minecraft Java, version 1.15.2 or newer' });
  for (const n of ['a.schem', 'a.schematic', 'a.litematic']) expect(facts(n), n).toMatchObject({ kind: 'Schematic', needs: expect.stringContaining('WorldEdit or Litematica') });
  expect(facts('a.mcworld', 'Minecraft Bedrock')).toMatchObject({ kind: 'World', needs: 'Your own Minecraft Bedrock' });
  expect(fileFacts({})).toBeNull();
});
it('typed coordinates get their country from the map and a look by a person', async () => {
  expect(await go({ osm: null }, answer(prague))).toEqual({ country: 'Czechia', flags: [expect.stringContaining('typed by hand. The map says Prague, Czechia')] });
});
it('when the map does not answer, a person has to compare', async () => {
  for (const f of [answer({}, 500), answer([]), vi.fn(async () => { throw new Error('offline'); }) as unknown as typeof fetch]) expect(await go({}, f)).toMatchObject({ country: 'Nowhere', flags: [expect.stringContaining('could not be checked')] });
});
it('the famous places need no question', async () => {
  const f = answer([]);
  expect(await go({ place: 'Central Park', lat: 40.7829, lng: -73.9654, osm: null }, f)).toEqual({ country: 'United States', flags: [] });
  expect(f).not.toHaveBeenCalled();
});
it('a camera photo is told apart from a screenshot', () => {
  expect(fromCamera(new Uint8Array(readFileSync('tests/unit/with-gps.jpg')))).toBe(true);
  expect(fromCamera(new Uint8Array(readFileSync('tests/unit/shot.jpg')))).toBe(false);
  expect(fromCamera(new Uint8Array([0xff, 0xd8, 0xff, 0xe1]))).toBe(false);
});
