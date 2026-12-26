import { fail, json, type Api } from '../../server/http';
import { nightly } from '../../server/nightly';

/** Safe for anyone to call: it does nothing unless a day has passed, and tells nothing about the data. */
export const onRequestGet: Api = async ({ env }) => {
  const note = await nightly(env);
  return note.startsWith('failed') ? fail('The daily jobs failed.', 500) : json({ ok: true, ran: note.startsWith('ok') });
};
