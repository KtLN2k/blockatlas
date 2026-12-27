import { clean, json, readJson, type Api } from '../../server/http';
import { nightly } from '../../server/nightly';
import { clientIp, useLimit } from '../../server/ratelimit';

let looked = 0;
const PAGES = ['home', 'projects', 'map', 'place', 'project', 'builder', 'upload', 'join', 'privacy', 'terms', 'copyright', 'credits', 'about', 'guide', 'rules', 'contact', 'review', 'missing'];

/** Counts a page view or a page error. No cookie, no visitor, no address. */
export const onRequestPost: Api = async ({ request, env, waitUntil }) => {
  const body = await readJson(request, 2000);
  // Kept in memory on purpose: a flood must not use up the database.
  // Errors have a limit of their own, so many page views cannot crowd one out.
  const message = clean(body?.error, 200);
  const wait = await useLimit(undefined, message ? { name: 'pulse-error', max: 20, windowSec: 60 } : { name: 'pulse', max: 60, windowSec: 60 }, clientIp(request));
  if (!body || !env.DB || wait || !PAGES.includes(body.page as string)) return json({ ok: false });
  await (message
    ? env.DB.prepare("INSERT INTO page_errors VALUES (date('now'), ?, ?, 1) ON CONFLICT DO UPDATE SET count = count + 1").bind(body.page, message)
    : env.DB.prepare("INSERT INTO page_counts VALUES (date('now'), ?, 1) ON CONFLICT DO UPDATE SET count = count + 1").bind(body.page)).run();
  // At most one look per hour and server, so counting a visit stays cheap.
  if (Date.now() - looked > 3_600_000) { looked = Date.now(); waitUntil(nightly(env)); }
  return json({ ok: true });
};
