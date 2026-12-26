import { json, type Api } from '../../../server/http';
import { listProjects } from '../../../server/projects';

export const onRequestGet: Api = async ({ env, data }) => {
  const [pending, reports] = await Promise.all([
    listProjects(env.DB!, data.user, "p.status = 'pending'", [], 'p.created_at', 50),
    env.DB!.prepare("SELECT r.id, r.reason, r.note, r.contact, r.created_at, p.id AS project_id, p.title, p.status FROM reports r JOIN projects p ON p.id = r.project_id WHERE r.status = 'open' ORDER BY r.created_at LIMIT 50").all(),
  ]);
  return json({ pending, reports: reports.results });
};
