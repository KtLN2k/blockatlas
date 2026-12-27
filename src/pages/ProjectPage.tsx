import { useEffect, useState } from 'react';
import type { Project } from '../data/projects';
import Comments from '../components/Comments';
import LazyMap from '../components/LazyMap';
import { STATE } from '../components/MyPlaces';
import { LikeButton, ProjectCard } from '../components/ProjectCard';
import TakeDown from '../components/TakeDown';
import Report from '../components/Report';
import { Avatar, Eyebrow, Icon, ProjectImage, Shot } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { BRAND } from '../lib/brand';
import { isShared, useProjects } from '../lib/projects';
import { go, link } from '../lib/router';

const megabytes = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const HOW: [RegExp, string][] = [
  [/\.mcworld$/i, 'Open the file on a device with Minecraft Bedrock. It is added to your worlds.'],
  [/\.zip$/i, 'Unzip it into the saves folder of Minecraft Java, then open it under Singleplayer.'],
  [/\.(schem|schematic|litematic)$/i, 'Paste it into one of your own worlds with a tool such as WorldEdit or Litematica.'],
];

export default function ProjectPage({ id }: { id: string }) {
  const { projects, loading, removeLocal } = useProjects();
  const listed = projects.find((x) => x.id === id);
  const [single, setSingle] = useState<Project | null>(null);
  const [state, setState] = useState<'loading' | 'missing' | 'offline'>('loading');
  const [shot, setShot] = useState(0);
  const fixed = !!listed && !isShared(listed);
  // The list holds short stories and only published places, so ask for this one.
  useEffect(() => {
    if (fixed || loading) return;
    api<{ project: Project }>(`projects/${encodeURIComponent(id)}`).then((r) => setSingle(r.project), (e) => setState(e instanceof ApiError && e.status === 404 ? 'missing' : 'offline'));
  }, [id, fixed, loading]);

  const p = single && listed ? { ...single, liked: listed.liked, likes: listed.likes } : single ?? listed;
  useEffect(() => { if (p) document.title = `${p.title} · ${BRAND.name}`; }, [p?.title]);
  if (!p) return state === 'loading'
    ? <section className="wrap page"><p className="hint" role="status">Opening the project…</p></section>
    : <section className="wrap page empty-page"><h1>{state === 'missing' ? 'We can’t find that project.' : 'We can’t load this right now.'}</h1><p className="lede">{state === 'missing' ? 'It may have been removed, or it was saved in another browser.' : 'Check your connection and try again.'}</p><div className="actions center">{state === 'offline' && <button type="button" className="btn dark" onClick={() => window.location.reload()}>Try again</button>}<a className={`btn ${state === 'offline' ? 'light' : 'dark'}`} {...link('projects')}>Browse projects</a></div></section>;

  const more = projects.filter((x) => x.builder === p.builder && x.id !== p.id).slice(0, 3);
  const facts = [['Real place', `${p.place}, ${p.country}`], ['Coordinates', `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`], ['Built in', p.game], ['Saved in version', p.version], ['Scale', p.scale]].filter((f): f is [string, string] => !!f[1]);
  const onlyHere = !p.credit && !isShared(p);
  const file = p.world && (/\.(zip|mcworld)$/i.test(p.world.name) ? 'world' : 'schematic');
  const how = p.world && HOW.find(([type]) => type.test(p.world!.name))?.[1];
  return (
    <section className="wrap page">
      <a className="back" {...link('projects')}><Icon name="back" size={16} /> All projects</a>
      {p.status && p.status !== 'published' && <div className="notice"><p><b>{STATE[p.status]}.</b> {p.note || 'Only you and our reviewers can see this page.'}</p>{p.mine && (p.status === 'rejected' || p.status === 'draft') && <a className="btn dark small" {...link(`upload?edit=${encodeURIComponent(p.id)}`)}>Change it and send again</a>}</div>}
      {onlyHere && <div className="notice"><p>A draft, saved in this browser only. Nobody else can see it.</p><button type="button" className="btn light small" onClick={() => { removeLocal(p.id); go('projects'); }}>Delete</button></div>}
      <div className="project">
        <div className="gallery">
          <div className="main-shot"><ProjectImage key={shot} p={p} index={shot} eager sizes="(max-width: 900px) 94vw, 620px" /></div>
          {(p.images?.length ?? 0) > 1 && <div className="shots">{p.images!.map((src, i) => <button key={i} type="button" className={i === shot ? 'on' : ''} aria-label={`Show screenshot ${i + 1}`} aria-pressed={i === shot} onClick={() => setShot(i)}><Shot src={src} sizes="84px" alt="" /></button>)}</div>}
          {p.credit && <small className="hint">Pictures of the Minecraft build by its builders.</small>}
        </div>
        <div>
          <Eyebrow>{p.tag} · {p.game}</Eyebrow>
          <h1>{p.title}</h1>
          {p.story && <p className="lede story">{p.story}</p>}
          <div className="by"><Avatar name={p.builder} color={p.builderColor} /><span>Built by <a {...link(`builder/${encodeURIComponent(p.builder)}`)}>{p.builder}</a></span><LikeButton p={p} /></div>
          <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="actions">
            {p.world?.url && <a className="btn dark" href={p.world.url} download><Icon name="download" /> Download the {file} ({megabytes(p.world.bytes)})</a>}
            <a className="btn light" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=15/${p.lat}/${p.lng}`}>See the real place <Icon name="out" size={16} /></a>
          </div>
          {p.world?.url ? <p className="hint">{how} The file comes from other people, so keep a copy of your own worlds first.</p>
            : p.world && <p className="hint">Checked and ready: {p.world.name} ({megabytes(p.world.bytes)}). The file stays on your device, so keep it for when publishing opens.</p>}
          {p.credit && <div className="credit"><p><b>Shared openly by its builders.</b> {p.credit.people} published this build under the <a href={p.credit.licenceFile}>{p.credit.licence}</a>, and we added it here. They did not upload it themselves. <a href={p.credit.source} target="_blank" rel="noreferrer">See the original</a>.</p><p>{p.credit.changes}</p></div>}
        </div>
      </div>
      <h2 className="mid">On the real map</h2>
      <LazyMap projects={[p]} focus={{ lat: p.lat, lng: p.lng, zoom: 12 }} height={360} />
      {(p.credit || p.status === undefined || p.status === 'published') && !onlyHere && <Comments id={p.id} />}
      {isShared(p) && !p.mine && <div className="report"><Report id={p.id} />{p.status === 'published' && <TakeDown id={p.id} />}</div>}
      {more.length > 0 && <><h2 className="mid">More by {p.builder}</h2><div className="cards">{more.map((x) => <ProjectCard key={x.id} p={x} />)}</div></>}
    </section>
  );
}
