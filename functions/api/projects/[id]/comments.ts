import { clean, fail, json, readJson, type Api } from '../../../../server/http';
import { isModerator, PUBLIC } from '../../../../server/projects';
import { useLimit } from '../../../../server/ratelimit';
import { textProblem } from '../../../../server/words';
import { seedProjects } from '../../../../src/data/projects';

const isOpen = async (db: D1Database, id: string) =>
  seedProjects.some((p) => p.id === id) || !!(await db.prepare(`SELECT 1 FROM projects p JOIN users u ON u.id = p.user_id WHERE p.id = ? AND ${PUBLIC}`).bind(id).first());

/** What everybody may read, and the visitor's own comments that still wait. */
export const onRequestGet: Api = async ({ env, data, params }) => {
  if (!env.DB) return json({ comments: [] });
  const id = String(params.id);
  if (!(await isOpen(env.DB, id))) return fail('We can’t find that project.', 404);
  const { results } = await env.DB.prepare(`SELECT c.id, c.note, c.status, c.created_at, u.name AS builder, u.color, c.user_id = ?2 AS mine FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.project_id = ?1 AND u.status = 'active' AND (c.status = 'visible' OR (c.status = 'pending' AND c.user_id = ?2)) ORDER BY c.created_at DESC LIMIT 100`).bind(id, data.user?.id ?? '').all<{ mine: number }>();
  return json({ comments: results.map((c) => ({ ...c, mine: !!c.mine })) });
};

/** The first comment of an account waits for a person. After one is approved, the next appear at once. */
export const onRequestPost: Api = async ({ request, env, data, params }) => {
  if (!data.user?.name || data.user.status !== 'active' || !env.DB) return fail('Please sign in first.', 401);
  const id = String(params.id);
  const note = clean((await readJson(request, 4000))?.note, 500, true);
  if (note.length < 2) return fail('Write a few words first.', 400);
  const wrong = textProblem(note);
  if (wrong) return fail(wrong, 400);
  if (!(await isOpen(env.DB, id))) return fail('We can’t find that project.', 404);
  if (await useLimit(env.DB, { name: 'comment', max: 5, windowSec: 600 }, data.user.id) || await useLimit(env.DB, { name: 'comment-day', max: 40, windowSec: 86_400 }, data.user.id)) return fail('That is a lot of comments. Please take a short break.', 429);
  const twice = await env.DB.prepare("SELECT 1 FROM comments WHERE user_id = ? AND note = ? AND created_at > datetime('now', '-1 day')").bind(data.user.id, note).first();
  if (twice) return fail('You already wrote exactly this today.', 409);
  const known = isModerator(data.user) || !!(await env.DB.prepare("SELECT 1 FROM comments WHERE user_id = ?1 AND status = 'visible' UNION ALL SELECT 1 FROM projects WHERE user_id = ?1 AND status = 'published' LIMIT 1").bind(data.user.id).first());
  const status = known && !data.user.strikes ? 'visible' : 'pending';
  await env.DB.prepare('INSERT INTO comments (id, project_id, user_id, note, status) VALUES (?, ?, ?, ?, ?)').bind(crypto.randomUUID(), id, data.user.id, note, status).run();
  return json({ status }, 201);
};
