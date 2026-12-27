import { fail, json, type Api } from '../../../server/http';
import { nameKey } from '../../../server/profile';
import { listProjects, PUBLIC } from '../../../server/projects';

/** The public part of a builder's profile, with every published place. */
export const onRequestGet: Api = async ({ env, data, params }) => {
  let name: string;
  try { name = decodeURIComponent(String(params.name)); } catch { return fail('No builder has that name.', 404); }
  const builder = await env.DB?.prepare("SELECT name, bio, location, color FROM users WHERE name_key = ? AND status = 'active'").bind(nameKey(name).slice(0, 60)).first<{ name: string }>();
  return builder ? json({ builder, projects: await listProjects(env.DB!, data.user, `${PUBLIC} AND u.name = ?2`, [builder.name]) }) : fail('No builder has that name.', 404);
};
