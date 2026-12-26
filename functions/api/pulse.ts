import { clean, json, readJson, type Api } from '../../server/http';
import { clientIp, useLimit } from '../../server/ratelimit';

const PAGES = ['home', 'projects', 'map', 'place', 'project', 'builder', 'upload', 'join', 'privacy', 'terms', 'copyright', 'review', 'missing'];

/** Counts a page view or a page error. No cookie, no visitor, no address. */
export const onRequestPost: Api = async ({ request, env }) => {
  const body = await readJson(request, 2000);
  // Kept in memory on purpose: a flood must not use up the database.
  const wait = await useLimit(undefined, { name: 'pulse', max: 60, windowSec: 60 }, clientIp(request));
  if (!body || !env.DB || wait || !PAGES.includes(body.page as string)) return json({ ok: false });
  const message = clean(body.error, 200);
  await (message
    ? env.DB.prepare("INSERT INTO page_errors VALUES (date('now'), ?, ?, 1) ON CONFLICT DO UPDATE SET count = count + 1").bind(body.page, message)
    : env.DB.prepare("INSERT INTO page_counts VALUES (date('now'), ?, 1) ON CONFLICT DO UPDATE SET count = count + 1").bind(body.page)).run();
  return json({ ok: true });
};
