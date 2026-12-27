import { useEffect, useState } from 'react';
import type { Project, Status } from '../data/projects';
import { api, messageOf } from '../lib/api';
import { link } from '../lib/router';
import { Icon } from './ui';

export const STATE: Record<Status, string> = { draft: 'Draft', pending: 'In review', published: 'Published', rejected: 'Needs changes', removed: 'Removed' };

/** The signed-in builder's own places, with where each one stands. */
export default function MyPlaces() {
  const [list, setList] = useState<Project[] | null>(null);
  const [asking, setAsking] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api<{ projects: Project[] }>('me/projects').then((r) => setList(r.projects), (e) => setError(messageOf(e))); }, []);
  const remove = async (id: string) => {
    try { await api(`projects/${id}`, { method: 'DELETE' }); setList((l) => l!.filter((p) => p.id !== id)); setAsking(''); } catch (e) { setError(messageOf(e)); }
  };
  return (
    <div className="panel" id="places">
      <h2>Your places</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {!list && !error && <p className="hint">One moment…</p>}
      {list?.length === 0 && <><p>Nothing here yet. Upload a real place you built in Minecraft, or <a {...link('map')}>find one that is still open</a>.</p><a className="btn dark small" {...link('upload')}>Upload your first place <Icon name="arrow" size={16} /></a></>}
      {!!list?.length && (
        <ul className="places">
          {list.map((p) => (
            <li key={p.id}>
              {p.images?.[0] ? <img src={p.images[0]} alt="" loading="lazy" /> : <span className="no-image"><Icon name="cube" /></span>}
              <div><a {...link(`project/${p.id}`)}>{p.title}</a><small>{p.place}, {p.country}</small></div>
              <span className={`state ${p.status}`}>{STATE[p.status!]}</span>
              {p.note && <p className="why">{p.note}</p>}
              <div className="why">
                {(p.status === 'rejected' || p.status === 'draft') && asking !== p.id && <a className="text-link" {...link(`upload?edit=${encodeURIComponent(p.id)}`)} aria-label={`Change ${p.title} and send it again`}>Change and send again</a>}
                {asking === p.id
                  ? <span className="actions"><button type="button" className="btn small red" onClick={() => void remove(p.id)}>Delete for good</button><button type="button" className="btn light small" onClick={() => setAsking('')}>Keep it</button></span>
                  : <button type="button" className="text-link" onClick={() => setAsking(p.id)} aria-label={`Delete ${p.title}`}>Delete</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
