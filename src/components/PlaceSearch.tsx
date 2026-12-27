import { useRef, useState } from 'react';
import { placePath, searchPlaces, suggestPlaces, type PlaceResult } from '../lib/geo';
import { go } from '../lib/router';
import { Icon } from './ui';

/** Search box state shared by the big search and the upload form. Asks the server only on submit. */
export function usePlaceSearch() {
  const [q, setQ] = useState('');
  const [found, setFound] = useState<PlaceResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef<AbortController | null>(null);
  const reset = () => { running.current?.abort(); setFound(null); setError(''); setBusy(false); };
  const type = (value: string) => { setQ(value); reset(); };
  const submit = async () => {
    if (q.trim().length < 2) return;
    reset();
    const mine = (running.current = new AbortController());
    setBusy(true);
    try {
      const out = await searchPlaces(q, mine.signal);
      if ('error' in out) setError(out.error); else setFound(out.places);
      setBusy(false);
    } catch { /* replaced by a newer search */ }
  };
  return { q, type, reset, submit, busy, error, found, results: found ?? suggestPlaces(q) };
}
export type Search = ReturnType<typeof usePlaceSearch>;

export function PlaceList({ results, onPick, credit, inline }: { results: PlaceResult[]; onPick: (p: PlaceResult) => void; credit: boolean; inline?: boolean }) {
  return (
    <ul className={`place-results${inline ? ' inline' : ''}`}>
      {results.map((r) => (
        <li key={`${r.osm ?? ''}${r.lat},${r.lng}`}>
          <button type="button" onClick={() => onPick(r)}>
            <Icon name="pin" />
            <span><strong>{r.name}</strong><small>{r.displayName}</small></span>
          </button>
        </li>
      ))}
      {credit && <li className="osm-credit">Results © OpenStreetMap contributors</li>}
    </ul>
  );
}

/** What the search is doing, in words: working, failed with another try, or nothing found. */
export function SearchStatus({ s }: { s: Search }) {
  if (s.busy) return <div className="search-wait" role="status"><p>Looking for “{s.q.trim()}” on the world map…</p><i aria-hidden="true" /><i aria-hidden="true" /></div>;
  if (s.error) return <div className="notice" role="alert"><p>{s.error}</p><button type="button" className="btn light small" onClick={() => void s.submit()}>Try again</button></div>;
  return <p className="search-status" role="status">{s.found?.length === 0 ? `No place on the map is called “${s.q.trim()}”. Try the town with it, such as “Central Park, New York”.` : ''}</p>;
}

/** Two places to try with one tap, and an invitation to look for one's own school. */
export const Examples = ({ onSchool }: { onSchool: () => void }) => (
  <div className="try"><span>Try</span>{['Central Park', 'Eiffel Tower'].map((name) => <button key={name} type="button" className="chip" onClick={() => go(placePath(suggestPlaces(name)[0]))}>{name}</button>)}<button type="button" className="chip" onClick={onSchool}>Your school</button></div>
);
export const SCHOOL = 'Name of your school and town';

/** Finds any real place in the world, built or not. */
export function PlaceSearch({ placeholder = 'Search a real place, like Central Park' }: { placeholder?: string }) {
  const s = usePlaceSearch();
  const field = useRef<HTMLInputElement>(null);
  const [school, setSchool] = useState(false);
  return (
    <div className="place-search">
      <form className="search-box" role="search" onSubmit={(e) => { e.preventDefault(); void s.submit(); }}>
        <Icon name="search" size={20} />
        <input ref={field} value={s.q} onChange={(e) => s.type(e.target.value)} placeholder={school ? SCHOOL : placeholder} aria-label="Search a real place" enterKeyHint="search" autoComplete="off" />
        <button className="btn dark" disabled={s.busy}>{s.busy ? 'Searching…' : 'Search'}</button>
      </form>
      {!s.busy && s.results.length > 0 && <PlaceList results={s.results} credit={!!s.found} onPick={(r) => { s.reset(); go(placePath(r)); }} />}
      <Examples onSchool={() => { setSchool(true); s.type(''); field.current?.focus(); }} />
      <SearchStatus s={s} />
    </div>
  );
}
