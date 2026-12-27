import type { Project } from '../data/projects';
import LazyMap from '../components/LazyMap';
import { PlaceSearch } from '../components/PlaceSearch';
import StillOpen from '../components/StillOpen';
import { Eyebrow } from '../components/ui';
import { go, link } from '../lib/router';

export default function MapPage({ projects, loading, offline }: { projects: Project[]; loading: boolean; offline: boolean }) {
  return (
    <section className="wrap page">
      <Eyebrow>World map</Eyebrow>
      <h1>One map, many <em>builders.</em></h1>
      <p className="lede">Every Minecraft build stands at its real coordinates. Search a place to see who built it, or claim it while it is still open.</p>
      <PlaceSearch />
      {offline && <div className="notice"><p>We could not load the shared builds, so some pins may be missing.</p><button type="button" className="btn light small" onClick={() => window.location.reload()}>Try again</button></div>}
      <LazyMap projects={projects} onOpen={(p) => go(`project/${encodeURIComponent(p.id)}`)} />
      <ul className="rows">{!loading && projects.map((p) => <li key={p.id}><a {...link(`project/${encodeURIComponent(p.id)}`)}>{p.title}</a><span>{p.place}, {p.country}</span></li>)}</ul>
      {!loading && !offline && <StillOpen projects={projects} />}
    </section>
  );
}
