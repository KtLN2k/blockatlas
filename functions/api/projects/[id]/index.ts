import { fail, json, type Api } from '../../../../server/http';
import { deleteProject, findProject } from '../../../../server/projects';

export const onRequestGet: Api = async ({ env, data, params }) => {
  const project = env.DB && (await findProject(env.DB, data.user, String(params.id)));
  return project ? json({ project }) : fail('We can’t find that project.', 404);
};
export const onRequestDelete: Api = async ({ env, data, params }) => {
  const project = env.DB && data.user && (await findProject(env.DB, data.user, String(params.id)));
  if (!project || !project.mine) return fail('We can’t find that project.', 404);
  await deleteProject(env, String(params.id));
  return json({ ok: true });
};
