import { clean, fail, json, readJson, type Api } from '../../../server/http';
import { deleteFiles } from '../../../server/files';
import { nameKey } from '../../../server/profile';
import { COMPLETE, fileKeys } from '../../../server/projects';

/** One review decision. Every decision is written to the log. */
export const onRequestPost: Api = async ({ request, env, data }) => {
  const db = env.DB!;
  const body = await readJson(request);
  const id = clean(body?.id, 80);
  const note = clean(body?.note, 300, true);
  // Nobody decides about their own work, except the owner.
  const others = data.user!.role === 'owner' ? '' : "AND user_id != ?";
  const me = others ? [data.user!.id] : [];
  const log = (subject: string) => db.prepare('INSERT INTO review_log (subject, moderator_id, action) VALUES (?, ?, ?)').bind(subject, data.user!.id, String(body!.action));
  const done = (changed: number) => (changed ? json({ ok: true }) : fail('This was already handled.', 409));
  switch (body?.action) {
    case 'publish': {
      const [r] = await db.batch([db.prepare(`UPDATE projects SET status = 'published', note = '', published_at = datetime('now') WHERE id = ? AND status = 'pending' AND ${COMPLETE} ${others}`).bind(id, ...me), log(id)]);
      return done(r.meta.changes);
    }
    case 'reject': {
      if (!note) return fail('Tell the builder what to change.', 400);
      const [r] = await db.batch([db.prepare(`UPDATE projects SET status = 'rejected', note = ? WHERE id = ? AND status = 'pending' ${others}`).bind(note, id, ...me), log(id)]);
      return done(r.meta.changes);
    }
    case 'remove': {
      const keys = await fileKeys(db, 'id', id);
      const [r] = await db.batch([
        db.prepare("UPDATE projects SET status = 'removed', note = ? WHERE id = ? AND status = 'published'").bind(note || 'Removed after a report.', id),
        db.prepare("UPDATE reports SET status = 'closed', closed_at = datetime('now') WHERE project_id = ? AND status = 'open'").bind(id),
        db.prepare("DELETE FROM images WHERE project_id = ? AND EXISTS (SELECT 1 FROM projects WHERE id = ? AND status = 'removed')").bind(id, id),
        db.prepare("DELETE FROM worlds WHERE project_id = ? AND EXISTS (SELECT 1 FROM projects WHERE id = ? AND status = 'removed')").bind(id, id),
        db.prepare('DELETE FROM comments WHERE project_id = ?').bind(id),
        log(id),
      ]);
      // Taking a place down costs the builder the trust to publish alone.
      if (r.meta.changes) await db.prepare('UPDATE users SET strikes = strikes + 1 WHERE id = (SELECT user_id FROM projects WHERE id = ?)').bind(id).run();
      if (r.meta.changes) await deleteFiles(env, keys);
      return done(r.meta.changes);
    }
    case 'dismiss': {
      const [r] = await db.batch([db.prepare("UPDATE reports SET status = 'closed', closed_at = datetime('now') WHERE id = ? AND status = 'open'").bind(id), log(id)]);
      return done(r.meta.changes);
    }
    case 'approve-comment': {
      const [r] = await db.batch([db.prepare(`UPDATE comments SET status = 'visible', reports = 0 WHERE id = ? AND (status = 'pending' OR reports > 0) AND status != 'removed' ${others}`).bind(id, ...me), log(id)]);
      return done(r.meta.changes);
    }
    case 'remove-comment': {
      const [r] = await db.batch([db.prepare("UPDATE comments SET status = 'removed', note = '' WHERE id = ? AND status != 'removed'").bind(id), log(id)]);
      return done(r.meta.changes);
    }
    case 'forgive': {
      if (data.user!.role !== 'owner') return fail('Only the owner can do this.', 403);
      const user = await db.prepare('UPDATE users SET strikes = 0 WHERE name_key = ? RETURNING id').bind(nameKey(id)).first<{ id: string }>();
      if (!user) return fail('No builder has that name.', 404);
      await log(user.id).run();
      return json({ ok: true });
    }
    case 'close-message': {
      if (data.user!.role !== 'owner') return fail('Only the owner can do this.', 403);
      const r = await db.prepare("UPDATE messages SET status = 'closed', closed_at = datetime('now') WHERE id = ? AND status = 'open'").bind(id).run();
      return done(r.meta.changes);
    }
    case 'suspend': case 'restore': case 'make-moderator': case 'make-builder': {
      if (data.user!.role !== 'owner') return fail('Only the owner can do this.', 403);
      const [col, val] = ({ suspend: ['status', 'suspended'], restore: ['status', 'active'], 'make-moderator': ['role', 'moderator'], 'make-builder': ['role', 'builder'] } as const)[body.action];
      const user = await db.prepare(`UPDATE users SET ${col} = ? WHERE name_key = ? AND role != 'owner' RETURNING id`).bind(val, nameKey(id)).first<{ id: string }>();
      if (!user) return fail('No builder has that name.', 404);
      await db.batch([log(user.id), ...(val === 'suspended' ? [db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id)] : [])]);
      return json({ ok: true });
    }
    default: return fail('Unknown action.', 400);
  }
};
