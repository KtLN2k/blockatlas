import { checkSpot, toArea } from '../../../server/geocode';
import { fail, json, readJson, type Api } from '../../../server/http';
import { canStore, deleteFiles } from '../../../server/files';
import { checkProject, LIST_SECONDS, listCache, listKey, listProjects, newId, PUBLIC } from '../../../server/projects';
import { clientIp, useLimit } from '../../../server/ratelimit';

/** The newest thousand projects, or with ?near=lat,lng every one within about 50 km. */
export const onRequestGet: Api = async ({ request, env, data, waitUntil }) => {
  if (!env.DB) return json({ projects: [] });
  const near = new URL(request.url).searchParams.get('near');
  if (near === null) {
    const stored = data.user ? undefined : await listCache().match(listKey(request));
    if (stored) return new Response(stored.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    const list = await listProjects(env.DB, data.user, PUBLIC, [], 'p.published_at DESC', 1000);
    const projects = list.map((p) => ({ ...p, story: shorten(String(p.story)) }));
    if (!data.user) waitUntil(listCache().put(listKey(request), json({ projects }, 200, { 'cache-control': `public, max-age=${LIST_SECONDS}` })));
    return json({ projects });
  }
  if (await useLimit(undefined, { name: 'near', max: 60, windowSec: 60 }, clientIp(request))) return fail('Too many searches. Please wait a moment.', 429);
  const [lat, lng] = near.split(',').map((n) => (n.trim() ? Number(n) : NaN));
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return fail('The coordinates are not valid.', 400);
  const dLat = 0.45;
  const dLng = Math.min(180, dLat / Math.max(0.01, Math.cos((lat * Math.PI) / 180)));
  // Longitudes wrap at 180, so the distance is taken the short way round.
  return json({ projects: await listProjects(env.DB, data.user, `${PUBLIC} AND abs(p.lat - ?2) <= ?4 AND min(abs(p.lng - ?3), 360 - abs(p.lng - ?3)) <= ?5`, [lat, lng, dLat, dLng], 'abs(p.lat - ?2) + abs(p.lng - ?3)', 100) });
};
const shorten = (story: string) => (story.length > 240 ? `${story.slice(0, 239)}…` : story);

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
  const spot = await checkSpot(env, p);
  if ('error' in spot) return fail(spot.error, 400);
  if (p.area || spot.area) Object.assign(p, toArea(p));
  const id = newId(p.title);
  await env.DB.prepare('INSERT INTO projects (id, user_id, title, place, country, lat, lng, osm, tag, game, scale, story, flags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, data.user.id, p.title, p.place, spot.country, p.lat, p.lng, p.osm, p.tag, p.game, p.scale, p.story, JSON.stringify(spot.flags)).run();
  return json({ id }, 201);
};
