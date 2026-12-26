import { fail, json, type Api } from '../../../server/http';
import { nameKey } from '../../../server/profile';

/** The public part of a builder's profile. */
export const onRequestGet: Api = async ({ env, params }) => {
  let name: string;
  try { name = decodeURIComponent(String(params.name)); } catch { return fail('No builder has that name.', 404); }
  const builder = await env.DB?.prepare("SELECT name, bio, location, color FROM users WHERE name_key = ? AND status = 'active'").bind(nameKey(name).slice(0, 60)).first();
  return builder ? json({ builder }) : fail('No builder has that name.', 404);
};
