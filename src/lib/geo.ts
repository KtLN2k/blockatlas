import type { Project } from '../data/projects';

export type PlaceResult = {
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

// A few famous places, so suggestions and the "Try" chips need no request.
export const knownPlaces: PlaceResult[] = [
  { name: 'Central Park', displayName: 'Central Park, New York, United States', lat: 40.7829, lng: -73.9654, type: 'park', country: 'United States' },
  { name: 'Eiffel Tower', displayName: 'Eiffel Tower, Paris, France', lat: 48.8584, lng: 2.2945, type: 'landmark', country: 'France' },
  { name: 'Big Ben', displayName: 'Big Ben, London, United Kingdom', lat: 51.5007, lng: -0.1246, type: 'landmark', country: 'United Kingdom' },
  { name: 'Times Square', displayName: 'Times Square, New York, United States', lat: 40.758, lng: -73.9855, type: 'square', country: 'United States' },
  { name: 'Netanya', displayName: 'Netanya, Israel', lat: 32.321, lng: 34.853, type: 'city', country: 'Israel' },
  { name: 'Sydney Opera House', displayName: 'Sydney Opera House, Sydney, Australia', lat: -33.8568, lng: 151.2153, type: 'landmark', country: 'Australia' },
  { name: 'Mount Fuji', displayName: 'Mount Fuji, Japan', lat: 35.3606, lng: 138.7274, type: 'mountain', country: 'Japan' },
  { name: 'Golden Gate Bridge', displayName: 'Golden Gate Bridge, San Francisco, United States', lat: 37.8199, lng: -122.4783, type: 'bridge', country: 'United States' },
  { name: 'Christ the Redeemer', displayName: 'Christ the Redeemer, Rio de Janeiro, Brazil', lat: -22.9519, lng: -43.2105, type: 'landmark', country: 'Brazil' },
  { name: 'Machu Picchu', displayName: 'Machu Picchu, Peru', lat: -13.1631, lng: -72.545, type: 'landmark', country: 'Peru' },
  { name: 'Great Pyramid of Giza', displayName: 'Great Pyramid of Giza, Egypt', lat: 29.9792, lng: 31.1342, type: 'landmark', country: 'Egypt' },
  { name: 'Table Mountain', displayName: 'Table Mountain, Cape Town, South Africa', lat: -33.9628, lng: 18.4098, type: 'mountain', country: 'South Africa' },
  { name: 'Taj Mahal', displayName: 'Taj Mahal, Agra, India', lat: 27.1751, lng: 78.0421, type: 'landmark', country: 'India' },
];

export const suggestPlaces = (query: string): PlaceResult[] => {
  const q = query.trim().toLowerCase();
  return q.length < 2 ? [] : knownPlaces.filter((p) => p.displayName.toLowerCase().includes(q)).slice(0, 5);
};

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Text for comparing: without accents, capitals or punctuation. */
export const plain = (s: string) =>
  s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Is this project a build of exactly this place? Same OpenStreetMap object, or
 * the same name close by. Being near is not enough: Ramat Gan is not Jaffa.
 */
export function isSamePlace(place: PlaceResult, p: Pick<Project, 'osm' | 'lat' | 'lng' | 'place' | 'title'>): boolean {
  if (place.osm && p.osm && place.osm === p.osm) return true;
  const km = haversineKm(place.lat, place.lng, p.lat, p.lng);
  const wanted = plain(place.name);
  if (!wanted) return false;
  const names = [p.place, p.place.split(',')[0], p.title].map(plain);
  // Two sources can put the centre of one city several kilometres apart.
  if (km <= 25 && names.includes(wanted)) return true;
  // "Prague Castle" is the build titled "Prague Castle Hill", when right there.
  return km <= 1 && wanted.includes(' ') && names.some((n) => ` ${n} `.includes(` ${wanted} `));
}

const contains = (b: NonNullable<PlaceResult['bbox']>, p: Project) =>
  p.lat >= b[0] && p.lat <= b[1] && (b[2] <= b[3] ? p.lng >= b[2] && p.lng <= b[3] : p.lng >= b[2] || p.lng <= b[3]);

export type Near = { p: Project; km: number };
/** Splits projects into builds of the place, builds inside its area, and the closest others. */
export function lookAround(place: PlaceResult, projects: Project[]): { exact: Project[]; inside: Near[]; nearby: Near[] } {
  const all = projects
    .map((p) => ({ p, km: haversineKm(place.lat, place.lng, p.lat, p.lng) }))
    .sort((a, b) => a.km - b.km);
  const exact = all.filter(({ p }) => isSamePlace(place, p));
  const rest = all.filter((x) => !exact.includes(x));
  const inside = rest.filter(({ p }) => !!place.bbox && contains(place.bbox, p));
  return { exact: exact.map(({ p }) => p), inside, nearby: rest.filter((x) => !inside.includes(x)).slice(0, 3) };
}

/** Where a point stands on src/art/world.svg, in percent. Same bounds as tools/maps/draw.mjs. */
const north = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
export const onWorld = (p: { lat: number; lng: number }) => ({ left: `${(p.lng + 180) / 3.6}%`, top: `${(100 * (north(76) - north(p.lat))) / (north(76) - north(-56))}%` });

export type SearchOutcome = { places: PlaceResult[] } | { error: string };

async function askPlaces(query: string, signal?: AbortSignal): Promise<SearchOutcome> {
  const failed = { error: 'Place search is not available right now. Please try again in a moment.' };
  try {
    const patience = AbortSignal.timeout(20_000);
    const res = await fetch(`/api/geocode?${query}`, { signal: signal ? AbortSignal.any([signal, patience]) : patience });
    if (!res.headers.get('content-type')?.includes('json')) return failed;
    const data = (await res.json()) as { results?: PlaceResult[]; error?: string };
    return res.ok && data.results ? { places: data.results } : { error: data.error || failed.error };
  } catch (err) {
    if (signal?.aborted) throw err;
    return failed;
  }
}
/** Asks our own server, only when the visitor submits a search. */
export const searchPlaces = (query: string, signal?: AbortSignal) => askPlaces(`q=${encodeURIComponent(query.trim())}`, signal);
/** What stands at a pin on the map. */
export const placeAt = (lat: number, lng: number) => askPlaces(`at=${lat.toFixed(5)},${lng.toFixed(5)}`);

export const placePath = (p: PlaceResult) => {
  const q = new URLSearchParams({ name: p.name, full: p.displayName, lat: String(p.lat), lng: String(p.lng) });
  if (p.country) q.set('country', p.country);
  if (p.osm) q.set('osm', p.osm);
  if (p.bbox) q.set('bbox', p.bbox.join(','));
  return `place?${q}`;
};

/** Reads a place back from a link. Anything malformed or out of range is refused. */
export function placeFromQuery(text: string): PlaceResult | null {
  const q = new URLSearchParams(text);
  const name = q.get('name')?.trim().slice(0, 120);
  const num = (k: string) => (q.get(k)?.trim() ? Number(q.get(k)) : NaN);
  const lat = num('lat');
  const lng = num('lng');
  if (!name || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return null;
  const osm = q.get('osm') ?? '';
  const bbox = (q.get('bbox') ?? '').split(',').map(Number);
  return {
    name, lat, lng,
    displayName: q.get('full')?.trim().slice(0, 300) || name,
    country: q.get('country')?.trim().slice(0, 80) || undefined,
    osm: /^(node|way|relation)\/\d{1,15}$/.test(osm) ? osm : undefined,
    bbox: q.get('bbox') && bbox.length === 4 && bbox.every(Number.isFinite) ? (bbox as PlaceResult['bbox']) : undefined,
  };
}
