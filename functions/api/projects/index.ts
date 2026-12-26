import { fail, json, readJson, type Api } from '../../../server/http';
import { canStore, deleteFiles } from '../../../server/files';
import { checkProject, listProjects, newId, PUBLIC } from '../../../server/projects';
import { useLimit } from '../../../server/ratelimit';

export const onRequestGet: Api = async ({ env, data }) => json({ projects: env.DB ? await listProjects(env.DB, data.user, PUBLIC) : [] });

/** Starts a draft. Pictures and the world file follow, then it is sent for review. */
export const onRequestPost: Api = async ({ request, env, data }) => {
  if (!data.user?.name || !env.DB) return fail('Please sign in and pick a builder name first.', 401);
  if (data.user.status !== 'active') return fail('This account is suspended.', 403);
  if (!canStore(env)) return fail('Uploads are not open yet.', 503);
  const body = await readJson(request);
  if (!body) return fail('That did not arrive in one piece. Please try again.', 400);
  const p = checkProject(body);
  if ('error' in p) return fail(p.error, 400);
  if (await useLimit(env.DB, { name: 'project', max: 10, windowSec: 86_400 }, data.user.id)) return fail('That is a lot of places for one day. Please continue tomorrow.', 429);
  // Drafts that were never finished are cleared after two days.
  const stale = await env.DB.prepare("SELECT 'image/' || i.id AS k FROM images i JOIN projects p ON p.id = i.project_id WHERE p.user_id = ?1 AND p.status = 'draft' AND p.created_at < datetime('now', '-2 days') UNION ALL SELECT 'world/' || w.id FROM worlds w JOIN projects p ON p.id = w.project_id WHERE p.user_id = ?1 AND p.status = 'draft' AND p.created_at < datetime('now', '-2 days')").bind(data.user.id).all<{ k: string }>();
  await env.DB.prepare("DELETE FROM projects WHERE user_id = ? AND status = 'draft' AND created_at < datetime('now', '-2 days')").bind(data.user.id).run();
  await deleteFiles(env, stale.results.map((r) => r.k));
  const waiting = await env.DB.prepare("SELECT COUNT(*) AS n FROM projects WHERE user_id = ? AND status IN ('draft', 'pending')").bind(data.user.id).first<{ n: number }>();
  if (waiting!.n >= 5) return fail('You already have five places waiting. Finish or delete one first.', 409);
  const id = newId(p.title);
  await env.DB.prepare('INSERT INTO projects (id, user_id, title, place, country, lat, lng, osm, tag, game, scale, story) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, data.user.id, p.title, p.place, p.country, p.lat, p.lng, p.osm, p.tag, p.game, p.scale, p.story).run();
  return json({ id }, 201);
};
