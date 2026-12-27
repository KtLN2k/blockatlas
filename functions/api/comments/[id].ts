import { fail, json, type Api } from '../../../server/http';
import { clientIp, useLimit } from '../../../server/ratelimit';

export const onRequestDelete: Api = async ({ env, data, params }) => {
  if (!data.user || !env.DB) return fail('Please sign in first.', 401);
  const r = await env.DB.prepare("DELETE FROM comments WHERE id = ? AND user_id = ? AND status != 'removed'").bind(String(params.id), data.user.id).run();
  return r.meta.changes ? json({ ok: true }) : fail('We can’t find that comment.', 404);
};

/** Reports a comment. Anyone may, once per comment and day. After three it is hidden until a person has looked. */
export const onRequestPost: Api = async ({ request, env, params }) => {
  if (!env.DB) return fail('Reports are not open yet.', 503);
  const id = String(params.id);
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail('We can’t find that comment.', 404);
  const ip = clientIp(request);
  if (await useLimit(env.DB, { name: 'comment-report', max: 20, windowSec: 86_400 }, ip)) return fail('Thank you, we have enough reports from you for today.', 429);
  if (await useLimit(env.DB, { name: `comment-report-${id}`, max: 1, windowSec: 86_400 }, ip)) return json({ ok: true });
  const r = await env.DB.prepare("UPDATE comments SET reports = reports + 1, status = CASE WHEN reports >= 2 THEN 'pending' ELSE status END WHERE id = ? AND status = 'visible'").bind(id).run();
  return r.meta.changes ? json({ ok: true }) : fail('We can’t find that comment.', 404);
};
