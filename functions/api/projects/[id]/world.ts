import { deleteFiles, maxWorld, putFile, readLimited, safeFileName } from '../../../../server/files';
import { worldProblem } from '../../../../src/lib/worldfile';
import { fail, json, type Api } from '../../../../server/http';
import { useLimit } from '../../../../server/ratelimit';

export const onRequestPut: Api = async ({ request, env, data, params }) => {
  const id = String(params.id);
  if (!data.user || data.user.status !== 'active' || !env.DB) return fail('Please sign in first.', 401);
  const draft = await env.DB.prepare("SELECT (SELECT id FROM worlds WHERE project_id = p.id) AS old FROM projects p WHERE p.id = ? AND p.user_id = ? AND p.status = 'draft'").bind(id, data.user.id).first<{ old: string | null }>();
  if (!draft) return fail('We can’t find that draft.', 404);
  if (await useLimit(env.DB, { name: 'world', max: 12, windowSec: 86_400 }, data.user.id)) return fail('That is a lot of world files for one day. Please continue tomorrow.', 429);
  const max = maxWorld(env);
  const bytes = await readLimited(request, max);
  if (!bytes) return fail(`World files can be up to ${max / 1024 / 1024} MB.`, 413);
  const name = safeFileName(new URL(request.url).searchParams.get('name') ?? '');
  const problem = await worldProblem(name, bytes);
  if (problem) return fail(problem, 415);
  const worldId = crypto.randomUUID();
  await putFile(env, `world/${worldId}`, bytes);
  await env.DB.prepare('INSERT INTO worlds (project_id, id, name, bytes) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(project_id) DO UPDATE SET id = ?2, name = ?3, bytes = ?4').bind(id, worldId, name, bytes.length).run();
  if (draft.old) await deleteFiles(env, [`world/${draft.old}`]);
  return json({ id: worldId }, 201);
};
