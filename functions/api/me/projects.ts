import { fail, json, type Api } from '../../../server/http';
import { listProjects } from '../../../server/projects';

/** A builder's own places, whatever their state. */
export const onRequestGet: Api = async ({ env, data }) =>
  data.user && env.DB ? json({ projects: await listProjects(env.DB, data.user, 'p.user_id = ?1', [], 'p.created_at DESC') }) : fail('Please sign in first.', 401);
