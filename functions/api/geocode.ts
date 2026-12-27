import { json, type Env } from '../../server/http';
import { geocode, normaliseQuery, PER_VISITOR, whatIsAt } from '../../server/geocode';
import { clientIp, useLimit } from '../../server/ratelimit';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const search = new URL(request.url).searchParams;
  // ?at=lat,lng tells what stands at a pin; ?q= looks a name up.
  const at = search.get('at')?.split(',').map((n) => (n.trim() ? Number(n) : NaN));
  if (at && (at.length !== 2 || !(Math.abs(at[0]) <= 90) || !(Math.abs(at[1]) <= 180))) return json({ error: 'The coordinates are not valid.' }, 400);
  const q = normaliseQuery(search.get('q'));
  if (!at && q.length < 2) return json({ error: 'Type at least two letters.' }, 400);
  const wait = await useLimit(env.DB, PER_VISITOR, clientIp(request));
  if (wait) return json({ error: 'Too many searches. Please wait a moment.' }, 429, { 'retry-after': String(wait) });
  const result = at ? await whatIsAt(env, at[0], at[1]) : await geocode(env.DB, q);
  if ('error' in result) return json({ error: 'Place search is busy. Please try again in a moment.' }, 503, { 'retry-after': '3' });
  return json({ results: result.places }, 200, { 'cache-control': at ? 'no-store' : 'public, max-age=3600' });
};
