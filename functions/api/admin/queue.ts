import { json, type Api } from '../../../server/http';
import { listProjects } from '../../../server/projects';
import { seedProjects } from '../../../src/data/projects';

export const onRequestGet: Api = async ({ env, data }) => {
  const owner = data.user!.role === 'owner';
  const [pending, reports, files, messages] = await Promise.all([
    listProjects(env.DB!, data.user, "p.status = 'pending'", [], 'p.created_at', 50),
    env.DB!.prepare("SELECT r.id, r.reason, r.note, r.contact, r.created_at, p.id AS project_id, p.title, p.status FROM reports r JOIN projects p ON p.id = r.project_id WHERE r.status = 'open' ORDER BY r.created_at LIMIT 50").all(),
    // The same file under another builder's name is worth a second look.
    env.DB!.prepare(`SELECT w.project_id, w.sha256, (SELECT group_concat(o.title, ', ') FROM worlds x JOIN projects o ON o.id = x.project_id WHERE x.sha256 = w.sha256 AND w.sha256 != '' AND o.user_id != p.user_id) AS same
      FROM worlds w JOIN projects p ON p.id = w.project_id WHERE p.status = 'pending' LIMIT 50`).all<{ project_id: string; sha256: string; same: string | null }>(),
    owner ? env.DB!.prepare("SELECT id, topic, note, contact, created_at FROM messages WHERE status = 'open' ORDER BY created_at LIMIT 50").all() : null,
  ]);
  const check = (id: unknown) => {
    const f = files.results.find((x) => x.project_id === id);
    const ours = seedProjects.find((s) => s.world?.sha256 === f?.sha256)?.title;
    return { sha256: f?.sha256 || undefined, same: [f?.same, ours].filter(Boolean).join(', ') || undefined };
  };
  return json({ pending: pending.map((p) => ({ ...p, check: check(p.id) })), reports: reports.results, messages: messages?.results ?? [] });
};
