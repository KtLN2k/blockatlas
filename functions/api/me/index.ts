import { canStore, deleteFiles, maxWorld } from '../../../server/files';
import { fail, json, readJson, type Api } from '../../../server/http';
import { checkProfile, nameKey } from '../../../server/profile';
import { fileKeys, isModerator } from '../../../server/projects';
import { useLimit } from '../../../server/ratelimit';
import { endSession } from '../../../server/session';

export const onRequestGet: Api = async ({ env, data }) =>
  json({ user: data.user, waiting: isModerator(data.user) ? (await env.DB!.prepare("SELECT (SELECT COUNT(*) FROM projects WHERE status = 'pending') + (SELECT COUNT(*) FROM reports WHERE status = 'open') + (SELECT COUNT(*) FROM comments WHERE status = 'pending' OR (status = 'visible' AND reports > 0)) + (SELECT COUNT(*) FROM messages WHERE status = 'open' AND ? = 'owner') AS n").bind(data.user!.role).first<{ n: number }>())!.n : undefined, signIn: !!(env.DB && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), uploads: canStore(env), maxWorldMb: maxWorld(env) / 1024 / 1024 });

export const onRequestPut: Api = async ({ request, env, data }) => {
  if (!data.user || !env.DB) return fail('Please sign in first.', 401);
  if (data.user.status !== 'active') return fail('This account is suspended.', 403);
  const body = await readJson(request);
  if (!body) return fail('That did not arrive in one piece. Please try again.', 400);
  const p = checkProfile(body);
  if ('error' in p) return fail(p.error, 400);
  if (!data.user.name && body.terms !== true) return fail('Please accept the terms first.', 400);
  if (await useLimit(env.DB, { name: 'profile', max: 30, windowSec: 86_400 }, data.user.id)) return fail('That is a lot of changes for one day. Please continue tomorrow.', 429);
  try {
    const user = await env.DB.prepare(`UPDATE users SET name = ?, name_key = ?, bio = ?, location = ?, color = ?, terms_at = COALESCE(terms_at, datetime('now'))
      WHERE id = ? RETURNING id, name, bio, location, color, role, status, created_at`)
      .bind(p.name, nameKey(p.name), p.bio, p.location, p.color, data.user.id).first();
    return json({ user });
  } catch (err) {
    if (String(err).includes('UNIQUE')) return fail('That name is taken. Please pick another.', 409);
    throw err;
  }
};

/** Removes the account and everything that belongs to it. */
export const onRequestDelete: Api = async ({ request, env, data }) => {
  if (!data.user || !env.DB) return fail('Please sign in first.', 401);
  const keys = await fileKeys(env.DB, 'user_id', data.user.id);
  const cookie = await endSession(env.DB, request);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(data.user.id),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(data.user.id),
  ]);
  await deleteFiles(env, keys);
  return json({ ok: true }, 200, { 'set-cookie': cookie });
};
