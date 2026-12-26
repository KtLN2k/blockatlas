// Cloudflare Pages Function: place search proxy.
// Uses OpenStreetMap Nominatim (free, no key) with a proper User-Agent and
// edge caching, so "Central Park, New York" resolves to real coordinates.
export const onRequestGet: PagesFunction = async ({ request }) => {
  const q = new URL(request.url).searchParams.get('q')?.trim();
  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' },
    });
  if (!q || q.length < 3) return json({ results: [] });
  const upstream = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&q=${encodeURIComponent(q)}`;
  const res = await fetch(upstream, {
    headers: { 'user-agent': 'BlockAtlas/0.2 (community voxel showcase; contact via github.com/KtLN2k/blockatlas)', accept: 'application/json' },
    cf: { cacheTtl: 86400, cacheEverything: true },
  } as RequestInit);
  if (!res.ok) return json({ results: [], error: `geocoder ${res.status}` }, 502);
  return json({ results: await res.json() });
};
