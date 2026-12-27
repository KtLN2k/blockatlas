import type { Env } from '../server/http';
import { PUBLIC } from '../server/projects';
import { seedProjects } from '../src/data/projects';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const { origin } = new URL(request.url);
  const rows = (await env.DB?.prepare(`SELECT p.id, date(p.published_at) AS day FROM projects p JOIN users u ON u.id = p.user_id WHERE ${PUBLIC} ORDER BY p.published_at DESC LIMIT 5000`).all<{ id: string; day: string }>())?.results ?? [];
  const people = (await env.DB?.prepare(`SELECT DISTINCT u.name FROM projects p JOIN users u ON u.id = p.user_id WHERE ${PUBLIC} LIMIT 5000`).all<{ name: string }>())?.results ?? [];
  const builders = [...new Set([...seedProjects.map((p) => p.builder), ...people.map((p) => p.name)])];
  const url = (path: string, day?: string) => `<url><loc>${origin}/${path}</loc>${day ? `<lastmod>${day}</lastmod>` : ''}</url>`;
  const list = [...['', 'guide', 'about', 'projects', 'map', 'upload', 'join', 'privacy', 'terms', 'copyright', 'credits', 'contact', 'rules'].map((p) => url(p)), ...seedProjects.map(({ id }) => url(`project/${id}`)), ...rows.map((r) => url(`project/${encodeURIComponent(r.id)}`, r.day)), ...builders.map((b) => url(`builder/${encodeURIComponent(b)}`))];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${list.join('')}</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
