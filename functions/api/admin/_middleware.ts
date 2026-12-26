import { fail, type Api } from '../../../server/http';
import { isModerator } from '../../../server/projects';

// To everyone else these pages do not exist.
export const onRequest: Api = async ({ env, data, next }) => (env.DB && isModerator(data.user) ? next() : fail('Not found.', 404));
