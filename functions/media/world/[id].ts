import { getFile } from '../../../server/files';
import { noteError, type Env } from '../../../server/http';
import { isModerator } from '../../../server/projects';
import { clientIp, useLimit } from '../../../server/ratelimit';
import { currentUser } from '../../../server/session';

/** A world file, always sent as a download and never opened as a page. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env, params, waitUntil }) => {
  const id = String(params.id);
  const say = (text: string, status: number) => new Response(text, { status, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' } });
  if (!env.DB || !/^[0-9a-f-]{36}$/.test(id)) return say('Not found', 404);
  if (await useLimit(env.DB, { name: 'download', max: 30, windowSec: 3600 }, clientIp(request))) return say('Too many downloads. Please try again in an hour.', 429);
  const row = await env.DB.prepare('SELECT w.name, w.bytes, p.status, p.user_id, u.status AS account FROM worlds w JOIN projects p ON p.id = w.project_id JOIN users u ON u.id = p.user_id WHERE w.id = ?').bind(id).first<{ name: string; bytes: number; status: string; user_id: string; account: string }>();
  if (!row) return say('Not found', 404);
  if (row.status !== 'published' || row.account !== 'active') {
    const user = await currentUser(env.DB, request);
    if (!user || (user.id !== row.user_id && !isModerator(user))) return say('Not found', 404);
  }
  const body = await getFile(env, `world/${id}`);
  if (!body) return say('Not found', 404);
  // Counting must never stand between a visitor and the file.
  waitUntil(env.DB.prepare('UPDATE worlds SET downloads = downloads + 1 WHERE id = ?').bind(id).run().catch((err) => noteError(env.DB, request, err)));
  return new Response(body, { headers: {
    'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="${row.name}"`, 'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin', 'cache-control': 'private, no-store',
  } });
};
