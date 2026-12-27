import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { geocode, normaliseQuery, toPlaces, whatIsAt } from '../../server/geocode';
import { useLimit } from '../../server/ratelimit';
import { testDb } from './db';

let t: Awaited<ReturnType<typeof testDb>>;
beforeAll(async () => { t = await testDb(); });
afterAll(() => t.close());

const item = { display_name: 'Central Park, New York', name: 'Central Park', lat: '40.78', lon: '-73.96', osm_type: 'way', osm_id: 427818536, boundingbox: ['40.76', '40.80', '-73.98', '-73.94'], address: { country: 'United States' } };
const answer = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe('rate limit', () => {
  const limit = { name: 'test', max: 3, windowSec: 60 };
  const now = 1_800_000_000_001;
  it('allows the maximum, then asks to wait, then opens again', async () => {
    for (let i = 0; i < 3; i++) expect(await useLimit(t.db, limit, '1.1.1.1', now)).toBe(0);
    expect(await useLimit(t.db, limit, '1.1.1.1', now)).toBeGreaterThan(0);
    expect(await useLimit(t.db, limit, '2.2.2.2', now)).toBe(0);
    expect(await useLimit(t.db, limit, '1.1.1.1', now + 60_000)).toBe(0);
  });
  it('never stores the address', async () => {
    const { results } = await t.db.prepare('SELECT key FROM rate_limits').all<{ key: string }>();
    expect(results.length).toBeGreaterThan(0);
    expect(JSON.stringify(results)).not.toContain('1.1.1.1');
  });
  it('counts parallel requests exactly', async () => {
    const out = await Promise.all(Array.from({ length: 10 }, () => useLimit(t.db, { ...limit, name: 'par' }, '*', now)));
    expect(out.filter((w) => w === 0)).toHaveLength(3);
  });
  it('also works without a database', async () => {
    for (let i = 0; i < 3; i++) expect(await useLimit(undefined, limit, 'x', now)).toBe(0);
    expect(await useLimit(undefined, limit, 'x', now)).toBeGreaterThan(0);
  });
});

describe('geocode', () => {
  it('asks once, then answers from the cache', async () => {
    const f = answer([item]);
    const first = await geocode(t.db, 'Central Park', f);
    expect(first).toEqual({ places: [{ name: 'Central Park', displayName: 'Central Park, New York', lat: 40.78, lng: -73.96, type: undefined, country: 'United States', osm: 'way/427818536', bbox: [40.76, 40.8, -73.98, -73.94] }] });
    expect(await geocode(t.db, 'central park', f)).toMatchObject({ places: [{ osm: 'way/427818536' }] });
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('never sends two requests in one second', async () => {
    const times: number[] = [];
    const f = vi.fn(async () => { times.push(Math.floor(Date.now() / 1000)); return new Response('[]'); }) as unknown as typeof fetch;
    await Promise.all(['one', 'two', 'three'].map((q) => geocode(t.db, q, f)));
    expect(new Set(times).size).toBe(times.length);
  });
  it('does not cache a failure', async () => {
    expect(await geocode(t.db, 'broken', answer({}, 500))).toEqual({ error: 'unavailable' });
    expect(await geocode(t.db, 'broken', answer([item]))).toHaveProperty('places');
  });
  it('ignores malformed answers', () => {
    expect(toPlaces({ error: 'x' })).toEqual([]);
    expect(toPlaces([{ display_name: 'x', lat: 'north', lon: '1' }])).toEqual([]);
  });
  it('tidies the query', () => {
    expect(normaliseQuery('  Central \n  Park ')).toBe('Central Park');
    expect(normaliseQuery('a'.repeat(500))).toHaveLength(120);
    expect(normaliseQuery(null)).toBe('');
  });
});

describe('what stands at a pin', () => {
  it('falls back to the street when a house has no name, and keeps nothing', async () => {
    await t.db.prepare('DELETE FROM rate_limits').run();
    const asked = answer({ ...item, name: '', display_name: '7, Mill Lane, Haifa, Israel', osm_id: 5, address: { road: 'Mill Lane', city: 'Haifa', country: 'Israel' } });
    expect(await whatIsAt({ DB: t.db }, 32.81234, 34.98765, asked)).toMatchObject({ places: [{ name: 'Mill Lane', country: 'Israel' }] });
    const { results } = await t.db.prepare('SELECT * FROM geocode_cache').all();
    expect(JSON.stringify(results)).not.toMatch(/32\.81|Mill Lane/);
  });
  it('an empty sea is an empty answer, not a fault', async () => {
    const out = await whatIsAt({}, 0.5, -30.5, answer({ error: 'Unable to geocode' }));
    expect(out).toEqual({ places: [] });
  });
});
