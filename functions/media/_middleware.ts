import { noteError, type Env } from '../../server/http';

/** A file that cannot be read is written down, like every other error. */
export const onRequest: PagesFunction<Env> = async ({ request, env, next, waitUntil }) => {
  try { return await next(); } catch (err) {
    waitUntil(noteError(env.DB, request, err));
    return new Response('This file cannot be read right now. Please try again.', { status: 503, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff', 'retry-after': '30' } });
  }
};
