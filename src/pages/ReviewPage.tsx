import { useCallback, useEffect, useState } from 'react';
import type { Project } from '../data/projects';
import Numbers from '../components/Numbers';
import { Eyebrow, Icon } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { useMe } from '../lib/me';
import { link } from '../lib/router';

type Report = { id: string; reason: string; note: string; contact: string; created_at: string; project_id: string; title: string; status: string };
const size = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

function Pending({ p, act }: { p: Project; act: (body: object) => Promise<void> }) {
  const [note, setNote] = useState('');
  return (
    <article className="panel">
      <div><h2>{p.title}</h2><p className="hint">{p.place}, {p.country} · by {p.builder} · {p.game} · <a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=16/${p.lat}/${p.lng}`}>see the spot</a></p></div>
      <div className="shots">{p.images?.map((src, i) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Screenshot ${i + 1} of ${p.title}`} /></a>)}</div>
      {p.story && <p>{p.story}</p>}
      <p className="hint">Publish only if the pictures were taken inside Minecraft, show this build, and the file opens in the game. No renders, drawings or edited pictures.</p>
      {p.world && <div className="file-row"><span>{p.world.name} ({size(p.world.bytes)})</span><a className="btn light small" href={p.world.url!}><Icon name="download" size={16} /> Download</a></div>}
      <label>Message to the builder, if it needs changes<textarea value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></label>
      <div className="actions"><button type="button" className="btn dark small" onClick={() => void act({ action: 'publish', id: p.id })}>Publish</button><button type="button" className="btn light small" disabled={!note.trim()} onClick={() => void act({ action: 'reject', id: p.id, note })}>Ask for changes</button></div>
    </article>
  );
}

export default function ReviewPage() {
  const { me } = useMe();
  const [data, setData] = useState<{ pending: Project[]; reports: Report[] } | null>(null);
  const [error, setError] = useState('');
  const allowed = !!me && me.role !== 'builder';
  const load = useCallback(() => api<{ pending: Project[]; reports: Report[] }>('admin/queue').then(setData, (e) => setError(messageOf(e))), []);
  useEffect(() => { if (allowed) void load(); }, [allowed, load]);
  const act = async (body: object) => { setError(''); try { await api('admin/review', { method: 'POST', json: body }); } catch (e) { setError(messageOf(e)); } await load(); };
  if (me === undefined) return <section className="wrap page"><p className="hint">One moment…</p></section>;
  if (!allowed) return <section className="wrap page empty-page"><h1>This page is still an empty plot.</h1><p className="lede">The link may be old or mistyped.</p><a className="btn dark" {...link('')}>Back to the home page</a></section>;
  return (
    <section className="wrap page">
      <Eyebrow>Review</Eyebrow>
      <h1>Waiting for <em>you.</em></h1>
      {error && <p className="error" role="alert">{error}</p>}
      {data && <p className="lede">{data.pending.length} {data.pending.length === 1 ? 'place' : 'places'} and {data.reports.length} {data.reports.length === 1 ? 'report' : 'reports'}.</p>}
      <div className="review">
        {data?.reports.map((r) => (
          <article key={r.id} className="panel">
            <div><h2>Report: {r.reason}</h2><p className="hint">About <a {...link(`project/${r.project_id}`)}>{r.title}</a></p></div>
            {r.note && <p>{r.note}</p>}{r.contact && <p className="hint">Contact: {r.contact}</p>}
            <div className="actions"><button type="button" className="btn small red" onClick={() => void act({ action: 'remove', id: r.project_id, note: `Removed after a report: ${r.reason}.` })}>Remove the project</button><button type="button" className="btn light small" onClick={() => void act({ action: 'dismiss', id: r.id })}>Keep it</button></div>
          </article>
        ))}
        {data?.pending.map((p) => <Pending key={p.id} p={p} act={act} />)}
        {me.role === 'owner' && <Numbers />}
      </div>
    </section>
  );
}
