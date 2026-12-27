import { fail, fromOwnSite, noteError, SECURITY_HEADERS, type Api } from '../../server/http';
import { forgetList } from '../../server/projects';
import { currentUser } from '../../server/session';

export const onRequest: Api = async (context) => {
  const { request, env, data } = context;
  let res: Response;
  try {
    if (!fromOwnSite(request)) res = fail('This request did not come from our site.', 403);
    else {
      data.user = await currentUser(env.DB, request);
      res = await context.next();
      // Whatever just changed must not be hidden by a stored copy of the list.
      if (request.method !== 'GET' && res.ok && !request.url.endsWith('/api/pulse')) await forgetList(request);
    }
  } catch (err) {
    context.waitUntil(noteError(env.DB, request, err));
    res = fail('Something went wrong on our side. Please try again.', 500);
  }
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
};
