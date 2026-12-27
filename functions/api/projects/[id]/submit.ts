import { fail, json, type Api } from '../../../../server/http';
import { COMPLETE, isModerator } from '../../../../server/projects';

/** Sends a finished draft for review. A moderator's own place is published directly. */
export const onRequestPost: Api = async ({ env, data, params }) => {
  if (!data.user || data.user.status !== 'active' || !env.DB) return fail('Please sign in first.', 401);
  const direct = isModerator(data.user);
  const row = await env.DB.prepare(`UPDATE projects SET status = ?1, published_at = CASE WHEN ?1 = 'published' THEN datetime('now') END
    WHERE id = ?2 AND user_id = ?3 AND status = 'draft' AND ${COMPLETE} RETURNING status`)
    .bind(direct ? 'published' : 'pending', String(params.id), data.user.id).first<{ status: string }>();
  return row ? json(row) : fail('A build needs at least one screenshot from Minecraft and its world or schematic file.', 409);
};
