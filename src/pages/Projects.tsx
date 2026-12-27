import { useState } from 'react';
import type { Project } from '../data/projects';
import { PlaceSearch } from '../components/PlaceSearch';
import { ProjectCard } from '../components/ProjectCard';
import { Eyebrow, Icon } from '../components/ui';
import { plain } from '../lib/geo';
import { link } from '../lib/router';

export default function Projects({ projects, loading, offline }: { projects: Project[]; loading: boolean; offline: boolean }) {
  const [sort, setSort] = useState<'new' | 'liked'>('new');
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('All');
  const tags = ['All', ...new Set(projects.map((p) => p.tag))];
  const q = plain(query);
  const shown = projects.filter((p) => (tag === 'All' || p.tag === tag) && plain(`${p.title} ${p.place} ${p.country} ${p.builder}`).includes(q));
  if (sort === 'liked') shown.sort((a, b) => (b.likes ?? -1) - (a.likes ?? -1));
  return (
    <section className="wrap page">
      <Eyebrow>Projects</Eyebrow>
      <h1>Places people <em>built.</em></h1>
      <p className="lede">Minecraft builds of real places, open to every builder. Each has screenshots from the game and a world or schematic to download.</p>
      <PlaceSearch />
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Kind of place">{tags.map((t) => <button key={t} type="button" className={`chip${tag === t ? ' on' : ''}`} aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button>)}</div>
        <div className="tools"><input className="filter" placeholder="Filter by name, country or builder" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter projects" /><select className="filter sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort projects"><option value="new">Newest first</option><option value="liked">Most liked</option></select></div>
      </div>
      {offline && <div className="notice"><p>We could not load the shared projects. These are only the ones we opened with.</p><button type="button" className="btn light small" onClick={() => window.location.reload()}>Try again</button></div>}
      <h2 className="sr-only">Results</h2>
      <div className="cards" aria-busy={loading}>{loading ? [0, 1, 2].map((i) => <div key={i} className="card ghost" aria-hidden="true"><div className="card-art" /><div className="card-body" /></div>) : shown.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
      {!loading && !shown.length && <div className="empty"><h2>Nobody has uploaded this yet.</h2><p>So it is open. Find the real place on the map and claim it, or upload a build you already have.</p><div className="actions center"><a className="btn dark" {...link('map')}>Find an open place <Icon name="arrow" /></a><a className="btn light" {...link('upload')}>Upload a build</a></div></div>}
    </section>
  );
}
