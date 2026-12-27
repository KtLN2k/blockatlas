import { useState } from 'react';
import type { Project } from '../data/projects';
import LazyMap from '../components/LazyMap';
import { PlaceSearch } from '../components/PlaceSearch';
import StillOpen, { openPlaces } from '../components/StillOpen';
import { Eyebrow } from '../components/ui';
import { placePath } from '../lib/geo';
import { go, link } from '../lib/router';

export default function MapPage({ projects, loading, offline }: { projects: Project[]; loading: boolean; offline: boolean }) {
  const [showOpen, setShowOpen] = useState(true);
  const open = loading || offline ? [] : openPlaces(projects);
  const count = `${projects.length} ${projects.length === 1 ? 'build' : 'builds'}`;
  return (
    <section className="wrap page">
      <Eyebrow>World map</Eyebrow>
      <h1>One map, many <em>builders.</em></h1>
      <p className="lede">Search any real place on Earth. You see who built it in Minecraft, or that it is still open.</p>
      <PlaceSearch />
      {offline && <div className="notice"><p>We could not load the shared builds, so some pins may be missing.</p><button type="button" className="btn light small" onClick={() => window.location.reload()}>Try again</button></div>}
      <div className="map-key">
        <p><b>{loading ? 'Counting the builds…' : `${count} so far.`}</b> This is an early beta, and most of the world is still open.</p>
        <ul aria-label="What the pins mean">
          <li><i className="key built" aria-hidden="true" /> Built, with a download</li>
          <li><label><input type="checkbox" checked={showOpen} onChange={(e) => setShowOpen(e.target.checked)} /><i className="key open" aria-hidden="true" /> Open: some famous places nobody has built here</label></li>
        </ul>
      </div>
      <LazyMap projects={projects} onOpen={(p) => go(`project/${encodeURIComponent(p.id)}`)} open={showOpen ? open : []} onOpenPlace={(p) => go(placePath(p))} />
      <h2 className="mid">Built so far</h2>
      <ul className="rows">{!loading && projects.map((p) => <li key={p.id}><a {...link(`project/${encodeURIComponent(p.id)}`)}>{p.title}</a><span>{p.place}, {p.country}</span></li>)}</ul>
      {!loading && !offline && <StillOpen projects={projects} />}
    </section>
  );
}
