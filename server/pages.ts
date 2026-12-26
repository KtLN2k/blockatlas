// Puts the right title, description and picture into a page before it is sent,
// so links look right when shared and search engines see what a page is about.
import { listProjects, PUBLIC } from './projects';
import type { Env } from './http';
import { nameKey } from './profile';

export type Meta = { title: string; description: string; image?: string; status?: number; hidden?: boolean };
type PageEnv = Env & { ASSETS: Fetcher };

const EXAMPLES: Record<string, [string, string]> = {
  kinderdijk: ['Windmills of Kinderdijk', 'Tall mills, a quiet canal and a field of golden wheat, rebuilt block by block.'],
  prague: ['Prague Castle Hill', 'Spires, red roofs and the old town climbing up from the river.'],
  jaffa: ['Jaffa Old Port', 'Stone houses, fishing boats and sunset over the Mediterranean.'],
  hallstatt: ['Hallstatt Lakeside', 'A tiny village between a green mountain and a still lake.'],
};
export const EXAMPLE_IDS = Object.keys(EXAMPLES);
const FIXED: Record<string, Meta> = {
  projects: { title: 'Projects', description: 'Real places rebuilt in voxel worlds. Browse the builds, or search for a place that is still open.' },
  map: { title: 'World map', description: 'Every build at its real coordinates. Search a place to see if it is built or still open.' },
  upload: { title: 'Upload', description: 'Share the real place you rebuilt: screenshots, its story and where it stands in the world.' },
  join: { title: 'Join', description: 'Put your builder name on a real place.' },
  privacy: { title: 'Privacy', description: 'What Voxely keeps, what it does not, and your choices.' },
  terms: { title: 'Terms', description: 'The rules for using Voxely.' },
  copyright: { title: 'Copyright', description: 'How to report work that was used without permission.' },
};
const missing: Meta = { title: 'Page not found', description: 'The link may be old or mistyped.', status: 404, hidden: true };
const cut = (s: string, n = 155) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export async function metaFor(env: Env, url: URL): Promise<Meta> {
  const [head, tail] = url.pathname.replace(/^\/|\/$/g, '').split('/');
  let id = '';
  try { id = decodeURIComponent(tail ?? ''); } catch { return missing; }
  if (!tail && FIXED[head]) return FIXED[head];
  if (head === 'place') {
    const name = url.searchParams.get('name')?.trim().slice(0, 80);
    return name ? { title: name, description: `Has anyone built ${name} yet? See it on the map, or be the first.`, hidden: true } : missing;
  }
  if (head === 'project' && id) {
    if (EXAMPLES[id]) return { title: EXAMPLES[id][0], description: EXAMPLES[id][1] };
    // Not public, or saved in the visitor's own browser: the page itself decides what to show.
    const p = env.DB && (await listProjects(env.DB, null, `${PUBLIC} AND p.id = ?2`, [id], 'p.id', 1))[0];
    return p ? { title: String(p.title), description: cut(`${p.place}, ${p.country}, by ${p.builder}. ${p.story}`), image: p.images[0] } : { ...missing, title: 'Project' };
  }
  if (head === 'builder' && id) {
    if (id === 'Voxely') return { title: 'Voxely', description: 'Example builds that show how the atlas works.' };
    const b = await env.DB?.prepare("SELECT name, bio FROM users WHERE name_key = ? AND status = 'active'").bind(nameKey(id).slice(0, 60)).first<{ name: string; bio: string }>();
    return b ? { title: b.name, description: cut(b.bio || `Places built by ${b.name}.`) } : { ...missing, title: 'Builder' };
  }
  return missing;
}

export async function page(request: Request, env: PageEnv): Promise<Response> {
  const url = new URL(request.url);
  const [shell, meta] = await Promise.all([
    env.ASSETS.fetch(new URL('/', url)),
    metaFor(env, url).catch((err): Meta => { console.error('page meta', err instanceof Error ? err.message : err); return { title: 'Voxely', description: '' }; }),
  ]);
  const title = `${meta.title} · Voxely`;
  const set = (value: string) => ({ element(e: Element) { e.setAttribute('content', value); } });
  let out = new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:url"]', set(url.origin + url.pathname))
    .on('link[rel="canonical"]', { element(e) { e.setAttribute('href', url.origin + url.pathname); } });
  if (meta.description) out = out.on('meta[name="description"]', set(meta.description)).on('meta[property="og:description"]', set(meta.description));
  if (meta.image) out = out.on('meta[property="og:image"]', set(url.origin + meta.image));
  if (meta.hidden) out = out.on('head', { element(e) { e.append('<meta name="robots" content="noindex">', { html: true }); } });
  const res = out.transform(new Response(shell.body, shell));
  return new Response(res.body, { status: meta.status ?? 200, headers: { ...Object.fromEntries(shell.headers), 'cache-control': 'public, max-age=0, must-revalidate' } });
}
