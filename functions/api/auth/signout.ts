import { json, readJson, type Api } from '../../../server/http';
import { endAllSessions, endSession } from '../../../server/session';

/** Signs out here, or with {"everywhere": true} on every device. */
export const onRequestPost: Api = async ({ request, env, data }) => {
  if (!env.DB) return json({ ok: true });
  const cookie = await endSession(env.DB, request);
  if (data.user && (await readJson(request))?.everywhere === true) await endAllSessions(env.DB, data.user.id);
  return json({ ok: true }, 200, { 'set-cookie': cookie });
};
