import { deleteFiles } from '../../../../server/files';
import { checkSpot, toArea } from '../../../../server/geocode';
import { fail, json, readJson, type Api } from '../../../../server/http';
import { checkProject, deleteProject, findProject } from '../../../../server/projects';
import { useLimit } from '../../../../server/ratelimit';

export const onRequestGet: Api = async ({ env, data, params }) => {
  const project = env.DB && (await findProject(env.DB, data.user, String(params.id)));
  return project ? json({ project }) : fail('We can’t find that project.', 404);
};
/** Changes a draft, or one that needs changes, and opens it for new files. `keep` lists the pictures that stay. */
export const onRequestPut: Api = async ({ request, env, data, params }) => {
  if (!data.user || data.user.status !== 'active' || !env.DB) return fail('Please sign in first.', 401);
  const id = String(params.id);
  const body = await readJson(request);
  if (!body) return fail('That did not arrive in one piece. Please try again.', 400);
  const p = checkProject(body);
  if ('error' in p) return fail(p.error, 400);
  const keep = Array.isArray(body.keep) ? body.keep.filter((k): k is string => typeof k === 'string').slice(0, 20) : [];
  if (await useLimit(env.DB, { name: 'edit', max: 40, windowSec: 86_400 }, data.user.id)) return fail('That is a lot of changes for one day. Please continue tomorrow.', 429);
  const spot = await checkSpot(env, p);
  if ('error' in spot) return fail(spot.error, 400);
  if (p.area || spot.area) Object.assign(p, toArea(p));
  // A fresh date, because drafts that lie around for two days are cleared.
  const row = await env.DB.prepare(`UPDATE projects SET status = 'draft', created_at = datetime('now'), title = ?3, place = ?4, country = ?5, lat = ?6, lng = ?7, osm = ?8, tag = ?9, game = ?10, scale = ?11, story = ?12, flags = ?13
    WHERE id = ?1 AND user_id = ?2 AND status IN ('draft', 'rejected') RETURNING id`).bind(id, data.user.id, p.title, p.place, spot.country, p.lat, p.lng, p.osm, p.tag, p.game, p.scale, p.story, JSON.stringify(spot.flags)).first();
  if (!row) return fail('Only a draft, or a place that needs changes, can be changed.', 409);
  const gone = await env.DB.prepare('DELETE FROM images WHERE project_id = ?1 AND id NOT IN (SELECT value FROM json_each(?2)) RETURNING id').bind(id, JSON.stringify(keep)).all<{ id: string }>();
  await deleteFiles(env, gone.results.map((i) => `image/${i.id}`));
  return json({ id });
};
export const onRequestDelete: Api = async ({ env, data, params }) => {
  const project = env.DB && data.user && (await findProject(env.DB, data.user, String(params.id)));
  if (!project || !project.mine) return fail('We can’t find that project.', 404);
  await deleteProject(env, String(params.id));
  return json({ ok: true });
};
