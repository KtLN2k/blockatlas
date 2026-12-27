import { useEffect, useRef, useState } from 'react';
import type { Project } from '../data/projects';
import { AREA_ONLY, isArea } from '../lib/file';
import { lookAround, placeAt, suggestPlaces, type PlaceResult } from '../lib/geo';
import LazyMap from './LazyMap';
import { PlaceList, SearchStatus, usePlaceSearch } from './PlaceSearch';
import { Icon } from './ui';

const about = (p: PlaceResult) => ({ lat: Math.round(p.lat * 100) / 100, lng: Math.round(p.lng * 100) / 100 });

/** Finds the real place: by name, by a tap on the map, or by its coordinates. */
export default function PlacePicker({ place, area, projects, invalid, onPick, onArea }: { place: PlaceResult | null; area: boolean; projects: Project[]; invalid: boolean; onPick: (p: PlaceResult | null) => void; onArea: (on: boolean) => void }) {
  const s = usePlaceSearch();
  const [way, setWay] = useState<'name' | 'map' | 'type'>('name');
  const [pin, setPin] = useState<{ lat: number; lng: number; zoom: number } | null>(null);
  const [typed, setTyped] = useState({ lat: '', lng: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [self, setSelf] = useState<{ lat: number; lng: number; name: string; country: string } | null>(null);

  // The search box is gone once a place is chosen, so the focus moves to the result, and back again.
  const chosen = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const had = useRef(!!place);
  useEffect(() => {
    if (had.current === !!place) return;
    had.current = !!place;
    if (place) chosen.current?.focus({ preventScroll: true }); else box.current?.querySelector('input')?.focus();
  }, [place]);

  // The name at a pin is the map's guess, so the builder can put it right.
  const [guessed, setGuessed] = useState(false);
  const use = async (lat: number, lng: number) => {
    setBusy(true); setError('');
    const out = await placeAt(lat, lng);
    setBusy(false);
    // The name comes from the map, the spot stays where the pin is.
    if ('places' in out && out.places[0]) { setGuessed(true); return onPick({ ...out.places[0], lat, lng, bbox: undefined }); }
    setError('places' in out ? 'The map has no name for this spot.' : 'We could not ask the map for a name.');
    setSelf({ lat, lng, name: '', country: '' });
  };

  if (place) {
    const forced = AREA_ONLY.test(place.type ?? '');
    const at = area || forced ? about(place) : place;
    const built = lookAround(place, projects).exact.length;
    return (
      <>
        <div className="chosen" tabIndex={-1} ref={chosen} role="group" aria-label={`Chosen place: ${place.displayName}`}><Icon name="pin" size={22} /><div><strong>{place.name}</strong><span>{place.displayName}</span></div><button type="button" className="btn light small" onClick={() => { onPick(null); setGuessed(false); setWay('name'); setPin(null); setSelf(null); s.type(''); }}>Change</button></div>
        {guessed && <div className="ways"><button type="button" className="text-link" onClick={() => { setSelf({ lat: place.lat, lng: place.lng, name: '', country: place.country ?? '' }); setGuessed(false); setError(''); onPick(null); }}>Is it called something else?</button></div>}
        <LazyMap key={`${at.lat},${at.lng}`} projects={[]} focus={{ ...at, zoom: isArea(at.lat, at.lng) ? 13 : 15 }} open={[{ ...place, ...at }]} height={220} quiet />
        {built > 0 && <p className="soft">Somebody has built this place already. Yours is welcome too: a place can have more than one build.</p>}
        <label className="check"><input type="checkbox" checked={area || forced} disabled={forced} onChange={(e) => onArea(e.target.checked)} /><span><b>This is a private home or a school.</b> {forced ? 'The map says so, so we show only the area, about a kilometre wide.' : 'Then we show only the area, about a kilometre wide. Exact homes and schools are not allowed.'}</span></label>
      </>
    );
  }
  if (self) return (
    <>
      <p className="soft">{error} What is this place called?</p>
      <div className="row"><label>Name of the place<input value={self.name} maxLength={80} onChange={(e) => setSelf({ ...self, name: e.target.value })} autoFocus /></label><label>Country<input value={self.country} maxLength={60} onChange={(e) => setSelf({ ...self, country: e.target.value })} /></label></div>
      <div className="actions"><button type="button" className="btn dark small" disabled={!self.name.trim() || !self.country.trim()} onClick={() => onPick({ name: self.name.trim(), displayName: `${self.name.trim()}, ${self.country.trim()}`, lat: self.lat, lng: self.lng, country: self.country.trim() })}>Use this place</button><button type="button" className="btn light small" onClick={() => setSelf(null)}>Go back</button></div>
    </>
  );
  const [lat, lng] = [typed.lat, typed.lng].map((x) => (x.trim() ? Number(x.replace(',', '.')) : NaN));
  const good = Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  return (
    <>
      {way === 'name' && (
        <>
          <div ref={box} className={`search-box${invalid ? ' wrong' : ''}`}>
            <Icon name="search" size={20} />
            <input value={s.q} placeholder="Central Park, my street…" aria-label="Name of the real place" aria-invalid={invalid} aria-describedby="step-error" enterKeyHint="search" autoComplete="off" onChange={(e) => s.type(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void s.submit(); } }} />
            <button type="button" className="btn dark" disabled={s.busy} onClick={() => void s.submit()}>{s.busy ? 'Searching…' : 'Search'}</button>
          </div>
          {!s.busy && (s.found ?? suggestPlaces(s.q)).length > 0 && <PlaceList inline results={s.found ?? suggestPlaces(s.q)} credit={!!s.found} onPick={(p) => { s.reset(); onPick(p); }} />}
          {(s.busy || s.error || s.found?.length === 0) && <SearchStatus s={s} />}
        </>
      )}
      {way === 'map' && (
        <>
          <p className="soft" role="status">{pin ? 'Not quite? Tap again. Each tap comes a little closer.' : 'Tap the map where your build stands. Each tap comes a little closer.'}</p>
          <LazyMap projects={[]} focus={pin ? { lat: pin.lat, lng: pin.lng, zoom: pin.zoom } : undefined} open={pin ? [{ name: 'Your pin', displayName: '', ...pin }] : []} height={320} quiet onPick={(la, ln, zoom) => { setError(''); setPin({ lat: la, lng: ln, zoom: Math.min(17, Math.max(5, Math.round(zoom) + 3)) }); }} />
          <button type="button" className="btn dark small" disabled={!pin || busy} onClick={() => pin && void use(pin.lat, pin.lng)}>{busy ? 'Looking it up…' : 'Use this spot'}</button>
        </>
      )}
      {way === 'type' && (
        <>
          <div className="row"><label>Latitude<input inputMode="decimal" value={typed.lat} onChange={(e) => setTyped({ ...typed, lat: e.target.value })} placeholder="40.7829" /></label><label>Longitude<input inputMode="decimal" value={typed.lng} onChange={(e) => setTyped({ ...typed, lng: e.target.value })} placeholder="-73.9654" /></label></div>
          {(typed.lat || typed.lng) && !good && <p className="hint">Latitude runs from -90 to 90, longitude from -180 to 180.</p>}
          <button type="button" className="btn dark small" disabled={!good || busy} onClick={() => void use(lat, lng)}>{busy ? 'Looking it up…' : 'Use this spot'}</button>
        </>
      )}
      <div className="ways">{([['name', 'Search by name'], ['map', 'Put a pin on the map'], ['type', 'Type coordinates']] as const).filter(([w]) => w !== way).map(([w, words]) => <button key={w} type="button" className="text-link" onClick={() => { setWay(w); setError(''); }}>{words}</button>)}</div>
    </>
  );
}
