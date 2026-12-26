import { useState } from 'react';
import type { Project } from '../data/projects';
import LazyMap from '../components/LazyMap';
import { LikeButton, ProjectCard, type LikeProps } from '../components/ProjectCard';
import { Avatar, Eyebrow, Icon, ProjectImage } from '../components/ui';
import { link } from '../lib/router';

export default function ProjectPage({ id, projects, ...like }: { id: string; projects: Project[] } & LikeProps) {
  const [shot, setShot] = useState(0);
  const p = projects.find((x) => x.id === id);
  if (!p) return <section className="wrap page empty-page"><h1>We can’t find that project.</h1><p className="lede">It may have been removed, or it was saved in another browser.</p><a className="btn dark" {...link('projects')}>Browse projects</a></section>;
  const more = projects.filter((x) => x.builder === p.builder && x.id !== p.id).slice(0, 3);
  const facts = [['Real place', `${p.place}, ${p.country}`], ['Coordinates', `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`], ['Built in', p.game], ['Scale', p.scale]].filter((f): f is [string, string] => !!f[1]);
  return (
    <section className="wrap page">
      <a className="back" {...link('projects')}><Icon name="back" size={16} /> All projects</a>
      <div className="project">
        <div className="gallery">
          <div className="main-shot"><ProjectImage key={shot} p={p} index={shot} sizes="(max-width: 900px) 94vw, 620px" /></div>
          {(p.images?.length ?? 0) > 1 && <div className="shots">{p.images!.map((src, i) => <button key={src.slice(-40) + i} type="button" className={i === shot ? 'on' : ''} aria-label={`Show screenshot ${i + 1}`} onClick={() => setShot(i)}><img src={src} alt="" /></button>)}</div>}
          {p.art && <small className="hint">Voxely’s own artwork, made as an example.</small>}
        </div>
        <div>
          <Eyebrow>{p.tag}{p.demo ? ' · Example' : ''}</Eyebrow>
          <h1>{p.title}</h1>
          <p className="lede">{p.story}</p>
          <div className="by"><Avatar name={p.builder} /><span>Built by <a {...link(`builder/${encodeURIComponent(p.builder)}`)}>{p.builder}</a></span><LikeButton p={p} {...like} /></div>
          <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="actions">
            {p.downloadUrl && <a className="btn dark" href={p.downloadUrl} target="_blank" rel="noreferrer nofollow"><Icon name="download" /> Download the world</a>}
            <a className="btn light" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=15/${p.lat}/${p.lng}`}>See the real place <Icon name="out" size={16} /></a>
          </div>
          {!p.downloadUrl && <p className="hint">{p.demo ? 'Examples have no world file to download.' : 'The builder has not shared a world file.'}</p>}
        </div>
      </div>
      <h2 className="mid">On the real map</h2>
      <LazyMap projects={[p]} focus={{ lat: p.lat, lng: p.lng, zoom: 12 }} height={360} />
      {more.length > 0 && <><h2 className="mid">More by {p.builder}</h2><div className="cards">{more.map((x) => <ProjectCard key={x.id} p={x} {...like} />)}</div></>}
    </section>
  );
}
