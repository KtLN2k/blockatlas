import { fail, json, type Api } from '../../../../server/http';
import { COMPLETE } from '../../../../server/projects';
import { checkDraft, historyOf, isTrusted, TRUST } from '../../../../server/trust';

/**
 * Sends a finished draft on. The owner publishes directly. So does a builder
 * who earned trust, when the automatic checks found nothing, up to three a day.
 * Everything else waits for a person.
 */
export const onRequestPost: Api = async ({ env, data, params }) => {
  if (!data.user || data.user.status !== 'active' || !env.DB) return fail('Please sign in first.', 401);
  const id = String(params.id);
  const mine = await env.DB.prepare("SELECT flags FROM projects WHERE id = ? AND user_id = ? AND status = 'draft'").bind(id, data.user.id).first<{ flags: string }>();
  if (!mine) return fail('We can’t find that draft.', 404);
  const flags = [...(JSON.parse(mine.flags) as string[]), ...(await checkDraft(env.DB, id))];
  const owner = data.user.role === 'owner';
  const today = owner ? null : await env.DB.prepare("SELECT COUNT(*) AS n FROM projects WHERE user_id = ? AND auto = 1 AND published_at > datetime('now', '-1 day')").bind(data.user.id).first<{ n: number }>();
  const alone = !owner && !flags.length && today!.n < TRUST.perDay && isTrusted(await historyOf(env.DB, data.user.id));
  const row = await env.DB.prepare(`UPDATE projects SET status = ?1, note = '', auto = ?4, flags = ?5, published_at = CASE WHEN ?1 = 'published' THEN datetime('now') END
    WHERE id = ?2 AND user_id = ?3 AND status = 'draft' AND ${COMPLETE} RETURNING status`)
    .bind(owner || alone ? 'published' : 'pending', id, data.user.id, alone ? 1 : 0, JSON.stringify(flags)).first<{ status: string }>();
  return row ? json(row) : fail('A build needs at least one screenshot from Minecraft and its world or schematic file.', 409);
};
