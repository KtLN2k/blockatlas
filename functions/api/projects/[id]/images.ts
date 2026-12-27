import { cleanJpeg, MAX_IMAGE, putFile, readLimited } from '../../../../server/files';
import { fail, json, type Api } from '../../../../server/http';
import { MAX_SHOTS, MIN_SHOT } from '../../../../src/data/projects';
import { useLimit } from '../../../../server/ratelimit';

export const onRequestPost: Api = async ({ request, env, data, params }) => {
  const id = String(params.id);
  if (!data.user || data.user.status !== 'active' || !env.DB) return fail('Please sign in first.', 401);
  const draft = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM images WHERE project_id = p.id) AS n FROM projects p WHERE p.id = ? AND p.user_id = ? AND p.status = 'draft'").bind(id, data.user.id).first<{ n: number }>();
  if (!draft) return fail('We can’t find that draft.', 404);
  if (draft.n >= MAX_SHOTS) return fail(`A project can have ${MAX_SHOTS} screenshots.`, 409);
  if (await useLimit(env.DB, { name: 'image', max: 80, windowSec: 86_400 }, data.user.id)) return fail('That is a lot of pictures for one day. Please continue tomorrow.', 429);
  const bytes = await readLimited(request, MAX_IMAGE);
  if (!bytes) return fail('This picture is too large.', 413);
  const image = cleanJpeg(bytes);
  if (!image) return fail(`This picture is damaged or too small. A screenshot from Minecraft is at least ${MIN_SHOT.long} by ${MIN_SHOT.short} pixels.`, 415);
  const imageId = crypto.randomUUID();
  await putFile(env, `image/${imageId}`, image.data);
  await env.DB.prepare('INSERT INTO images (id, project_id, width, height, bytes, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(imageId, id, image.width, image.height, image.data.length, Date.now()).run();
  return json({ id: imageId }, 201);
};
