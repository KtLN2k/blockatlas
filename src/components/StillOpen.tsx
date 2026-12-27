import type { Project } from '../data/projects';
import { knownPlaces, lookAround, placePath } from '../lib/geo';
import { link } from '../lib/router';
import { Icon } from './ui';

export const openPlaces = (projects: Project[]) => knownPlaces.filter((p) => !lookAround(p, projects).exact.length);
/** Famous places that nobody has built here yet. */
export default function StillOpen({ projects }: { projects: Project[] }) {
  const open = openPlaces(projects);
  if (!open.length) return null;
  return (
    <section className="still-open">
      <h2 className="mid">Still open</h2>
      <p className="hint">Some famous places that nobody has uploaded here yet. Search above for any other.</p>
      <ul className="chips">{open.map((p) => <li key={p.name}><a className="chip" {...link(placePath(p))}><Icon name="pin" size={15} />{p.name}</a></li>)}</ul>
    </section>
  );
}
