import { useEffect, useMemo, useRef, useState } from 'react';
import Island from './components/Island';
import Scene from './components/Scene';
import MapView from './components/MapView';
import { seedProjects, seedBuilders, type Project, type SceneKind } from './data/projects';
import { searchPlaces, projectsAtPlace, haversineKm, type PlaceResult } from './lib/geo';
import { loadProfile, saveProfile, loadMyProjects, saveMyProjects, loadLikes, saveLikes, fileToImage, downloadProjectPack, type Profile } from './lib/store';

type Route =
  | { page: 'home' | 'projects' | 'map' | 'upload' | 'join' }
  | { page: 'project'; id: string }
  | { page: 'builder'; name: string }
  | { page: 'place'; place: PlaceResult };

function parseRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const [head, ...rest] = hash.split('/');
  const tail = decodeURIComponent(rest.join('/'));
  if (head === 'projects') return { page: 'projects' };
  if (head === 'map') return { page: 'map' };
  if (head === 'upload') return { page: 'upload' };
  if (head === 'join') return { page: 'join' };
  if (head === 'project' && tail) return { page: 'project', id: tail };
  if (head === 'builder' && tail) return { page: 'builder', name: tail };
  if (head === 'place') {
    const q = new URLSearchParams(tail);
    const lat = Number(q.get('lat'));
    const lng = Number(q.get('lng'));
    if (Number.isFinite(lat) && Number.isFinite(lng) && q.get('name')) {
      return { page: 'place', place: { name: q.get('name')!, displayName: q.get('full') || q.get('name')!, lat, lng, country: q.get('country') || undefined } };
    }
  }
  return { page: 'home' };
}
const go = (path: string) => { window.location.hash = `#/${path}`; };
const placePath = (p: PlaceResult) =>
  `place/${new URLSearchParams({ name: p.name, full: p.displayName, lat: String(p.lat), lng: String(p.lng), ...(p.country ? { country: p.country } : {}) }).toString()}`;

