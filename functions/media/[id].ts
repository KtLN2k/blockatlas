import { getFile } from '../../server/files';
import type { Env } from '../../server/http';
import { isModerator } from '../../server/projects';
import { currentUser } from '../../server/session';

/** A screenshot. Public once its project is published; before that only its builder and moderators see it. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env, params, waitUntil }) => {
  const id = String(params.id);
  const gone = new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  if (!env.DB || !/^[0-9a-f-]{36}$/.test(id)) return gone;
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(new URL(`/media/${id}`, request.url));
  const hit = await cache.match(key);
  if (hit) return hit;
  const row = await env.DB.prepare('SELECT p.status, p.user_id, u.status AS account FROM images i JOIN projects p ON p.id = i.project_id JOIN users u ON u.id = p.user_id WHERE i.id = ?').bind(id).first<{ status: string; user_id: string; account: string }>();
  if (!row) return gone;
  const open = row.status === 'published' && row.account === 'active';
  if (!open) {
    const user = await currentUser(env.DB, request);
    if (!user || (user.id !== row.user_id && !isModerator(user))) return gone;
  }
  const body = await getFile(env, `image/${id}`);
  if (!body) return gone;
  const res = new Response(body, { headers: {
    'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin',
    'cache-control': open ? 'public, max-age=3600' : 'private, no-store',
  } });
  if (open) waitUntil(cache.put(key, res.clone()));
  return res;
};
