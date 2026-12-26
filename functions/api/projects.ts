import { json, type Env } from '../../server/http';

// Shared projects arrive together with sign-in and moderation. Until then the
// list is empty and posting is closed, so nobody can publish anonymously.
export const onRequestGet: PagesFunction<Env> = async () => json({ projects: [] });
export const onRequestPost: PagesFunction<Env> = async () =>
  json({ error: 'Publishing for everyone opens together with sign-in.' }, 403);
