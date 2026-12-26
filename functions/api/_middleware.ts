import { fail, fromOwnSite, SECURITY_HEADERS, type Api } from '../../server/http';
import { currentUser } from '../../server/session';

export const onRequest: Api = async (context) => {
  let res: Response;
  try {
    if (!fromOwnSite(context.request)) res = fail('This request did not come from our site.', 403);
    else {
      context.data.user = await currentUser(context.env.DB, context.request);
      res = await context.next();
    }
  } catch (err) {
    console.error('api error', new URL(context.request.url).pathname, err instanceof Error ? err.message : err);
    res = fail('Something went wrong on our side. Please try again.', 500);
  }
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
};
