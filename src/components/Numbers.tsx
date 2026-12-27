import { useEffect, useState } from 'react';
import { api, messageOf } from '../lib/api';

type Numbers = {
  days: { day: string; views: number }[]; pages: { page: string; views: number }[];
  errors: { page: string; message: string; count: number; last: string }[];
  log: { at: string; action: string; who: string; what: string }[];
  totals: { builders: number; published: number; downloads: number; stored: number }; storage: string; backup: { last: string; note: string } | null;
};

/** The owner's overview, shown under the review queue. */
export default function Numbers() {
  const [n, setN] = useState<Numbers | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<Numbers>('admin/health').then(setN, (e) => setError(messageOf(e))); }, []);
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!n) return null;
  const views = n.days.reduce((s, d) => s + d.views, 0);
  const facts = [['Page views, 14 days', views.toLocaleString('en')], ['Builders', n.totals.builders], ['Published places', n.totals.published], ['World downloads', n.totals.downloads], [`Files stored (${n.storage})`, `${(n.totals.stored / 1024 / 1024).toFixed(1)} MB of ${n.storage === 'KV' ? '1 GB' : '10 GB'} free`], ['Last backup (UTC)', n.backup ? `${n.backup.last}: ${n.backup.note}` : 'Not yet']];
  return (
    <div className="panel">
      <h2>Numbers</h2>
      <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {n.pages.length > 0 && <table><caption>Views by page</caption><tbody>{n.pages.map((p) => <tr key={p.page}><th scope="row">{p.page}</th><td>{p.views.toLocaleString('en')}</td></tr>)}</tbody></table>}
      {n.errors.length > 0 ? <table><caption>Errors, on pages and on the server</caption><tbody>{n.errors.map((e) => <tr key={e.page + e.message}><th scope="row">{e.page}: {e.message}</th><td>{e.count}</td></tr>)}</tbody></table> : <p className="hint">No errors in the last 14 days.</p>}
      {n.log.length > 0 && <table><caption>Last decisions</caption><tbody>{n.log.map((l, i) => <tr key={i}><th scope="row">{l.who}: {l.action}, {l.what}</th><td>{l.at.slice(0, 16)}</td></tr>)}</tbody></table>}
    </div>
  );
}
