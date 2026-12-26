import { json, type Env } from '../../server/http';
import { geocode, normaliseQuery, PER_VISITOR } from '../../server/geocode';
import { clientIp, useLimit } from '../../server/ratelimit';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const q = normaliseQuery(new URL(request.url).searchParams.get('q'));
  if (q.length < 2) return json({ error: 'Type at least two letters.' }, 400);
  const wait = await useLimit(env.DB, PER_VISITOR, clientIp(request));
  if (wait) return json({ error: 'Too many searches. Please wait a moment.' }, 429, { 'retry-after': String(wait) });
  const result = await geocode(env.DB, q);
  if ('error' in result) return json({ error: 'Place search is busy. Please try again in a moment.' }, 503, { 'retry-after': '3' });
  return json({ results: result.places }, 200, { 'cache-control': 'public, max-age=3600' });
};