function Wordmark() { return <span className="wordmark"><strong>Block</strong><span>Atlas</span></span>; }
function Avatar({ name, color, size = 34 }: { name: string; color?: string; size?: number }) {
  return <span className="avatar" style={{ width: size, height: size, background: color || '#2f9e44', fontSize: size * 0.45 }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>;
}

function PlaceSearch({ autoFocus = false, placeholder = 'Search a real place — try “Central Park, New York”' }: { autoFocus?: boolean; placeholder?: string }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const run = (value: string) => {
    setQ(value);
    window.clearTimeout(timer.current);
    if (value.trim().length < 3) { setResults([]); setSearched(false); return; }
    timer.current = window.setTimeout(async () => {
      setBusy(true);
      setResults(await searchPlaces(value));
      setBusy(false);
      setSearched(true);
    }, 450);
  };
  return (
    <div className="place-search">
      <div className="place-search-box">
        <span aria-hidden="true">🔍</span>
        <input autoFocus={autoFocus} value={q} onChange={(e) => run(e.target.value)} placeholder={placeholder}
          aria-label="Search a real place"
          onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) go(placePath(results[0])); }} />
        {busy && <span className="spinner" aria-label="Searching" />}
      </div>
      {results.length > 0 && (
        <ul className="place-results">
          {results.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button onClick={() => go(placePath(r))}>
                <strong>{r.name}</strong>
                <small>{r.displayName} · {r.lat.toFixed(3)}, {r.lng.toFixed(3)}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {searched && !busy && results.length === 0 && <p className="search-empty">No place found for “{q}”. Try a city, landmark or street name.</p>}
    </div>
  );
}

function Card({ p, liked, onLike }: { p: Project; liked: boolean; onLike: (p: Project) => void }) {
  return (
    <article className="card">
      <button className="card-main" onClick={() => go(`project/${p.id}`)} aria-label={`Open ${p.title}`}>
        <span className="card-art">
          {p.images?.[0] ? <img src={p.images[0]} alt={`Screenshot of ${p.title}`} /> : <Scene p={p} className="scene-svg" />}
          <span className="tag">{p.tag}</span>
          {p.demo && <span className="tag tag-demo">Demo</span>}
          {p.mine && <span className="tag tag-mine">Yours</span>}
        </span>
        <span className="card-body">
          <h3>{p.title}</h3>
          <p>{p.story}</p>
        </span>
      </button>
      <footer className="card-foot">
        <span>📍 {p.place}, {p.country}</span>
        <button className={`like${liked ? ' liked' : ''}`} onClick={() => onLike(p)} aria-label={liked ? 'Unlike' : 'Like'}>♥ {(p.likes + (liked ? 1 : 0)).toLocaleString()}</button>
      </footer>
      <button className="card-builder" onClick={() => go(`builder/${encodeURIComponent(p.builder)}`)}>by {p.builder}</button>
    </article>
  );
}

export default function App() {
  const [route, setRoute] = useState<Route>(parseRoute);
  const [myProjects, setMyProjects] = useState<Project[]>(loadMyProjects);
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [likes, setLikes] = useState<string[]>(loadLikes);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('All');
  const [sort, setSort] = useState<'likes' | 'new'>('likes');
  const [claim, setClaim] = useState<PlaceResult | null>(null);

  useEffect(() => {
    const onHash = () => { setRoute(parseRoute()); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const projects = useMemo(() => [...myProjects, ...seedProjects], [myProjects]);
  const toggleLike = (p: Project) => {
    const next = likes.includes(p.id) ? likes.filter((id) => id !== p.id) : [...likes, p.id];
    setLikes(next);
    saveLikes(next);
  };
  const cardProps = (p: Project) => ({ p, liked: likes.includes(p.id), onLike: toggleLike });

  const tags = ['All', ...Array.from(new Set(projects.map((p) => p.tag)))];
  const filtered = projects
    .filter((p) => (tag === 'All' || p.tag === tag) && (p.title + p.place + p.country + p.builder).toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (sort === 'likes' ? b.likes - a.likes : (b.createdAt || '').localeCompare(a.createdAt || '')));

  const nav = [
    { id: 'home', label: 'Home' }, { id: 'projects', label: 'Projects' },
    { id: 'map', label: 'Map' }, { id: 'upload', label: 'Upload' },
    { id: 'join', label: profile ? profile.name : 'Join' },
  ] as const;

  return (
    <div>
      <header>
        <button className="logo" onClick={() => go('')} aria-label="BlockAtlas home"><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" /><Wordmark /></button>
        <nav aria-label="Main">
          {nav.map((n) => (
            <button key={n.id} className={route.page === n.id ? 'active' : ''} onClick={() => go(n.id === 'home' ? '' : n.id)}>{n.label}</button>
          ))}
        </nav>
        <button className="cta small" onClick={() => go('upload')}>Share a place →</button>
      </header>

      <main>
        {route.page === 'home' && (
          <>
            <section className="hero">
              <div>
                <p className="eyebrow">◆ PEOPLE BUILD REAL PLACES, BLOCK BY BLOCK</p>
                <h1><strong>Block</strong><span>Atlas</span></h1>
                <p className="lede">Build the world together. Search any real place — if someone built it in a voxel world, explore it here. If not, the place is open, and it could be yours.</p>
                <PlaceSearch autoFocus />
                <div className="quick-places">
                  <span>Try:</span>
                  {['Central Park', 'Eiffel Tower', 'Netanya'].map((name) => (
                    <button key={name} className="chip" onClick={async () => { const [r] = await searchPlaces(name); if (r) go(placePath(r)); }}>{name}</button>
                  ))}
                </div>
                <div className="stats">
                  <span><b>{projects.length}</b> places on the map</span>
                  <span><b>{new Set(projects.map((p) => p.country)).size}</b> countries</span>
                  <span><b>{new Set(projects.map((p) => p.builder)).size}</b> builders</span>
                  <span><b>1</b> shared world</span>
                </div>
              </div>
              <Island />
            </section>
            <section>
              <div className="section-head">
                <div><p className="eyebrow">◆ FEATURED PROJECTS</p><h2>Ideas into <em>places.</em></h2></div>
                <button className="ghost" onClick={() => go('projects')}>View all →</button>
              </div>
              <div className="grid">{[...projects].sort((a, b) => b.likes - a.likes).slice(0, 4).map((p) => <Card key={p.id} {...cardProps(p)} />)}</div>
            </section>
            <section className="how">
              <h2>How it works</h2>
              <div className="steps">
                {[
                  ['1', 'Search a real place', 'Central Park, your street, the village you grew up in. See if it is already built — or open.'],
                  ['2', 'Build it & pin it', 'Recreate it in your voxel game, upload screenshots and the story, pinned to its real coordinates.'],
                  ['3', 'Explore & download', 'Tour other builders’ places, download their world files, and one day walk one shared world together.'],
                ].map((s) => <article key={s[0]}><b>{s[0]}</b><h3>{s[1]}</h3><p>{s[2]}</p></article>)}
              </div>
            </section>
          </>
        )}

        {route.page === 'projects' && (
          <section>
            <p className="eyebrow">◆ PROJECTS</p>
            <h2>Places people built</h2>
            <PlaceSearch placeholder="Search a real place to check if it is built…" />
            <div className="toolbar">
              <input className="search" placeholder="Filter projects, countries, builders…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter projects" />
              <select value={sort} onChange={(e) => setSort(e.target.value as 'likes' | 'new')} aria-label="Sort projects">
                <option value="likes">Most liked</option>
                <option value="new">Newest first</option>
              </select>
            </div>
            <div className="chip-row">
              {tags.map((t) => <button key={t} className={`chip${tag === t ? ' chip-on' : ''}`} onClick={() => setTag(t)}>{t}</button>)}
            </div>
            <div className="grid">{filtered.map((p) => <Card key={p.id} {...cardProps(p)} />)}</div>
            {!filtered.length && (
              <div className="empty">
                <h3>No places match yet.</h3>
                <p>That means it is still open. Search the real place above, or be the first to build it.</p>
                <button className="cta" onClick={() => go('upload')}>Build it first →</button>
              </div>
            )}
          </section>
        )}

        {route.page === 'map' && (
          <section>
            <p className="eyebrow">◆ WORLD MAP</p>
            <h2>One map, many builders</h2>
            <p className="lede">Every project is pinned at its real-world coordinates on OpenStreetMap. Click a pin to open the build.</p>
            <MapView projects={projects} onOpen={(p) => go(`project/${p.id}`)} />
            <ul className="place-list">
              {projects.map((p) => (
                <li key={p.id}>
                  <button onClick={() => go(`project/${p.id}`)}>{p.title}</button>
                  <span>{p.place}, {p.country} · {p.lat.toFixed(3)}, {p.lng.toFixed(3)} · by {p.builder}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {route.page === 'place' && (() => {
          const here = projectsAtPlace(route.place, projects);
          const nearby = projects
            .map((p) => ({ p, km: haversineKm(route.place.lat, route.place.lng, p.lat, p.lng) }))
            .filter(({ km }) => km > 25)
            .sort((a, b) => a.km - b.km)
            .slice(0, 3);
          return (
            <section>
              <p className="eyebrow">◆ REAL PLACE</p>
              <h2>{route.place.name}</h2>
              <p className="lede">{route.place.displayName}<br />📍 {route.place.lat.toFixed(4)}, {route.place.lng.toFixed(4)}</p>
              <MapView projects={here} onOpen={(p) => go(`project/${p.id}`)} focus={{ lat: route.place.lat, lng: route.place.lng, zoom: here.length ? 11 : 13 }} openPlace={here.length ? undefined : route.place} height={380} />
              {here.length ? (
                <>
                  <h3 className="subhead">✅ Built on BlockAtlas ({here.length})</h3>
                  <div className="grid">{here.map((p) => <Card key={p.id} {...cardProps(p)} />)}</div>
                </>
              ) : (
                <div className="open-place">
                  <span className="open-badge">OPEN PLACE</span>
                  <h3>Nobody has built {route.place.name} yet.</h3>
                  <p>This spot on the map is empty. Build it in your voxel game, upload your screenshots, and you will be the builder of {route.place.name} on BlockAtlas.</p>
                  <div className="actions">
                    <button className="cta" onClick={() => { setClaim(route.place); go('upload'); }}>🏗️ Build {route.place.name} →</button>
                    <a className="ghost" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${route.place.lat}&mlon=${route.place.lng}#map=15/${route.place.lat}/${route.place.lng}`}>Study the real place ↗</a>
                  </div>
                </div>
              )}
              {nearby.length > 0 && (
                <>
                  <h3 className="subhead">Built nearby</h3>
                  <ul className="place-list">
                    {nearby.map(({ p, km }) => (
                      <li key={p.id}><button onClick={() => go(`project/${p.id}`)}>{p.title}</button><span>{p.place}, {p.country} · {Math.round(km).toLocaleString()} km away</span></li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          );
        })()}

        {route.page === 'project' && (() => {
          const p = projects.find((x) => x.id === route.id);
          if (!p) return <section className="empty"><h2>Project not found</h2><button className="cta" onClick={() => go('projects')}>Browse projects</button></section>;
          const builder = seedBuilders[p.builder];
          const more = projects.filter((x) => x.builder === p.builder && x.id !== p.id);
          return (
            <section>
              <button className="back" onClick={() => go('projects')}>← All projects</button>
              <div className="project-head">
                <div>
                  <p className="eyebrow">◆ {p.tag.toUpperCase()}{p.demo ? ' · DEMO PROJECT' : ''}</p>
                  <h2>{p.title}</h2>
                  <p className="lede">{p.story}</p>
                  <div className="builder-line">
                    <Avatar name={p.builder} color={builder?.color || profile?.color} />
                    <span>Built by <button className="linklike" onClick={() => go(`builder/${encodeURIComponent(p.builder)}`)}>{p.builder}</button>{builder ? ` · ${builder.location}` : ''}</span>
                    <button className={`like${likes.includes(p.id) ? ' liked' : ''}`} onClick={() => toggleLike(p)}>♥ {(p.likes + (likes.includes(p.id) ? 1 : 0)).toLocaleString()}</button>
                  </div>
                  <dl className="facts">
                    <div><dt>Real place</dt><dd>{p.place}, {p.country}</dd></div>
                    <div><dt>Coordinates</dt><dd>{p.lat.toFixed(4)}, {p.lng.toFixed(4)}</dd></div>
                    {p.game && <div><dt>Built in</dt><dd>{p.game}</dd></div>}
                    {p.scale && <div><dt>Scale</dt><dd>{p.scale}</dd></div>}
                  </dl>
                  <div className="actions">
                    {p.downloadUrl
                      ? <a className="cta" href={p.downloadUrl} target="_blank" rel="noreferrer">⬇ Download world file</a>
                      : <button className="cta" onClick={() => downloadProjectPack(p)}>⬇ Download project pack</button>}
                    <a className="ghost" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`}>Open in Google Maps ↗</a>
                  </div>
                  <div className="visit-box">
                    <h3>How visiting / downloading works</h3>
                    <ol>
                      <li>{p.downloadUrl ? 'Download the builder’s world or schematic file above.' : 'This builder has not shared a world file yet, so the download is a project pack (details, coordinates, instructions). When builders add a world link, it appears here.'}</li>
                      <li>World folder (.zip): unzip into your saves folder (Minecraft Java: <code>.minecraft/saves</code>) and open it as a single-player world. Bedrock <code>.mcworld</code> files import when opened.</li>
                      <li>Schematic (.schem / .litematic): paste the build into your own world with WorldEdit or Litematica.</li>
                    </ol>
                  </div>
                </div>
                <div className="gallery">
                  {p.images?.length
                    ? p.images.map((src, i) => <img key={i} src={src} alt={`${p.title} screenshot ${i + 1}`} className={i === 0 ? 'gallery-main' : ''} />)
                    : [0, 1, 2].map((v) => <Scene key={v} p={p} variant={v} className={v === 0 ? 'gallery-main scene-svg' : 'scene-svg'} />)}
                  {!p.images?.length && <small className="gallery-note">Original BlockAtlas artwork — builders replace this with their own screenshots.</small>}
                </div>
              </div>
              <h3 className="subhead">On the real map</h3>
              <MapView projects={[p]} focus={{ lat: p.lat, lng: p.lng, zoom: 12 }} height={340} />
              {more.length > 0 && (
                <>
                  <h3 className="subhead">More by {p.builder}</h3>
                  <div className="grid">{more.map((x) => <Card key={x.id} {...cardProps(x)} />)}</div>
                </>
              )}
            </section>
          );
        })()}

        {route.page === 'builder' && (() => {
          const isMe = profile?.name === route.name;
          const info = isMe && profile ? profile : seedBuilders[route.name];
          const theirs = projects.filter((p) => p.builder === route.name);
          return (
            <section>
              <button className="back" onClick={() => go('projects')}>← All projects</button>
              <div className="profile-head">
                <Avatar name={route.name} color={info?.color} size={84} />
                <div>
                  <h2>{route.name}</h2>
                  <p className="lede">{info?.bio || 'BlockAtlas builder.'}</p>
                  <p className="muted">{info?.location || ''}{info ? ` · building since ${info.since}` : ''} · {theirs.length} place{theirs.length === 1 ? '' : 's'} · ♥ {theirs.reduce((s, p) => s + p.likes, 0).toLocaleString()}</p>
                  {isMe && <button className="ghost" onClick={() => go('join')}>Edit profile</button>}
                </div>
              </div>
              {theirs.length
                ? <div className="grid">{theirs.map((p) => <Card key={p.id} {...cardProps(p)} />)}</div>
                : <div className="empty"><h3>No places yet</h3><p>Every builder starts with one place.</p>{isMe && <button className="cta" onClick={() => go('upload')}>Upload your first place →</button>}</div>}
            </section>
          );
        })()}

        {route.page === 'upload' && (
          <UploadPage
            profile={profile}
            claim={claim}
            onDone={(p, savedToServer) => {
              const next = [p, ...myProjects];
              setMyProjects(next);
              const ok = saveMyProjects(next);
              setClaim(null);
              go(`project/${p.id}`);
              if (!ok) alert('Your project is live in this session, but browser storage is full — remove a screenshot and re-upload to keep it after reload.');
              else if (!savedToServer) console.info('BlockAtlas: saved locally (server database not connected yet).');
            }}
            onNeedProfile={() => go('join')}
          />
        )}

        {route.page === 'join' && (
          <JoinPage
            profile={profile}
            myProjects={myProjects}
            onSave={(p) => { setProfile(p); saveProfile(p); }}
          />
        )}
      </main>

      <footer className="site-footer">
        <Wordmark />
        <p>Build the world together. Original voxel art and builders’ own screenshots only. BlockAtlas is an independent community showcase, not affiliated with Minecraft, Mojang or Microsoft. Map data © OpenStreetMap contributors. Seed projects are labelled demo content.</p>
      </footer>
    </div>
  );
}

function UploadPage({ profile, claim, onDone, onNeedProfile }: {
  profile: Profile | null;
  claim: PlaceResult | null;
  onDone: (p: Project, savedToServer: boolean) => void;
  onNeedProfile: () => void;
}) {
  const [title, setTitle] = useState(claim ? `${claim.name}` : '');
  const [place, setPlace] = useState<PlaceResult | null>(claim);
  const [placeText, setPlaceText] = useState(claim?.displayName || '');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [lat, setLat] = useState(claim ? String(claim.lat) : '');
  const [lng, setLng] = useState(claim ? String(claim.lng) : '');
  const [country, setCountry] = useState(claim?.country || '');
  const [story, setStory] = useState('');
  const [tag, setTag] = useState('Landmark');
  const [scene, setScene] = useState<SceneKind>('street');
  const [game, setGame] = useState('Minecraft Java');
  const [scale, setScale] = useState('1:1');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [worldFileName] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const pickPlace = (r: PlaceResult) => {
    setPlace(r);
    setPlaceText(r.displayName);
    setLat(String(r.lat));
    setLng(String(r.lng));
    setCountry(r.country || '');
    setResults([]);
    if (!title) setTitle(r.name);
  };

  const addImages = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).slice(0, 6 - images.length);
    const data = await Promise.all(picked.map(fileToImage));
    setImages([...images, ...data]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) { onNeedProfile(); return; }
    const la = Number(lat);
    const ln = Number(lng);
    if (!title.trim() || !placeText.trim()) return setError('Give your project a title and pick its real place.');
    if (!Number.isFinite(la) || la < -90 || la > 90 || !Number.isFinite(ln) || ln < -180 || ln > 180) return setError('Coordinates look wrong — pick the place from search, or check latitude/longitude.');
    if (downloadUrl && !/^https:\/\//.test(downloadUrl)) return setError('World download link must start with https://');
    setBusy(true);
    const project: Project = {
      id: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'place'}-${Date.now().toString(36)}`,
      title: title.trim(),
      place: place?.name || placeText.split(',')[0].trim(),
      country: country || placeText.split(',').pop()?.trim() || 'Earth',
      builder: profile.name,
      lat: la, lng: ln, likes: 0, tag, story: story.trim() || 'A real place, rebuilt block by block.',
      hue: Math.floor(Math.random() * 360), scene, images, game, scale,
      downloadUrl: downloadUrl || undefined, worldFileName: worldFileName || undefined,
      mine: true, createdAt: new Date().toISOString(),
    };
    // Save to the server when the database is connected; otherwise the
    // project lives in this browser and appears everywhere immediately.
    let savedToServer = false;
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: project.title, place: project.place, country: project.country, builder_name: project.builder, lat: la, lng: ln, story: project.story, tag, game, scale, download_url: downloadUrl || null }),
      });
      savedToServer = res.status === 201;
    } catch { /* static hosting: local save below */ }
    setBusy(false);
    onDone(project, savedToServer);
  };

  return (
    <section className="narrow">
      <p className="eyebrow">◆ UPLOAD</p>
      <h2>{claim ? `Build ${claim.name}` : 'Share your place'}</h2>
      <p className="lede">Screenshots from your own build, its story, and where it sits in the real world. It appears on the gallery and the map right away.</p>
      {!profile && (
        <div className="notice">You need a builder profile first — it takes ten seconds, no password. <button className="linklike" onClick={onNeedProfile}>Create my profile →</button></div>
      )}
      <form onSubmit={submit}>
        <label>Project title<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Central Park, New York" /></label>
        <label>Real place — search to pin it on the map
          <input value={placeText} placeholder="Start typing: Central Park, my street, Eiffel Tower…"
            onChange={async (e) => { setPlaceText(e.target.value); setPlace(null); if (e.target.value.trim().length >= 3) setResults(await searchPlaces(e.target.value)); }} />
        </label>
        {results.length > 0 && (
          <ul className="place-results static">
            {results.map((r) => (
              <li key={`${r.lat},${r.lng}`}><button type="button" onClick={() => pickPlace(r)}><strong>{r.name}</strong><small>{r.displayName} · {r.lat.toFixed(3)}, {r.lng.toFixed(3)}</small></button></li>
            ))}
          </ul>
        )}
        <div className="row">
          <label>Latitude<input required inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="40.7829" /></label>
          <label>Longitude<input required inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="-73.9654" /></label>
        </div>
        <div className="row">
          <label>Country<input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="United States" /></label>
          <label>Category
            <select value={tag} onChange={(e) => setTag(e.target.value)}>
              {['Landmark', 'City', 'Village', 'Hometown', 'Harbor', 'Nature', 'Street'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
        <label>Screenshots of your build (up to 6)
          <input type="file" accept="image/*" multiple onChange={(e) => addImages(e.target.files)} />
        </label>
        {images.length > 0 && (
          <div className="thumbs">
            {images.map((src, i) => (
              <span key={i}><img src={src} alt={`Upload ${i + 1}`} /><button type="button" aria-label="Remove image" onClick={() => setImages(images.filter((_, j) => j !== i))}>×</button></span>
            ))}
          </div>
        )}
        {!images.length && (
          <label>Cover artwork style (until you add screenshots)
            <select value={scene} onChange={(e) => setScene(e.target.value as SceneKind)}>
              {(['street', 'park', 'castle', 'harbor', 'village', 'canal', 'beach', 'mountain', 'tower', 'windmill'] as SceneKind[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        )}
        <div className="row">
          <label>Built in
            <select value={game} onChange={(e) => setGame(e.target.value)}>
              {['Minecraft Java', 'Minecraft Bedrock', 'Other voxel game'].map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <label>Scale<input value={scale} onChange={(e) => setScale(e.target.value)} placeholder="1:1" /></label>
        </div>
        <label>World / schematic download link (optional)
          <input value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} placeholder="https://… your .zip / .schem / .mcworld file" />
          <small className="hint">Visitors download the file you host (Drive, GitHub release, Modrinth…). Direct file hosting on BlockAtlas comes with the storage launch.</small>
        </label>
        <label>Story<textarea rows={5} value={story} onChange={(e) => setStory(e.target.value)} placeholder="What did you build, and why this place?" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="cta" disabled={busy}>{busy ? 'Publishing…' : profile ? `Publish as ${profile.name}` : 'Create profile to publish'}</button>
        <small className="hint">Only upload screenshots of your own builds. By publishing you keep your rights and let BlockAtlas show them here.</small>
      </form>
    </section>
  );
}

function JoinPage({ profile, myProjects, onSave }: { profile: Profile | null; myProjects: Project[]; onSave: (p: Profile) => void }) {
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [location, setLocation] = useState(profile?.location || '');
  const [color, setColor] = useState(profile?.color || '#2f9e44');
  const [saved, setSaved] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), bio: bio.trim(), location: location.trim(), color, since: profile?.since || String(new Date().getFullYear()) });
    setSaved(true);
  };
  return (
    <section className="narrow">
      <p className="eyebrow">◆ JOIN</p>
      <h2>{profile ? `Hello, ${profile.name}` : 'Browse free. Build with a profile.'}</h2>
      <div className="steps">
        {[
          ['Guest', 'Explore projects, search places and use the map. No account needed.'],
          ['Builder', 'A light profile: name, colour, your places and likes. That is this form.'],
          ['Verified builder', 'At public launch: one-tap Google / Apple / magic-link sign-in for uploads, plots and anti-vandalism. Never a password stored by us.'],
        ].map((s) => <article key={s[0]}><h3>{s[0]}</h3><p>{s[1]}</p></article>)}
      </div>
      <form onSubmit={submit} className="profile-form">
        <div className="profile-preview"><Avatar name={name || '?'} color={color} size={64} /><div><strong>{name || 'Your builder name'}</strong><p className="muted">{location || 'Your town, country'}</p></div></div>
        <label>Builder name<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. BenK" maxLength={30} /></label>
        <label>Bio<textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What do you like to build?" /></label>
        <div className="row">
          <label>Location<input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Netanya, Israel" /></label>
          <label>Avatar colour<input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
        </div>
        <button className="cta">{profile ? 'Save profile' : 'Create my builder profile'}</button>
        {saved && <p className="notice">Profile saved on this device. {myProjects.length ? `You have ${myProjects.length} place(s) on the map.` : 'Now upload your first place.'} <button type="button" className="linklike" onClick={() => go(`builder/${encodeURIComponent(name.trim())}`)}>View my profile →</button></p>}
        <small className="hint">Prototype note: this profile lives in your browser until verified sign-in launches. Nothing is sent anywhere yet.</small>
      </form>
    </section>
  );
}
