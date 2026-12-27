import { clearFlow, finishSignIn, userFor } from '../../../server/google';
import { fail, type Api } from '../../../server/http';
import { clientIp, useLimit } from '../../../server/ratelimit';
import { startSession } from '../../../server/session';

const send = (path: string, ...cookies: string[]) => {
  const headers = new Headers({ location: path, 'cache-control': 'no-store' });
  for (const c of [clearFlow, ...cookies]) headers.append('set-cookie', c);
  return new Response(null, { status: 302, headers });
};

export const onRequestGet: Api = async ({ request, env }) => {
  if (!env.DB || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return fail('Sign-in is not open yet.', 503);
  if (await useLimit(env.DB, { name: 'signin-back', max: 20, windowSec: 600 }, clientIp(request))) return send('/join?signin=busy');
  const out = await finishSignIn(request, env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET);
  if ('problem' in out) return send(`/join?signin=${out.problem}`);
  const user = await userFor(env.DB, out.account, env.OWNER_EMAILS);
  if (user.status !== 'active') return send('/join?signin=suspended');
  return send(user.name ? out.back : '/join', await startSession(env.DB, user.id));
};
