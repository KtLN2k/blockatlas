import { json, type Api } from '../../../server/http';
import { endSession } from '../../../server/session';

export const onRequestPost: Api = async ({ request, env }) =>
  json({ ok: true }, 200, env.DB ? { 'set-cookie': await endSession(env.DB, request) } : {});
