import type { Project } from '../data/projects';

export type PlaceResult = {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  type?: string;
  country?: string;
};

// Well-known places resolve instantly (and offline). Everything else goes to
// OpenStreetMap Nominatim geocoding — real places, real coordinates.
export const knownPlaces: PlaceResult[] = [
  { name: 'Central Park', displayName: 'Central Park, New York, United States', lat: 40.7829, lng: -73.9654, type: 'park', country: 'United States' },
  { name: 'Eiffel Tower', displayName: 'Eiffel Tower, Paris, France', lat: 48.8584, lng: 2.2945, type: 'landmark', country: 'France' },
  { name: 'Big Ben', displayName: 'Big Ben, London, United Kingdom', lat: 51.5007, lng: -0.1246, type: 'landmark', country: 'United Kingdom' },
  { name: 'Times Square', displayName: 'Times Square, New York, United States', lat: 40.758, lng: -73.9855, type: 'square', country: 'United States' },
  { name: 'Netanya', displayName: 'Netanya, Israel', lat: 32.321, lng: 34.853, type: 'city', country: 'Israel' },
  { name: 'Jerusalem Old City', displayName: 'Old City, Jerusalem', lat: 31.7767, lng: 35.2345, type: 'historic', country: 'Israel' },
  { name: 'Sydney Opera House', displayName: 'Sydney Opera House, Australia', lat: -33.8568, lng: 151.2153, type: 'landmark', country: 'Australia' },
  { name: 'Mount Fuji', displayName: 'Mount Fuji, Japan', lat: 35.3606, lng: 138.7274, type: 'mountain', country: 'Japan' },
];

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Projects that "are" this place: same name, or pinned within 25 km. */
export function projectsAtPlace(place: PlaceResult, projects: Project[]): Project[] {
  const needle = place.name.toLowerCase();
  return projects
    .map((p) => ({ p, km: haversineKm(place.lat, place.lng, p.lat, p.lng) }))
    .filter(({ p, km }) => km <= 25 || p.place.toLowerCase().includes(needle) || p.title.toLowerCase().includes(needle))
    .sort((a, b) => a.km - b.km)
    .map(({ p }) => p);
}

type NominatimItem = { display_name: string; lat: string; lon: string; type?: string; name?: string; address?: { country?: string } };

export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const q = query.trim();
  if (!q) return [];
  const local = knownPlaces.filter((p) => p.displayName.toLowerCase().includes(q.toLowerCase()));
  // Try our own Pages Function first (adds caching + a proper User-Agent),
  // then Nominatim directly (works on any static host), then local matches.
  for (const url of [
    `/api/geocode?q=${encodeURIComponent(q)}`,
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&q=${encodeURIComponent(q)}`,
  ]) {
    try {
      const res = await fetch(url, { headers: { accept: 'application/json' } });
      if (!res.ok) continue;
      const data = (await res.json()) as NominatimItem[] | { results?: NominatimItem[] };
      const items = Array.isArray(data) ? data : data.results ?? [];
      if (!items.length) continue;
      const remote: PlaceResult[] = items.map((it) => ({
        name: it.name || it.display_name.split(',')[0],
        displayName: it.display_name,
        lat: Number(it.lat),
        lng: Number(it.lon),
        type: it.type,
        country: it.address?.country,
      })).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
      const seen = new Set<string>();
      return [...local, ...remote].filter((p) => {
        const key = `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, 6);
    } catch {
      // fall through to the next source
    }
  }
  return local;
}
