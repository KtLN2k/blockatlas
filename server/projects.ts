import { clean, type Env } from './http';
import { deleteFiles } from './files';
import type { User } from './session';
import { GAMES, TAGS } from '../src/data/projects';

export const isModerator = (u: User | null | undefined): boolean => !!u && u.status === 'active' && u.role !== 'builder';

export type ProjectInput = { title: string; place: string; country: string; lat: number; lng: number; osm: string | null; tag: string; game: string; scale: string; story: string; area: boolean };
export function checkProject(b: Record<string, unknown>): ProjectInput | { error: string } {
  const p = { title: clean(b.title, 80), place: clean(b.place, 80), country: clean(b.country, 60), scale: clean(b.scale, 12), story: clean(b.story, 2000, true) };
  if (p.title.length < 3) return { error: 'Give your project a title.' };
  if (!p.place || !p.country) return { error: 'Pick the real place and its country.' };
  if (typeof b.lat !== 'number' || typeof b.lng !== 'number' || !(Math.abs(b.lat) <= 90) || !(Math.abs(b.lng) <= 180)) return { error: 'The coordinates are not valid.' };
  if (!TAGS.includes(b.tag as string) || !GAMES.includes(b.game as string)) return { error: 'Pick the kind of place and the edition of Minecraft.' };
  if (b.ownBuild !== true) return { error: 'Confirm that this is your own Minecraft build, shown in screenshots from the game.' };
  const osm = typeof b.osm === 'string' && /^(node|way|relation)\/\d{1,15}$/.test(b.osm) ? b.osm : null;
  return { ...p, lat: b.lat, lng: b.lng, osm, tag: b.tag as string, game: b.game as string, area: b.area === true };
}
export const newId = (title: string): string => {
  const slug = title.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return `${slug || 'place'}-${crypto.randomUUID().slice(0, 8)}`;
};

type Row = Record<string, unknown> & { images: string | null; world_id: string | null };
const SELECT = `SELECT p.id, p.title, p.place, p.country, p.lat, p.lng, p.osm, p.tag, p.game, p.scale, p.story, p.status, p.note, p.flags, p.auto, p.created_at, p.published_at,
  u.name AS builder, u.color AS builder_color, p.user_id,
  (SELECT COUNT(*) FROM likes l WHERE l.project_id = p.id) AS likes,
  EXISTS (SELECT 1 FROM likes l WHERE l.project_id = p.id AND l.user_id = ?1) AS liked,
  (SELECT group_concat(id) FROM (SELECT id FROM images i WHERE i.project_id = p.id ORDER BY i.created_at)) AS images,
  w.id AS world_id, w.name AS world_name, w.bytes AS world_bytes
  FROM projects p JOIN users u ON u.id = p.user_id LEFT JOIN worlds w ON w.project_id = p.id`;

const shape = (r: Row, viewer: User | null) => {
  const mine = !!viewer && r.user_id === viewer.id;
  const full = mine || isModerator(viewer);
  return {
    id: r.id, title: r.title, place: r.place, country: r.country, lat: r.lat, lng: r.lng, osm: r.osm ?? undefined, tag: r.tag, game: r.game,
    scale: r.scale || undefined, story: r.story, builder: r.builder, builderColor: r.builder_color, likes: r.likes, liked: !!r.liked, mine,
    images: r.images ? r.images.split(',').map((id) => `/media/${id}`) : [],
    world: r.world_id ? { url: `/media/world/${r.world_id}`, name: r.world_name, bytes: r.world_bytes } : undefined,
    createdAt: r.published_at ?? r.created_at, ...(full ? { status: r.status, note: r.note || undefined } : {}),
    ...(isModerator(viewer) ? { flags: JSON.parse(String(r.flags)) as string[], auto: !!r.auto } : {}),
  };
};

export async function listProjects(db: D1Database, viewer: User | null, where: string, binds: unknown[] = [], order = 'p.published_at DESC', limit = 200) {
  const { results } = await db.prepare(`${SELECT} WHERE ${where} ORDER BY ${order} LIMIT ${limit}`).bind(viewer?.id ?? '', ...binds).all<Row>();
  return results.map((r) => shape(r, viewer));
}
/** A project the viewer may see: published, their own, or any for a moderator. */
export async function findProject(db: D1Database, viewer: User | null, id: string) {
  const all = isModerator(viewer) ? 1 : 0;
  return (await listProjects(db, viewer, `p.id = ?2 AND ((${PUBLIC}) OR p.user_id = ?1 OR ?3 = 1)`, [id, all], 'p.id', 1))[0] ?? null;
}
/** What everyone may see. A build without a world or schematic to download is never public. */
export const PUBLIC = "p.status = 'published' AND u.status = 'active' AND EXISTS (SELECT 1 FROM worlds x WHERE x.project_id = p.id)";
/** A build is complete with a screenshot and a download. */
export const COMPLETE = 'EXISTS (SELECT 1 FROM images WHERE project_id = projects.id) AND EXISTS (SELECT 1 FROM worlds WHERE project_id = projects.id)';

/** The public list, stored for half a minute so that a crowd does not wear out the database. */
export const LIST_SECONDS = 30;
export const listKey = (request: Request) => new Request(new URL('/api/projects', request.url));
export const listCache = () => (caches as unknown as { default: Cache }).default;
export const forgetList = (request: Request) => listCache().delete(listKey(request)).catch(() => false);

export async function fileKeys(db: D1Database, column: 'id' | 'user_id', value: string): Promise<string[]> {
  const { results } = await db.prepare(`SELECT 'image/' || i.id AS k FROM images i JOIN projects p ON p.id = i.project_id WHERE p.${column} = ?1
    UNION ALL SELECT 'world/' || w.id FROM worlds w JOIN projects p ON p.id = w.project_id WHERE p.${column} = ?1`).bind(value).all<{ k: string }>();
  return results.map((r) => r.k);
}
export async function deleteProject(env: Env, id: string): Promise<void> {
  const keys = await fileKeys(env.DB!, 'id', id);
  await env.DB!.batch([env.DB!.prepare('DELETE FROM projects WHERE id = ?').bind(id), env.DB!.prepare('DELETE FROM comments WHERE project_id = ?').bind(id)]);
  await deleteFiles(env, keys);
}
