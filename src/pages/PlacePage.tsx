import type { Project } from '../data/projects';
import LazyMap from '../components/LazyMap';
import { ProjectCard, type LikeProps } from '../components/ProjectCard';
import { Art, Eyebrow, Icon } from '../components/ui';
import { lookAround, type PlaceResult } from '../lib/geo';
import { go, link } from '../lib/router';

const distance = (km: number) => `${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en')} km away`;

export default function PlacePage({ place, projects, onClaim, ...like }: { place: PlaceResult; projects: Project[]; onClaim: (p: PlaceResult) => void } & LikeProps) {
  const { exact, inside, nearby } = lookAround(place, projects);
  return (
    <section className="wrap page">
      <a className="back" {...link('map')}><Icon name="back" size={16} /> World map</a>
      <Eyebrow>{exact.length ? 'Built' : 'Open place'}</Eyebrow>
      <h1>{place.name}</h1>
      <p className="lede">{place.displayName}</p>
      {exact.length ? (
        <><h2 className="mid">Built here</h2><div className="cards">{exact.map((p) => <ProjectCard key={p.id} p={p} {...like} />)}</div></>
      ) : (
        <div className="open-plot">
          <Art name="plot" small={500} large={1000} sizes="(max-width: 700px) 80vw, 420px" alt="An empty voxel plot marked with a flag" />
          <div>
            <h2>Nobody has built {place.name} yet.</h2>
            <p>This plot is empty. Build it in your voxel game, upload your screenshots, and it carries your name.</p>
            <div className="actions">
              <button type="button" className="btn dark" onClick={() => onClaim(place)}>Build this place <Icon name="arrow" /></button>
              <a className="btn light" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=16/${place.lat}/${place.lng}`}>Study the real place <Icon name="out" size={16} /></a>
            </div>
          </div>
        </div>
      )}
      <LazyMap projects={[...exact, ...inside.map(({ p }) => p), ...nearby.map(({ p }) => p)]} onOpen={(p) => go(`project/${encodeURIComponent(p.id)}`)} focus={{ lat: place.lat, lng: place.lng, zoom: 13 }} openPlace={exact.length ? undefined : place} height={400} />
      {([[`Built in ${place.name}`, inside], ['Closest other builds', nearby]] as const).map(([heading, list]) => list.length > 0 && (
        <div key={heading}><h2 className="mid">{heading}</h2><ul className="rows">{list.map(({ p, km }) => <li key={p.id}><a {...link(`project/${encodeURIComponent(p.id)}`)}>{p.title}</a><span>{p.place}, {p.country} · {distance(km)}</span></li>)}</ul></div>
      ))}
    </section>
  );
}
