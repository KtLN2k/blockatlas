import { fail, json, type Api } from '../../../../server/http';
import { useLimit } from '../../../../server/ratelimit';

const change = (on: boolean): Api => async ({ env, data, params }) => {
  const id = String(params.id);
  if (!data.user || data.user.status !== 'active' || !env.DB) return fail('Please sign in first.', 401);
  if (await useLimit(env.DB, { name: 'like', max: 60, windowSec: 60 }, data.user.id)) return fail('Please slow down a little.', 429);
  await env.DB.prepare(on ? "INSERT OR IGNORE INTO likes (project_id, user_id) SELECT id, ?2 FROM projects WHERE id = ?1 AND status = 'published'" : 'DELETE FROM likes WHERE project_id = ?1 AND user_id = ?2').bind(id, data.user.id).run();
  return json({ liked: on, likes: (await env.DB.prepare('SELECT COUNT(*) AS n FROM likes WHERE project_id = ?').bind(id).first<{ n: number }>())!.n });
};
export const onRequestPut = change(true);
export const onRequestDelete = change(false);
