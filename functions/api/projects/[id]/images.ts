import { cleanJpeg, keepFile, MAX_IMAGE, noRoom, readLimited, sha256Hex } from '../../../../server/files';
import { fail, json, type Api } from '../../../../server/http';
import { MAX_SHOTS, MIN_SHOT } from '../../../../src/data/projects';
import { fromCamera } from '../../../../src/lib/picture';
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
  if (fromCamera(bytes)) return fail('That looks like a photo from a camera. Please add screenshots taken inside Minecraft.', 415);
  const image = cleanJpeg(bytes);
  if (!image) return fail(`This picture is damaged or too small. A screenshot from Minecraft is at least ${MIN_SHOT.long} by ${MIN_SHOT.short} pixels.`, 415);
  const full = await noRoom(env, image.data.length);
  if (full) return fail(full, 503);
  const imageId = crypto.randomUUID();
  const { DB } = env;
  const hash = await sha256Hex(image.data as Uint8Array<ArrayBuffer>);
  // Asked again while saving: the draft may have been sent for review in the meantime,
  // and nothing may reach a project after a person has looked at it.
  const kept = await keepFile(env, `image/${imageId}`, image.data, () => DB.prepare(`INSERT INTO images (id, project_id, width, height, bytes, created_at, sha256)
    SELECT ?1, p.id, ?3, ?4, ?5, ?6, ?8 FROM projects p WHERE p.id = ?2 AND p.user_id = ?7 AND p.status = 'draft' AND (SELECT COUNT(*) FROM images WHERE project_id = p.id) < ${MAX_SHOTS} RETURNING id`)
    .bind(imageId, id, image.width, image.height, image.data.length, Date.now(), data.user!.id, hash).first());
  if (!kept) return fail('This project is no longer a draft, so nothing can be added.', 409);
  return json({ id: imageId }, 201);
};
