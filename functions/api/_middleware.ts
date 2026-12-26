import { json, SECURITY_HEADERS, type Env } from '../../server/http';

// The GitHub Pages copy has no backend, so it may read (never write) from here.
const READ_ORIGINS = new Set(['https://ktln2k.github.io']);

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
  const origin = context.request.headers.get('origin');
  if (origin && READ_ORIGINS.has(origin) && context.request.method === 'GET') {
    out.headers.set('access-control-allow-origin', origin);
  }
  out.headers.append('vary', 'Origin');
  return out;
};
