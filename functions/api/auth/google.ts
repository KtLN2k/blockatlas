import { beginSignIn } from '../../../server/google';
import { fail, type Api } from '../../../server/http';
import { clientIp, useLimit } from '../../../server/ratelimit';

export const onRequestGet: Api = async ({ request, env }) => {
  if (!env.DB || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return fail('Sign-in is not open yet.', 503);
  const wait = await useLimit(env.DB, { name: 'signin', max: 20, windowSec: 600 }, clientIp(request));
  if (wait) return fail('Too many tries. Please wait a few minutes.', 429, { 'retry-after': String(wait) });
  return beginSignIn(request, env.GOOGLE_CLIENT_ID);
};
