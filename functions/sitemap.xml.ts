import type { Env } from '../server/http';
import { EXAMPLE_IDS } from '../server/pages';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const { origin } = new URL(request.url);
  const rows = (await env.DB?.prepare("SELECT p.id, date(p.published_at) AS day FROM projects p JOIN users u ON u.id = p.user_id WHERE p.status = 'published' AND u.status = 'active' ORDER BY p.published_at DESC LIMIT 5000").all<{ id: string; day: string }>())?.results ?? [];
  const url = (path: string, day?: string) => `<url><loc>${origin}/${path}</loc>${day ? `<lastmod>${day}</lastmod>` : ''}</url>`;
  const list = [...['', 'projects', 'map', 'join', 'privacy', 'terms', 'copyright'].map((p) => url(p)), ...EXAMPLE_IDS.map((id) => url(`project/${id}`)), ...rows.map((r) => url(`project/${encodeURIComponent(r.id)}`, r.day))];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${list.join('')}</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
