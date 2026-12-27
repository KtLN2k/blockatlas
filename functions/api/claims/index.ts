import { checkSpot, toArea } from '../../../server/geocode';
import { clean, fail, json, readJson, type Api } from '../../../server/http';
import { clientIp, useLimit } from '../../../server/ratelimit';
import { hasLink } from '../../../server/words';

export const CLAIM = { days: 60, each: 3 };
const SELECT = 'SELECT c.id, c.place, c.country, c.lat, c.lng, c.osm, c.expires_at, u.name AS builder, u.color AS builderColor, c.user_id = ?1 AS mine FROM claims c JOIN users u ON u.id = c.user_id';
type Row = { mine: number };
const shape = (rows: Row[]) => rows.map((c) => ({ ...c, mine: !!c.mine }));

/** Who is building near a spot, or with ?mine=1 the visitor's own claims. */
export const onRequestGet: Api = async ({ request, env, data }) => {
  if (!env.DB) return json({ claims: [] });
  const q = new URL(request.url).searchParams;
  const now = "c.expires_at > datetime('now') AND u.status = 'active'";
  if (q.has('mine')) {
    if (!data.user) return fail('Please sign in first.', 401);
    return json({ claims: shape((await env.DB.prepare(`${SELECT} WHERE c.user_id = ?1 AND ${now} ORDER BY c.created_at`).bind(data.user.id).all<Row>()).results) });
  }
  const [lat, lng] = (q.get('near') ?? '').split(',').map((n) => (n.trim() ? Number(n) : NaN));
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return fail('The coordinates are not valid.', 400);
  if (await useLimit(undefined, { name: 'claims', max: 60, windowSec: 60 }, clientIp(request))) return fail('Too many searches. Please wait a moment.', 429);
  const dLng = Math.min(180, 0.25 / Math.max(0.01, Math.cos((lat * Math.PI) / 180)));
  const { results } = await env.DB.prepare(`${SELECT} WHERE c.lat BETWEEN ?2 - 0.25 AND ?2 + 0.25 AND min(abs(c.lng - ?3), 360 - abs(c.lng - ?3)) <= ?4 AND ${now} ORDER BY c.created_at LIMIT 50`).bind(data.user?.id ?? '', lat, lng, dLng).all<Row>();
  return json({ claims: shape(results) });
};

/** "I am building this." Three at a time, for sixty days. It never locks a place. */
export const onRequestPost: Api = async ({ request, env, data }) => {
  if (!data.user?.name || data.user.status !== 'active' || !env.DB) return fail('Please sign in first.', 401);
  const b = await readJson(request, 2000);
  const place = clean(b?.place, 80);
  const country = clean(b?.country, 60) || 'Unknown';
  const osm = typeof b?.osm === 'string' && /^(node|way|relation)\/\d{1,15}$/.test(b.osm) ? b.osm : null;
  if (!b || !place || typeof b.lat !== 'number' || typeof b.lng !== 'number' || !(Math.abs(b.lat) <= 90) || !(Math.abs(b.lng) <= 180)) return fail('Pick the place from the search first.', 400);
  if (hasLink(place)) return fail('Links and addresses are not allowed here.', 400);
  if (await useLimit(env.DB, { name: 'claim', max: 10, windowSec: 86_400 }, data.user.id)) return fail('That is a lot of claims for one day. Please continue tomorrow.', 429);
  const spot = await checkSpot(env, { place, country, lat: b.lat, lng: b.lng, osm });
  if ('error' in spot) return fail(spot.error, 400);
  const at = spot.area ? toArea({ lat: b.lat, lng: b.lng }) : { lat: b.lat, lng: b.lng };
  // A claim appears at once, so its name has to match the map. No person looks at it first.
  if (spot.flags.length) return fail('We could not match this place with the map. Search for it again and pick it from the list.', 400);
  const id = crypto.randomUUID();
  const row = await env.DB.prepare(`INSERT INTO claims (id, user_id, place, country, lat, lng, osm, expires_at)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, datetime('now', '+${CLAIM.days} days') WHERE (SELECT COUNT(*) FROM claims WHERE user_id = ?2 AND expires_at > datetime('now')) < ${CLAIM.each}
    AND NOT EXISTS (SELECT 1 FROM claims WHERE user_id = ?2 AND place = ?3 AND abs(lat - ?5) < 0.01 AND abs(lng - ?6) < 0.01 AND expires_at > datetime('now')) RETURNING id`)
    .bind(id, data.user.id, place, spot.country, at.lat, at.lng, osm).first();
  return row ? json({ id }, 201) : fail(`You can claim ${CLAIM.each} different places at a time. Upload one or let one go first.`, 409);
};
