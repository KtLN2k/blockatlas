import { json, type Api } from '../../../server/http';
import { listProjects } from '../../../server/projects';
import { historyOf, isTrusted, type History } from '../../../server/trust';

export const onRequestGet: Api = async ({ env, data }) => {
  const db = env.DB!;
  const owner = data.user!.role === 'owner';
  const [pending, alone, reports, facts, comments, messages] = await Promise.all([
    listProjects(db, data.user, "p.status = 'pending'", [], 'p.created_at', 50),
    // What trusted builders published by themselves this week, for a look afterwards.
    listProjects(db, data.user, "p.status = 'published' AND p.auto = 1 AND p.published_at > datetime('now', '-7 days')", [], 'p.published_at DESC', 30),
    db.prepare("SELECT r.id, r.reason, r.note, r.contact, r.created_at, p.id AS project_id, p.title, p.status FROM reports r JOIN projects p ON p.id = r.project_id WHERE r.status = 'open' ORDER BY r.created_at LIMIT 50").all(),
    db.prepare("SELECT p.id, p.user_id, w.sha256 FROM projects p LEFT JOIN worlds w ON w.project_id = p.id WHERE p.status = 'pending' ORDER BY p.created_at LIMIT 50").all<{ id: string; user_id: string; sha256: string | null }>(),
    db.prepare("SELECT c.id, c.project_id, c.note, c.status, c.reports, c.created_at, u.name AS builder FROM comments c JOIN users u ON u.id = c.user_id WHERE u.status = 'active' AND (c.status = 'pending' OR (c.status = 'visible' AND c.reports > 0)) ORDER BY c.created_at LIMIT 50").all(),
    owner ? db.prepare("SELECT id, topic, note, contact, created_at FROM messages WHERE status = 'open' ORDER BY created_at LIMIT 50").all() : null,
  ]);
  const people = new Map<string, History & { trusted: boolean }>();
  for (const id of new Set(facts.results.map((f) => f.user_id))) { const h = await historyOf(db, id); people.set(id, { ...h, trusted: isTrusted(h) }); }
  return json({
    pending: pending.map((p) => { const f = facts.results.find((x) => x.id === p.id); return { ...p, sha256: f?.sha256 || undefined, history: f && people.get(f.user_id) }; }),
    alone: alone.map(({ id, title, place, country, builder }) => ({ id, title, place, country, builder })),
    reports: reports.results, comments: comments.results, messages: messages?.results ?? [],
  });
};
