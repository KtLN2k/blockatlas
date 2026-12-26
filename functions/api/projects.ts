// Cloudflare Pages Function. Bind D1 as DB in wrangler.toml / Pages settings.
// Without the binding the frontend keeps projects in the browser, so the site
// works on any static host; with D1 bound, uploads persist for everyone.
type Env = { DB?: D1Database };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.DB) return json({ projects: [], note: 'D1 not bound yet — frontend uses seed + local data.' });
  const q = new URL(request.url).searchParams.get('q')?.trim();
  const base = `SELECT p.*, COUNT(l.user_id) AS likes FROM projects p
    LEFT JOIN likes l ON l.project_id = p.id WHERE p.status = 'published'`;
  const stmt = q
    ? env.DB.prepare(`${base} AND (p.title LIKE ? OR p.place LIKE ? OR p.country LIKE ? OR p.builder_name LIKE ?)
        GROUP BY p.id ORDER BY p.created_at DESC LIMIT 100`).bind(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`)
    : env.DB.prepare(`${base} GROUP BY p.id ORDER BY p.created_at DESC LIMIT 100`);
  const { results } = await stmt.all();
  return json({ projects: results });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.DB) return json({ error: 'D1 not bound yet' }, 501);
  const b: any = await request.json().catch(() => null);
  const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const title = clean(b?.title, 120);
  const place = clean(b?.place, 120);
  const country = clean(b?.country, 80);
  const builder = clean(b?.builder_name, 40);
  const downloadUrl = clean(b?.download_url, 500);
  if (!title || !place || !country || !builder ||
      typeof b?.lat !== 'number' || typeof b?.lng !== 'number' ||
      b.lat < -90 || b.lat > 90 || b.lng < -180 || b.lng > 180)
    return json({ error: 'Missing or invalid fields' }, 400);
  if (downloadUrl && !downloadUrl.startsWith('https://'))
    return json({ error: 'download_url must be https' }, 400);
  const id = crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO projects
    (id, title, place, country, builder_name, lat, lng, story, tag, game, scale, download_url, image_key, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`)
    .bind(id, title, place, country, builder, b.lat, b.lng,
      clean(b.story, 2000), clean(b.tag, 40) || 'Landmark',
      clean(b.game, 60) || null, clean(b.scale, 20) || null,
      downloadUrl || null, clean(b.image_key, 300) || null)
    .run();
  return json({ id }, 201);
};
