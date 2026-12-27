import { fail, json, type Api } from '../../../server/http';
import { isModerator } from '../../../server/projects';

/** Lets a claim go. Moderators can end any claim. */
export const onRequestDelete: Api = async ({ env, data, params }) => {
  if (!data.user || !env.DB) return fail('Please sign in first.', 401);
  const r = await env.DB.prepare('DELETE FROM claims WHERE id = ?1 AND (user_id = ?2 OR ?3 = 1)').bind(String(params.id), data.user.id, isModerator(data.user) ? 1 : 0).run();
  return r.meta.changes ? json({ ok: true }) : fail('We can’t find that claim.', 404);
};
