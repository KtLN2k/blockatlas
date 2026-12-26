// Cloudflare Pages Function. Bind D1 as DB in wrangler.toml / Pages settings.
type Env = { DB?: D1Database };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  if (!env.DB) return json({ projects: [], note: 'D1 not bound yet — frontend uses seed data.' });
  const { results } = await env.DB.prepare(
    `SELECT p.*, COUNT(l.user_id) AS likes FROM projects p
     LEFT JOIN likes l ON l.project_id=p.id WHERE p.status='published'
     GROUP BY p.id ORDER BY p.created_at DESC LIMIT 100`).all();
  return json({ projects: results });
};
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.DB) return json({ error: 'D1 not bound yet' }, 501);
  const b: any = await request.json().catch(() => null);
  if (!b?.title || !b?.place || !b?.country || !b?.builder_name ||
      typeof b.lat !== 'number' || typeof b.lng !== 'number' ||
      b.lat < -90 || b.lat > 90 || b.lng < -180 || b.lng > 180)
    return json({ error: 'Missing or invalid fields' }, 400);
  const id = crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO projects
    (id,title,place,country,builder_name,lat,lng,story,image_key)
    VALUES (?,?,?,?,?,?,?,?,?)`)
    .bind(id,b.title,b.place,b.country,b.builder_name,b.lat,b.lng,b.story??'',b.image_key??null).run();
  return json({ id }, 201);
};
