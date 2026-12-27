import type { Project } from '../data/projects';
import LazyMap from '../components/LazyMap';
import { PlaceSearch } from '../components/PlaceSearch';
import { Eyebrow } from '../components/ui';
import { go, link } from '../lib/router';

export default function MapPage({ projects, loading }: { projects: Project[]; loading: boolean }) {
  return (
    <section className="wrap page">
      <Eyebrow>World map</Eyebrow>
      <h1>One map, many <em>builders.</em></h1>
      <p className="lede">Every Minecraft build stands at its real coordinates. Search a place to see if it is built or still open.</p>
      <PlaceSearch />
      <LazyMap projects={projects} onOpen={(p) => go(`project/${encodeURIComponent(p.id)}`)} />
      <ul className="rows">{!loading && projects.map((p) => <li key={p.id}><a {...link(`project/${encodeURIComponent(p.id)}`)}>{p.title}</a><span>{p.place}, {p.country}</span></li>)}</ul>
    </section>
  );
}
