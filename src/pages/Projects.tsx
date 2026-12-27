import { useEffect, useRef, useState } from 'react';
import { TAGS, type Project } from '../data/projects';
import { Examples, PlaceList, SCHOOL, SearchStatus, usePlaceSearch } from '../components/PlaceSearch';
import { ProjectCard } from '../components/ProjectCard';
import { Eyebrow, Icon } from '../components/ui';
import { placePath, plain } from '../lib/geo';
import { useMe } from '../lib/me';
import { go, link } from '../lib/router';

/**
 * The page for finding things. One box answers two questions: typing filters the
 * builds on this page, and the search button looks the same words up on the
 * world map, built or not. `find` means the visitor came here to search.
 */
export default function Projects({ projects, loading, offline, kind, find }: { projects: Project[]; loading: boolean; offline: boolean; kind: string | null; find: boolean }) {
  const { open } = useMe();
  const [sort, setSort] = useState<'new' | 'liked'>('new');
  const s = usePlaceSearch();
  const field = useRef<HTMLInputElement>(null);
  const [school, setSchool] = useState(false);
  useEffect(() => { if (find) field.current?.focus({ preventScroll: true }); }, [find]);
  const tag = kind && TAGS.includes(kind) ? kind : 'All';
  const count = (t: string) => projects.filter((p) => t === 'All' || p.tag === t).length;
  const tags = ['All', ...new Set([...projects.map((p) => p.tag), ...(tag === 'All' ? [] : [tag])])];
  const q = plain(s.q);
  const words = s.q.trim();
  const shown = projects.filter((p) => (tag === 'All' || p.tag === tag) && plain(`${p.title} ${p.place} ${p.country} ${p.builder}`).includes(q));
  if (sort === 'liked') shown.sort((a, b) => (b.likes ?? -1) - (a.likes ?? -1));
  const filtered = !!q || tag !== 'All';
  const clear = () => { s.type(''); if (tag !== 'All') go('projects', true); };
  const world = <button type="button" className="btn dark small" disabled={s.busy || words.length < 2} onClick={() => void s.submit()}><Icon name="map" size={16} /> {s.busy ? 'Searching…' : `Look for “${words}” on the world map`}</button>;
  return (
    <section className="wrap page">
      <Eyebrow>Projects</Eyebrow>
      <h1>Places people <em>built.</em></h1>
      <p className="lede">{loading ? 'Real places, rebuilt in Minecraft.' : `${projects.length} real ${projects.length === 1 ? 'place' : 'places'} so far, rebuilt in Minecraft.`} This is an early beta. Each build has pictures from the game and a file to download.</p>
      <div className={`place-search one-search${find ? ' arrive' : ''}`}>
        <form className="search-box" role="search" onSubmit={(e) => { e.preventDefault(); void s.submit(); }}>
          <Icon name="search" size={20} />
          <input ref={field} value={s.q} onChange={(e) => s.type(e.target.value)} placeholder={school ? SCHOOL : 'Find a real place…'} aria-label="Search the builds, or any real place" aria-describedby="search-help" enterKeyHint="search" autoComplete="off" />
          {s.q && <button type="button" className="round clear" aria-label="Clear the search" onClick={() => { s.type(''); field.current?.focus(); }}><Icon name="close" size={16} /></button>}
          <button className="btn dark" disabled={s.busy}>{s.busy ? 'Searching…' : 'Search'}</button>
        </form>
        <Examples onSchool={() => { setSchool(true); s.type(''); field.current?.focus(); }} />
        <p className="hint" id="search-help"><b>Search</b> finds any real place in the world, built or not. <b>Typing</b> also filters the builds below.</p>
        {!s.busy && s.found && s.found.length > 0 && <PlaceList inline results={s.found} credit onPick={(r) => { s.reset(); go(placePath(r)); }} />}
        {(s.busy || s.error || s.found?.length === 0) && <SearchStatus s={s} />}
      </div>
      <h2 className="mid builds">Builds so far</h2>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Kind of place">{tags.map((t) => <a key={t} className={`chip${tag === t ? ' on' : ''}`} aria-current={tag === t ? 'true' : undefined} {...link(t === 'All' ? 'projects' : `projects?kind=${encodeURIComponent(t)}`, true)}>{t} <small>{loading ? '' : count(t)}</small></a>)}</div>
        {open && <div className="tools"><select className="filter sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort projects"><option value="new">Newest first</option><option value="liked">Most liked</option></select></div>}
      </div>
      {offline && <div className="notice"><p>We could not load the shared projects. These are only the ones we opened with.</p><button type="button" className="btn light small" onClick={() => window.location.reload()}>Try again</button></div>}
      <p className="results" role="status">{loading ? 'Loading the builds…' : filtered ? <>{shown.length} of {projects.length} {projects.length === 1 ? 'build' : 'builds'} <button type="button" className="text-link" onClick={clear}>Show all</button></> : ''}</p>
      <div className="cards" aria-busy={loading}>{loading ? [0, 1, 2].map((i) => <div key={i} className="card ghost" aria-hidden="true"><div className="card-art" /><div className="card-body" /></div>) : shown.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
      {!loading && !shown.length && (
        <div className="empty">
          <h2>{q ? `None of our ${projects.length} builds matches “${words}”.` : `No ${tag.toLowerCase()} here yet.`}</h2>
          <p>{q ? 'That only means it is not here. Look on the world map to see the real place.' : 'The site is young. Search the map for a place you know, or look at the other builds.'}</p>
          <div className="actions center">{q && words.length > 1 ? world : <a className="btn dark" {...link('map')}>Open the world map <Icon name="arrow" /></a>}<button type="button" className="btn light" onClick={clear}>Show all builds</button></div>
        </div>
      )}
    </section>
  );
}
