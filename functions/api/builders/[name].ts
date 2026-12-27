import { fail, json, type Api } from '../../../server/http';
import { nameKey } from '../../../server/profile';
import { listProjects, PUBLIC } from '../../../server/projects';
import { historyOf, isTrusted } from '../../../server/trust';

/** The public part of a builder's profile, with every published place. */
export const onRequestGet: Api = async ({ env, data, params }) => {
  let name: string;
  try { name = decodeURIComponent(String(params.name)); } catch { return fail('No builder has that name.', 404); }
  const builder = await env.DB?.prepare("SELECT id, name, bio, location, color FROM users WHERE name_key = ? AND status = 'active'").bind(nameKey(name).slice(0, 60)).first<{ id: string; name: string; bio: string; location: string; color: string }>();
  if (!builder) return fail('No builder has that name.', 404);
  const { id, ...shown } = builder;
  const [history, sums, projects] = await Promise.all([
    historyOf(env.DB!, id),
    env.DB!.prepare("SELECT COALESCE(SUM(w.downloads), 0) AS downloads, (SELECT COUNT(*) FROM likes l JOIN projects q ON q.id = l.project_id WHERE q.user_id = ?1 AND q.status = 'published') AS likes FROM worlds w JOIN projects p ON p.id = w.project_id WHERE p.user_id = ?1 AND p.status = 'published'").bind(id).first<{ downloads: number; likes: number }>(),
    listProjects(env.DB!, data.user, `${PUBLIC} AND p.user_id = ?2`, [id]),
  ]);
  return json({ builder: { ...shown, since: history.since.slice(0, 4), places: history.published, trusted: isTrusted(history), ...sums }, projects });
};
