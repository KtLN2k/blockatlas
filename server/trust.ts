// Who may publish without waiting. Trust is earned with builds that a person
// approved, and lost when one is taken down.
import { seedProjects } from '../src/data/projects';
import { hasLink, hasRudeWord } from './words';

export const TRUST = { approved: 3, perDay: 3 };
export type History = { approved: number; published: number; rejected: number; strikes: number; since: string };

export async function historyOf(db: D1Database, userId: string): Promise<History> {
  return (await db.prepare(`SELECT u.strikes, u.created_at AS since,
    (SELECT COUNT(*) FROM projects WHERE user_id = u.id AND status = 'published') AS published,
    (SELECT COUNT(*) FROM projects WHERE user_id = u.id AND status = 'published' AND auto = 0) AS approved,
    (SELECT COUNT(*) FROM projects WHERE user_id = u.id AND status = 'rejected') AS rejected
    FROM users u WHERE u.id = ?`).bind(userId).first<History>())!;
}
export const isTrusted = (h: Pick<History, 'approved' | 'strikes'>): boolean => h.approved >= TRUST.approved && h.strikes === 0;

/** Looks at a finished draft and writes down what a reviewer should know. */
export async function checkDraft(db: D1Database, id: string): Promise<string[]> {
  const p = await db.prepare('SELECT title, story, flags FROM projects WHERE id = ?').bind(id).first<{ title: string; story: string; flags: string }>();
  if (!p) return [];
  const [world, pictures] = await db.batch<{ title: string | null; sha256: string }>([
    db.prepare(`SELECT w.sha256, (SELECT group_concat(o.title, ', ') FROM worlds x JOIN projects o ON o.id = x.project_id WHERE x.sha256 = w.sha256 AND x.project_id != w.project_id AND o.status != 'draft') AS title
      FROM worlds w WHERE w.project_id = ? AND w.sha256 != ''`).bind(id),
    db.prepare(`SELECT DISTINCT o.title, i.sha256 FROM images i JOIN images x ON x.sha256 = i.sha256 AND x.project_id != i.project_id JOIN projects o ON o.id = x.project_id
      WHERE i.project_id = ? AND i.sha256 != '' AND o.status != 'draft' LIMIT 5`).bind(id),
  ]);
  const flags: string[] = [];
  const file = world.results[0];
  const same = [file?.title, file && seedProjects.find((s) => s.world?.sha256 === file.sha256)?.title].filter(Boolean);
  if (same.length) flags.push(`The very same file is already here: ${same.join(', ')}. Ask who built it before you publish.`);
  if (pictures.results.length) flags.push(`A screenshot is already used by: ${pictures.results.map((r) => r.title).join(', ')}.`);
  const text = `${p.title}\n${p.story}`;
  if (hasLink(text)) flags.push('There is a link in the title or story.');
  if (hasRudeWord(text)) flags.push('There may be a rude word in the title or story.');
  return flags;
}
