import { useEffect, useState } from 'react';
import { Eyebrow } from './ui';

/** The first words of each page that loads its code when it is opened. */
const PAGES: Record<string, [string, string, string]> = {
  upload: ['Upload', 'Share your place.', 'Getting the upload form ready.'],
  join: ['Join', 'Put your name on a place.', 'Getting the page ready.'],
  review: ['Review', 'Waiting for you.', 'Getting the review desk ready.'],
  builder: ['Builder', 'A builder’s places', 'Getting the profile ready.'],
  guide: ['Guide', 'How it works.', 'Getting the guide ready.'],
  contact: ['Contact', 'Write to us.', 'Getting the page ready.'],
};

/** Stands in while a page loads: says which page it is, and offers another try when it takes long. */
export default function PageLoading({ page }: { page: string }) {
  const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), 10_000); return () => clearTimeout(t); }, []);
  const [eyebrow, title, text] = PAGES[page] ?? ['', 'One moment', 'Getting the page ready.'];
  return (
    <section className="wrap page" aria-busy="true">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1>{title}</h1>
      <p className="lede" role="status">{late ? 'This takes longer than usual. Your connection may be slow.' : text}</p>
      {late ? <div className="actions"><button type="button" className="btn dark" onClick={() => window.location.reload()}>Try again</button></div> : <Ghost />}
    </section>
  );
}
export const Ghost = () => <div className="panel ghost-panel" aria-hidden="true"><i /><i /><i /><i /></div>;
/** Our own server did not answer. */
export const NoAnswer = ({ what, retry }: { what: string; retry: () => void }) => (
  <div className="notice" role="alert"><p><b>We could not reach our server.</b> {what}</p><button type="button" className="btn light small" onClick={retry}>Try again</button></div>
);
