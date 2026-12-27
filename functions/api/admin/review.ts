import { clean, fail, json, readJson, type Api } from '../../../server/http';
import { deleteFiles } from '../../../server/files';
import { COMPLETE, fileKeys } from '../../../server/projects';

/** One review decision. Every decision is written to the log. */
export const onRequestPost: Api = async ({ request, env, data }) => {
  const db = env.DB!;
  const body = await readJson(request);
  const id = clean(body?.id, 80);
  const note = clean(body?.note, 300, true);
  const log = (subject: string) => db.prepare('INSERT INTO review_log (subject, moderator_id, action) VALUES (?, ?, ?)').bind(subject, data.user!.id, String(body!.action));
  const done = (changed: number) => (changed ? json({ ok: true }) : fail('This was already handled.', 409));
  switch (body?.action) {
    case 'publish': {
      const [r] = await db.batch([db.prepare(`UPDATE projects SET status = 'published', note = '', published_at = datetime('now') WHERE id = ? AND status = 'pending' AND ${COMPLETE}`).bind(id), log(id)]);
      return done(r.meta.changes);
    }
    case 'reject': {
      if (!note) return fail('Tell the builder what to change.', 400);
      const [r] = await db.batch([db.prepare("UPDATE projects SET status = 'rejected', note = ? WHERE id = ? AND status = 'pending'").bind(note, id), log(id)]);
      return done(r.meta.changes);
    }
    case 'remove': {
      const keys = await fileKeys(db, 'id', id);
      const [r] = await db.batch([
        db.prepare("UPDATE projects SET status = 'removed', note = ? WHERE id = ? AND status = 'published'").bind(note || 'Removed after a report.', id),
        db.prepare("UPDATE reports SET status = 'closed' WHERE project_id = ?").bind(id),
        db.prepare("DELETE FROM images WHERE project_id = ? AND EXISTS (SELECT 1 FROM projects WHERE id = ? AND status = 'removed')").bind(id, id),
        db.prepare("DELETE FROM worlds WHERE project_id = ? AND EXISTS (SELECT 1 FROM projects WHERE id = ? AND status = 'removed')").bind(id, id),
        log(id),
      ]);
      if (r.meta.changes) await deleteFiles(env, keys);
      return done(r.meta.changes);
    }
    case 'dismiss': {
      const [r] = await db.batch([db.prepare("UPDATE reports SET status = 'closed' WHERE id = ? AND status = 'open'").bind(id), log(id)]);
      return done(r.meta.changes);
    }
    case 'suspend': case 'restore': case 'make-moderator': case 'make-builder': {
      if (data.user!.role !== 'owner') return fail('Only the owner can do this.', 403);
      const [col, val] = ({ suspend: ['status', 'suspended'], restore: ['status', 'active'], 'make-moderator': ['role', 'moderator'], 'make-builder': ['role', 'builder'] } as const)[body.action];
      const user = await db.prepare(`UPDATE users SET ${col} = ? WHERE name = ? AND role != 'owner' RETURNING id`).bind(val, id).first<{ id: string }>();
      if (!user) return fail('No builder has that name.', 404);
      await db.batch([log(user.id), ...(val === 'suspended' ? [db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id)] : [])]);
      return json({ ok: true });
    }
    default: return fail('Unknown action.', 400);
  }
};
