import { fail, json, type Api } from '../../../server/http';
import { useLimit } from '../../../server/ratelimit';

/** Everything we hold about the signed-in builder, as one file. */
export const onRequestGet: Api = async ({ env, data }) => {
  if (!data.user || !env.DB) return fail('Please sign in first.', 401);
  const { DB } = env;
  if (await useLimit(DB, { name: 'export', max: 10, windowSec: 86_400 }, data.user.id)) return fail('You have downloaded this often today. Please try again tomorrow.', 429);
  const [account, projects, images, worlds, likes, sessions, comments, claims] = await DB.batch([
    DB.prepare('SELECT id, google_sub AS google_account_number, name, bio, location, color, role, status, terms_at, strikes, created_at FROM users WHERE id = ?').bind(data.user.id),
    DB.prepare('SELECT id, title, place, country, lat, lng, osm, tag, game, scale, story, status, note, created_at, published_at FROM projects WHERE user_id = ?').bind(data.user.id),
    DB.prepare("SELECT i.project_id, '/media/' || i.id AS file, i.width, i.height, i.bytes FROM images i JOIN projects p ON p.id = i.project_id WHERE p.user_id = ?").bind(data.user.id),
    DB.prepare("SELECT w.project_id, '/media/world/' || w.id AS file, w.name, w.bytes, w.sha256, w.downloads FROM worlds w JOIN projects p ON p.id = w.project_id WHERE p.user_id = ?").bind(data.user.id),
    DB.prepare('SELECT project_id FROM likes WHERE user_id = ?').bind(data.user.id),
    DB.prepare("SELECT datetime(created_at / 1000, 'unixepoch') AS signed_in, datetime(expires_at / 1000, 'unixepoch') AS until FROM sessions WHERE user_id = ?").bind(data.user.id),
    DB.prepare('SELECT project_id, note, status, created_at FROM comments WHERE user_id = ?').bind(data.user.id),
    DB.prepare('SELECT place, country, lat, lng, osm, created_at, expires_at FROM claims WHERE user_id = ?').bind(data.user.id),
  ]);
  return json({ made: new Date().toISOString(), account: account.results[0], projects: projects.results, images: images.results, worlds: worlds.results, likes: likes.results, sessions: sessions.results, comments: comments.results, claims: claims.results }, 200, { 'content-disposition': 'attachment; filename="my-data.json"' });
};
