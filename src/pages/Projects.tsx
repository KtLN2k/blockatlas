import { useState } from 'react';
import type { Project } from '../data/projects';
import { PlaceSearch } from '../components/PlaceSearch';
import { ProjectCard, type LikeProps } from '../components/ProjectCard';
import { Eyebrow, Icon } from '../components/ui';
import { link } from '../lib/router';

export default function Projects({ projects, ...like }: { projects: Project[] } & LikeProps) {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('All');
  const tags = ['All', ...new Set(projects.map((p) => p.tag))];
  const q = query.trim().toLowerCase();
  const shown = projects.filter((p) => (tag === 'All' || p.tag === tag) && `${p.title} ${p.place} ${p.country} ${p.builder}`.toLowerCase().includes(q));
  return (
    <section className="wrap page">
      <Eyebrow>Projects</Eyebrow>
      <h1>Places people <em>built.</em></h1>
      <p className="lede">Is your place already here? Search any real spot in the world, or browse what others made.</p>
      <PlaceSearch />
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Kind of place">{tags.map((t) => <button key={t} type="button" className={`chip${tag === t ? ' on' : ''}`} aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button>)}</div>
        <input className="filter" placeholder="Filter by name, country or builder" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter projects" />
      </div>
      <div className="cards">{shown.map((p) => <ProjectCard key={p.id} p={p} {...like} />)}</div>
      {!shown.length && <div className="empty"><h2>Nothing matches yet.</h2><p>Try another word, or be the first to build it.</p><a className="btn dark" {...link('upload')}>Upload a build <Icon name="arrow" /></a></div>}
    </section>
  );
}
