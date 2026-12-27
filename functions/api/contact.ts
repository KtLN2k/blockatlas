import { clean, fail, json, readJson, type Api } from '../../server/http';
import { clientIp, useLimit } from '../../server/ratelimit';
import { TOPICS } from '../../src/data/topics';

/** A private message. Only the owner can read it. */
export const onRequestPost: Api = async ({ request, env }) => {
  // Without sign-in nobody could read it, so do not pretend.
  if (!env.DB || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return fail('Messages are not open yet.', 503);
  const body = await readJson(request);
  const note = clean(body?.note, 3000, true);
  if (!body || !Object.hasOwn(TOPICS, String(body.topic))) return fail('Please pick a topic.', 400);
  if (note.length < 10) return fail('Please write a little more, so we can help.', 400);
  if (await useLimit(env.DB, { name: 'contact', max: 5, windowSec: 86_400 }, clientIp(request))) return fail('Thank you, we have your messages from today. Please write again tomorrow.', 429);
  if (await useLimit(env.DB, { name: 'contact-all', max: 200, windowSec: 86_400 }, '*')) return fail('We are getting too many messages right now. Please try again tomorrow.', 429);
  await env.DB.prepare('INSERT INTO messages (id, topic, note, contact) VALUES (?, ?, ?, ?)').bind(crypto.randomUUID(), body.topic, note, clean(body.contact, 120)).run();
  return json({ ok: true }, 201);
};
