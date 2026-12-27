import { useEffect, useMemo, useState } from 'react';
import type { Project } from '../data/projects';
import LazyMap from '../components/LazyMap';
import { ProjectCard } from '../components/ProjectCard';
import { Eyebrow, Icon } from '../components/ui';
import { api } from '../lib/api';
import { lookAround, type PlaceResult } from '../lib/geo';
import { go, link } from '../lib/router';

const distance = (km: number) => `${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en')} km away`;

export default function PlacePage({ place, projects, loading, offline, onClaim }: { place: PlaceResult; projects: Project[]; loading: boolean; offline: boolean; onClaim: (p: PlaceResult) => void }) {
  const [close, setClose] = useState<Project[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [again, setAgain] = useState(0);
  // Ask for this exact area, so the answer is right however many projects there are.
  useEffect(() => { setClose(null); setFailed(false); api<{ projects: Project[] }>(`projects?near=${place.lat},${place.lng}`).then((r) => setClose(r.projects), () => { setFailed(true); setClose([]); }); }, [place.lat, place.lng, again]);
  const { exact, inside, nearby } = useMemo(() => lookAround(place, [...new Map([...projects, ...(close ?? [])].map((p) => [p.id, p])).values()]), [place, projects, close]);
  const busy = loading || !close;
  // "Nobody has built this" is only said when we really looked.
  const unsure = failed || (offline && !close);
  return (
    <section className="wrap page">
      <a className="back" {...link('map')}><Icon name="back" size={16} /> World map</a>
      <Eyebrow>{exact.length ? 'Built' : busy || unsure ? 'Real place' : 'Open place'}</Eyebrow>
      <h1>{place.name}</h1>
      <p className="lede">{place.displayName}</p>
      {busy && !exact.length ? <p className="hint" role="status">Looking for builds here…</p> : exact.length ? (
        <><h2 className="mid">Built here</h2><div className="cards">{exact.map((p) => <ProjectCard key={p.id} p={p} />)}</div></>
      ) : unsure ? (
        <div className="notice" role="alert"><p>We could not check whether {place.name} is built. Please try again in a moment.</p><button type="button" className="btn light small" onClick={() => setAgain(again + 1)}>Try again</button></div>
      ) : (
        <div className="open-plot">
          <div className="plot" aria-hidden="true"><Icon name="pin" size={54} /></div>
          <div>
            <h2>Nobody has built {place.name} yet.</h2>
            <p>This spot is open to anyone. Claim it, build it in your own Minecraft at any scale, and upload your screenshots with the world. The build carries your name.</p>
            <div className="actions">
              <button type="button" className="btn dark" onClick={() => onClaim(place)}>Claim this place <Icon name="arrow" /></button>
              <a className="btn light" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=16/${place.lat}/${place.lng}`}>Study the real place <Icon name="out" size={16} /></a>
            </div>
            <p className="hint">Claiming starts your upload with this place filled in. It does not reserve the spot, and a place can have more than one build.</p>
          </div>
        </div>
      )}
      <LazyMap projects={[...exact, ...inside.map(({ p }) => p), ...nearby.map(({ p }) => p)]} onOpen={(p) => go(`project/${encodeURIComponent(p.id)}`)} focus={{ lat: place.lat, lng: place.lng, zoom: 13 }} openPlace={exact.length || unsure ? undefined : place} height={400} />
      {([[`Built in ${place.name}`, inside], ['Closest other builds', nearby]] as const).map(([heading, list]) => list.length > 0 && (
        <div key={heading}><h2 className="mid">{heading}</h2><ul className="rows">{list.map(({ p, km }) => <li key={p.id}><a {...link(`project/${encodeURIComponent(p.id)}`)}>{p.title}</a><span>{p.place}, {p.country} · {distance(km)}</span></li>)}</ul></div>
      ))}
    </section>
  );
}
