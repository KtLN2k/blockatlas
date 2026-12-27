import { deleteFiles, keepFile, maxWorld, noRoom, readLimited, safeFileName, sha256Hex } from '../../../../server/files';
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
  const full = await noRoom(env, bytes.length);
  if (full) return fail(full, 503);
  const worldId = crypto.randomUUID();
  const { DB } = env;
  const hash = await sha256Hex(bytes);
  // Asked again while saving, for the same reason as with pictures.
  const kept = await keepFile(env, `world/${worldId}`, bytes, () => DB.prepare(`INSERT INTO worlds (project_id, id, name, bytes, sha256)
    SELECT p.id, ?2, ?3, ?4, ?5 FROM projects p WHERE p.id = ?1 AND p.user_id = ?6 AND p.status = 'draft'
    ON CONFLICT(project_id) DO UPDATE SET id = ?2, name = ?3, bytes = ?4, sha256 = ?5 RETURNING id`).bind(id, worldId, name, bytes.length, hash, data.user!.id).first());
  if (!kept) return fail('This project is no longer a draft, so its file cannot be changed.', 409);
  if (draft.old) await deleteFiles(env, [`world/${draft.old}`]);
  return json({ id: worldId }, 201);
};
