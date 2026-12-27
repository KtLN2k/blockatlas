import { fail, json, type Api } from '../../../server/http';

/** Numbers for the owner: visits, errors, and how full the free storage is. */
export const onRequestGet: Api = async ({ env, data }) => {
  if (data.user!.role !== 'owner') return fail('Not found.', 404);
  const [days, pages, errors, totals, chore, log] = await env.DB!.batch([
    env.DB!.prepare("SELECT day, SUM(count) AS views FROM page_counts WHERE day > date('now', '-14 days') GROUP BY day ORDER BY day"),
    env.DB!.prepare("SELECT page, SUM(count) AS views FROM page_counts WHERE day > date('now', '-14 days') GROUP BY page ORDER BY views DESC"),
    env.DB!.prepare("SELECT page, message, SUM(count) AS count, MAX(day) AS last FROM page_errors WHERE day > date('now', '-14 days') GROUP BY page, message ORDER BY count DESC LIMIT 20"),
    env.DB!.prepare("SELECT (SELECT COUNT(*) FROM users WHERE name IS NOT NULL) AS builders, (SELECT COUNT(*) FROM projects WHERE status = 'published') AS published, (SELECT COALESCE(SUM(downloads), 0) FROM worlds) AS downloads, (SELECT COALESCE(SUM(bytes), 0) FROM images) + (SELECT COALESCE(SUM(bytes), 0) FROM worlds) AS stored"),
    env.DB!.prepare("SELECT datetime(last / 1000, 'unixepoch') AS last, note FROM chores WHERE name = 'nightly'"),
    env.DB!.prepare("SELECT l.created_at AS at, l.action, COALESCE(m.name, 'deleted account') AS who, COALESCE(p.title, u.name, 'deleted') AS what FROM review_log l LEFT JOIN users m ON m.id = l.moderator_id LEFT JOIN projects p ON p.id = l.subject LEFT JOIN users u ON u.id = l.subject ORDER BY l.id DESC LIMIT 15"),
  ]);
  return json({ days: days.results, pages: pages.results, errors: errors.results, totals: totals.results[0], backup: chore.results[0] ?? null, log: log.results, storage: env.FILES ? 'R2' : 'KV' });
};
