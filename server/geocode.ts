// Place search through OpenStreetMap Nominatim. Its policy: no autocomplete,
// at most one request per second for the whole app, cache results, identify
// the app, and show attribution. All of that is enforced here.
import { BRAND } from '../src/lib/brand';
import { AREA_ONLY } from '../src/lib/file';
import { haversineKm, knownPlaces, plain } from '../src/lib/geo';
import { useLimit } from './ratelimit';

export type Place = {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  type?: string;
  country?: string;
  /** OpenStreetMap identity, e.g. "way/427818536". */
  osm?: string;
  /** south, north, west, east */
  bbox?: [number, number, number, number];
};

type NominatimItem = {
  display_name?: string; lat?: string; lon?: string; type?: string; name?: string;
  osm_type?: string; osm_id?: number; boundingbox?: string[]; address?: { country?: string; road?: string; suburb?: string; village?: string; town?: string; city?: string };
};

export const PER_VISITOR = { name: 'search', max: 20, windowSec: 60 };
const PER_APP = { name: 'nominatim', max: 1, windowSec: 1 };
const KEEP_DAYS = 30;

export const normaliseQuery = (q: string | null): string =>
  (q ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 120);

export function toPlaces(items: unknown): Place[] {
  if (!Array.isArray(items)) return [];
  return (items as NominatimItem[]).flatMap((it) => {
    const lat = Number(it.lat);
    const lng = Number(it.lon);
    if (!it.display_name || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    const box = (it.boundingbox ?? []).map(Number);
    return [{
      name: it.name || it.address?.road || it.address?.suburb || it.address?.village || it.address?.town || it.address?.city || it.display_name.split(',')[0],
      displayName: it.display_name,
      lat, lng,
      type: it.type,
      country: it.address?.country,
      osm: it.osm_type && it.osm_id ? `${it.osm_type}/${it.osm_id}` : undefined,
      bbox: box.length === 4 && box.every(Number.isFinite) ? (box as Place['bbox']) : undefined,
    }];
  });
}

export type GeocodeResult = { places: Place[] } | { error: 'busy' | 'unavailable' };

type Sleep = (ms: number) => Promise<void>;
const pause: Sleep = (ms) => new Promise<void>((r) => setTimeout(r, ms));
const SERVER = 'https://nominatim.openstreetmap.org';

/** One question to OpenStreetMap: from the cache when possible, otherwise in the shared queue. */
async function ask(db: D1Database | undefined, key: string | null, path: string, params: Record<string, string>, fetcher: typeof fetch, sleep: Sleep, server = SERVER): Promise<GeocodeResult> {
  if (db && key) {
    const hit = await db
      .prepare(`SELECT results FROM geocode_cache WHERE query = ? AND created_at > datetime('now', '-${KEEP_DAYS} days')`)
      .bind(key).first<{ results: string }>();
    if (hit) return { places: JSON.parse(hit.results) as Place[] };
  }
  let allowed = false;
  for (let attempt = 0; attempt < 4 && !allowed; attempt++) {
    if (attempt) await sleep(1000 - (Date.now() % 1000) + Math.floor(Math.random() * 200));
    allowed = (await useLimit(db, PER_APP, '*')) === 0;
  }
  if (!allowed) return { error: 'busy' };

  const url = `${server}/${path}?${new URLSearchParams({ format: 'jsonv2', addressdetails: '1', 'accept-language': 'en', ...params })}`;
  try {
    const res = await fetcher(url, {
      headers: { 'user-agent': `${BRAND.name}/0.5 (+https://github.com/KtLN2k/blockatlas)`, accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { error: 'unavailable' };
    const data: unknown = await res.json();
    const places = toPlaces(Array.isArray(data) ? data : [data]);
    if (db && key) {
      await db.prepare(`INSERT INTO geocode_cache (query, results) VALUES (?, ?)
        ON CONFLICT(query) DO UPDATE SET results = excluded.results, created_at = datetime('now')`)
        .bind(key, JSON.stringify(places)).run();
    }
    return { places };
  } catch {
    return { error: 'unavailable' };
  }
}

export const geocode = (db: D1Database | undefined, query: string, fetcher: typeof fetch = fetch, sleep: Sleep = pause): Promise<GeocodeResult> =>
  ask(db, query.toLowerCase(), 'search', { limit: '6', q: query }, fetcher, sleep);

/** What stands at a pin that somebody put on the map: the building (18), not its street or district. It may be their home, so neither the spot nor the answer is kept. */
export const whatIsAt = (env: { DB?: D1Database; NOMINATIM?: string }, lat: number, lng: number, fetcher: typeof fetch = fetch, sleep: Sleep = pause): Promise<GeocodeResult> =>
  ask(env.DB, null, 'reverse', { lat: String(lat), lon: String(lng), zoom: '18' }, fetcher, sleep, env.NOMINATIM);

type Spot = { place: string; country: string; lat: number; lng: number; osm: string | null };
/** Two decimals are about a kilometre. The exact spot is never stored. */
export const toArea = (s: { lat: number; lng: number }) => ({ lat: Math.round(s.lat * 100) / 100, lng: Math.round(s.lng * 100) / 100 });
/**
 * Does the pin stand where the place is? A place picked from the search is
 * looked up again by its OpenStreetMap number and must be there. For typed
 * coordinates the country is read from the map, and a person checks the name.
 */
export async function checkSpot(env: { DB?: D1Database; NOMINATIM?: string }, s: Spot, fetcher: typeof fetch = fetch, sleep: Sleep = pause): Promise<{ country: string; flags: string[]; area?: boolean } | { error: string }> {
  const known = knownPlaces.find((k) => plain(k.name) === plain(s.place) && haversineKm(k.lat, k.lng, s.lat, s.lng) < 1);
  if (known) return { country: known.country!, flags: [] };
  const unsure = { country: s.country, flags: ['The place could not be checked on the map. Compare the pin with the name.'] };
  if (s.osm) {
    const [type, id] = s.osm.split('/');
    const found = await ask(env.DB, `lookup ${s.osm}`, 'lookup', { osm_ids: `${type[0].toUpperCase()}${id}` }, fetcher, sleep, env.NOMINATIM);
    const real = 'places' in found ? found.places[0] : undefined;
    if (!real) return unsure;
    const inside = !!real.bbox && s.lat >= real.bbox[0] && s.lat <= real.bbox[1] && s.lng >= real.bbox[2] && s.lng <= real.bbox[3];
    if (!inside && haversineKm(real.lat, real.lng, s.lat, s.lng) > 5) return { error: `The pin does not stand at ${real.name}. Search for the place again and pick it from the list.` };
    const names = [real.name, ...real.displayName.split(',')].map(plain);
    return { country: real.country ?? s.country, ...(AREA_ONLY.test(real.type ?? '') ? { area: true } : {}), flags: names.includes(plain(s.place)) ? [] : [`The name does not match the map, which says ${real.name}.`] };
  }
  const at = await ask(env.DB, `reverse ${s.lat.toFixed(3)},${s.lng.toFixed(3)}`, 'reverse', { lat: String(s.lat), lon: String(s.lng), zoom: '14' }, fetcher, sleep, env.NOMINATIM);
  const real = 'places' in at ? at.places[0] : undefined;
  if (!real?.country) return unsure;
  return { country: real.country, flags: [`The coordinates were typed by hand. The map says ${real.displayName.slice(0, 120)}.`] };
}
