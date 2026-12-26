import { json, SECURITY_HEADERS, type Env } from '../../server/http';

export const onRequest: PagesFunction<Env> = async (context) => {
  let res: Response;
  try {
    res = await context.next();
  } catch (err) {
    console.error('api error', new URL(context.request.url).pathname, err instanceof Error ? err.message : err);
    res = json({ error: 'Something went wrong on our side. Please try again.' }, 500);
  }
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
};
