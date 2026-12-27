// Place search through OpenStreetMap Nominatim. Its policy: no autocomplete,
// at most one request per second for the whole app, cache results, identify
// the app, and show attribution. All of that is enforced here.
import { BRAND } from '../src/lib/brand';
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
  osm_type?: string; osm_id?: number; boundingbox?: string[]; address?: { country?: string };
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
      name: it.name || it.display_name.split(',')[0],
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

export async function geocode(db: D1Database | undefined, query: string, fetcher: typeof fetch = fetch,
  sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))): Promise<GeocodeResult> {
  const key = query.toLowerCase();
  if (db) {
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

  const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({
    format: 'jsonv2', limit: '6', addressdetails: '1', 'accept-language': 'en', q: query,
  })}`;
  try {
    const res = await fetcher(url, {
      headers: { 'user-agent': `${BRAND.name}/0.4 (+https://github.com/KtLN2k/blockatlas)`, accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { error: 'unavailable' };
    const places = toPlaces(await res.json());
    if (db) {
      await db.prepare(`INSERT INTO geocode_cache (query, results) VALUES (?, ?)
        ON CONFLICT(query) DO UPDATE SET results = excluded.results, created_at = datetime('now')`)
        .bind(key, JSON.stringify(places)).run();
    }
    return { places };
  } catch {
    return { error: 'unavailable' };
  }
}
