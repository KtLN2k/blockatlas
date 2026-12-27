import { json, type Api } from '../../server/http';

type Health = { ok: boolean; database: boolean; files: boolean; backup: 'ok' | 'late' | 'none' };
let last: { at: number; health: Health } | null = null;

/** Says whether the parts of the site work, for monitoring. Tells nothing about the data. */
export const onRequestGet: Api = async ({ env }) => {
  // One look every half minute is enough, however often this is called.
  if (!last || Date.now() - last.at > 30_000) {
    const works = (p: Promise<unknown> | undefined) => (p ? p.then(() => true, () => false) : Promise.resolve(false));
    let ran: number | undefined;
    const [database, files] = await Promise.all([
      works(env.DB?.prepare("SELECT last FROM chores WHERE name = 'nightly'").first<{ last: number }>().then((r) => { ran = r?.last; })),
      works(env.FILES ? env.FILES.head('health') : env.FILES_KV?.get('health')),
    ]);
    last = { at: Date.now(), health: { ok: database && files, database, files, backup: !ran ? 'none' : Date.now() - ran > 49 * 3_600_000 ? 'late' : 'ok' } };
  }
  return json(last.health, last.health.ok ? 200 : 503);
};
