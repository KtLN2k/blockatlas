import { clean, fail, json, readJson, type Api } from '../../../../server/http';
import { clientIp, useLimit } from '../../../../server/ratelimit';

const REASONS = ['copyright', 'offensive', 'wrong-place', 'spam', 'unsafe-file', 'other'];

export const onRequestPost: Api = async ({ request, env, params }) => {
  if (!env.DB) return fail('Reports are not open yet.', 503);
  if (await useLimit(env.DB, { name: 'report', max: 10, windowSec: 86_400 }, clientIp(request))) return fail('Thank you, we have enough reports from you for today.', 429);
  const body = await readJson(request);
  if (!body || !REASONS.includes(body.reason as string)) return fail('Please pick a reason.', 400);
  const row = await env.DB.prepare("INSERT INTO reports (id, project_id, reason, note, contact) SELECT ?1, id, ?3, ?4, ?5 FROM projects WHERE id = ?2 AND status = 'published' RETURNING id")
    .bind(crypto.randomUUID(), String(params.id), body.reason, clean(body.note, 1000, true), clean(body.contact, 120)).first();
  return row ? json({ ok: true }, 201) : fail('We can’t find that project.', 404);
};
