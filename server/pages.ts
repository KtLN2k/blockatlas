// Puts the right title, description and picture into a page before it is sent,
// so links look right when shared and search engines see what a page is about.
import { listProjects, PUBLIC } from './projects';
import type { Env } from './http';
import { BRAND } from '../src/lib/brand';
import { nameKey } from './profile';
import { seedProjects } from '../src/data/projects';

export type Meta = { title: string; description: string; image?: string; status?: number; hidden?: boolean; data?: object; download?: { url: string; name: string } };
type PageEnv = Env & { ASSETS: Fetcher };

const fixed = (open: boolean): Record<string, Meta> => ({
  projects: { title: 'Projects', description: 'The first Minecraft builds of real places in our early beta, with pictures from the game and a world or schematic to download.' },
  map: { title: 'World map', description: 'Search any real place on Earth. See who built it in Minecraft, or that it is still open.' },
  upload: { title: 'Upload', description: open ? 'Share a real place you rebuilt in Minecraft: screenshots, the world or schematic, and where it stands.' : 'Uploads open soon. See what a build of a real place needs, and prepare a draft in your browser.' },
  join: { title: 'Join', description: open ? 'Put your builder name on a real place.' : 'Builder accounts open soon. Looking around, searching and downloading need no account.' },
  privacy: { title: 'Privacy', description: `What ${BRAND.name} keeps, what it does not, and your choices.` },
  terms: { title: 'Terms', description: `The rules for using ${BRAND.name}.` },
  about: { title: 'About', description: 'An open platform for Minecraft builds of real places, in early beta: find them on a map and download them.' },
  credits: { title: 'Credits', description: `The builders and licences behind the Minecraft builds that opened ${BRAND.name}.` },
  copyright: { title: 'Copyright', description: 'How to report work that was used without permission.' },
  review: { title: 'Review', description: '', hidden: true },
  guide: { title: 'How it works', description: 'From a real place to the map, step by step: find it, see if it is built, build it in your own Minecraft, and share it.' },
  rules: { title: 'Upload rules', description: 'What you can upload, how it is checked, and when builders may publish at once.' },
  contact: { title: 'Contact', description: `Write to the people behind ${BRAND.name}.` },
});
const missing: Meta = { title: 'Page not found', description: 'The link may be old or mistyped.', status: 404, hidden: true };
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cut = (s: string, n = 155) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

type Build = { title: string; place: string; country: string; lat: number; lng: number; builder: string; story: string; game?: string; image?: string; licence?: string; world?: { url?: string; name: string } };
/** What a build is, in the words search engines read (schema.org). */
const buildMeta = (b: Build, origin: string, path: string, description: string): Meta => ({
  title: b.title, description, image: b.image, ...(b.world?.url ? { download: { url: b.world.url, name: b.world.name } } : {}),
  data: {
    '@context': 'https://schema.org', '@type': 'CreativeWork', name: b.title, description, url: origin + path, ...(b.image ? { image: origin + b.image } : {}), ...(b.licence ? { license: origin + b.licence } : {}),
    creator: { '@type': 'Person', name: b.builder }, isAccessibleForFree: true, material: b.game,
    contentLocation: { '@type': 'Place', name: `${b.place}, ${b.country}`, geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng } },
  },
});

export async function metaFor(env: Env, url: URL): Promise<Meta> {
  const [head, tail] = url.pathname.replace(/^\/|\/$/g, '').split('/');
  let id = '';
  try { id = decodeURIComponent(tail ?? ''); } catch { return missing; }
  const page = tail ? undefined : fixed(!!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET))[head];
  if (page) return page;
  if (head === 'place') {
    const name = url.searchParams.get('name')?.trim().slice(0, 80);
    return name ? { title: name, description: `Has anyone built ${name} in Minecraft yet? See it on the map.`, hidden: true } : missing;
  }
  if (head === 'project' && id) {
    const seed = seedProjects.find((p) => p.id === id);
    if (seed) return buildMeta({ ...seed, image: `/builds/${id}.jpg`, licence: seed.credit?.licenceFile }, url.origin, `/project/${id}`, cut(`${seed.place}, ${seed.country}, built in Minecraft. ${seed.story}`));
    // Not public, or saved in the visitor's own browser: the page itself decides what to show.
    const p = env.DB && (await listProjects(env.DB, null, `${PUBLIC} AND p.id = ?2`, [id], 'p.id', 1))[0];
    return p ? buildMeta({ ...(p as unknown as Build), image: p.images[0] }, url.origin, `/project/${encodeURIComponent(id)}`, cut(`${p.place}, ${p.country}, by ${p.builder}. ${p.story}`)) : { ...missing, title: 'Project' };
  }
  if (head === 'builder' && id) {
    const people = seedProjects.find((p) => p.builder === id)?.credit?.people;
    if (people) return { title: id, description: `Minecraft builds by ${people}.` };
    const b = await env.DB?.prepare("SELECT name, bio FROM users WHERE name_key = ? AND status = 'active'").bind(nameKey(id).slice(0, 60)).first<{ name: string; bio: string }>();
    return b ? { title: b.name, description: cut(b.bio || `Places built by ${b.name}.`) } : { ...missing, title: 'Builder' };
  }
  return missing;
}

export async function page(request: Request, env: PageEnv): Promise<Response> {
  const url = new URL(request.url);
  const [shell, meta] = await Promise.all([
    env.ASSETS.fetch(new URL('/', url)),
    metaFor(env, url).catch((err): Meta => { console.error('page meta', err instanceof Error ? err.message : err); return { title: BRAND.tagline, description: '' }; }),
  ]);
  const title = `${meta.title} · ${BRAND.name}`;
  const set = (value: string) => ({ element(e: Element) { e.setAttribute('content', value); } });
  let out = new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:url"]', set(url.origin + url.pathname))
    .on('link[rel="canonical"]', { element(e) { e.setAttribute('href', url.origin + url.pathname); } });
  if (meta.description) out = out.on('meta[name="description"]', set(meta.description)).on('meta[property="og:description"]', set(meta.description));
  if (meta.image) out = out.on('meta[property="og:image"]', set(url.origin + meta.image)).on('meta[property="og:image:width"], meta[property="og:image:height"]', { element(e) { e.remove(); } });
  if (meta.hidden) out = out.on('head', { element(e) { e.append('<meta name="robots" content="noindex">', { html: true }); } });
  if (meta.data) out = out.on('head', { element(e) { e.append(`<script type="application/ld+json">${JSON.stringify(meta.data).replace(/</g, '\\u003c')}</script>`, { html: true }); } });
  // Whoever has scripts switched off still reads what the page is about.
  if (meta.description) out = out.on('noscript', { element(e) {
    const p = (html: string) => `<p style="font:18px/1.6 system-ui;padding:0 20px;text-align:center">${html}</p>`;
    e.setInnerContent(`<h1 style="font:700 28px/1.3 system-ui;padding:40px 20px 0;text-align:center">${escape(meta.title)}</h1>${p(escape(meta.description))}${meta.download ? p(`<a href="${escape(meta.download.url)}">Download ${escape(meta.download.name)}</a>`) : ''}${p(`${BRAND.name} needs JavaScript to show the map and the projects.`)}`, { html: true });
  } });
  const res = out.transform(new Response(shell.body, shell));
  return new Response(res.body, { status: meta.status ?? 200, headers: { ...Object.fromEntries(shell.headers), 'cache-control': 'public, max-age=0, must-revalidate' } });
}
