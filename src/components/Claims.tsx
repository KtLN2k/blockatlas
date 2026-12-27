import { useEffect, useState } from 'react';
import { api, messageOf } from '../lib/api';
import { isSamePlace, placePath, type PlaceResult } from '../lib/geo';
import { useMe } from '../lib/me';
import { link } from '../lib/router';
import { SignInButton } from './SignIn';
import { Icon } from './ui';

export type Claim = { id: string; place: string; country: string; lat: number; lng: number; osm: string | null; expires_at: string; builder: string; builderColor: string; mine: boolean };
const until = (c: Claim) => new Date(`${c.expires_at.replace(' ', 'T')}Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/** Everybody building this place right now, and the button to join them. */
export function PlaceClaims({ place, built, onUpload }: { place: PlaceResult; built: boolean; onUpload: () => void }) {
  const { me, open } = useMe();
  const [list, setList] = useState<Claim[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = () => api<{ claims: Claim[] }>(`claims?near=${place.lat},${place.lng}`).then((r) => setList(r.claims.filter((c) => isSamePlace(place, { ...c, osm: c.osm ?? undefined, title: c.place }))), () => {});
  useEffect(() => { if (open) void load(); }, [open, place.lat, place.lng, me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const claim = async () => {
    setBusy(true); setError('');
    try { await api('claims', { method: 'POST', json: { place: place.name, country: place.country, lat: place.lat, lng: place.lng, osm: place.osm } }); await load(); } catch (e) { setError(messageOf(e)); }
    setBusy(false);
  };
  const mine = list.find((c) => c.mine);
  const others = list.filter((c) => !c.mine);
  const drop = async () => { try { await api(`claims/${mine!.id}`, { method: 'DELETE' }); await load(); } catch (e) { setError(messageOf(e)); } };
  const upload = <button type="button" className={`btn ${open && !mine ? 'light' : 'dark'}`} onClick={onUpload}>{built ? 'Upload another build' : 'Upload your build'} <Icon name="arrow" /></button>;
  return (
    <div className="claims">
      {others.length > 0 && <p><b>Being built</b> by {others.map((c, i) => <span key={c.id}>{i > 0 && ', '}<a {...link(`builder/${encodeURIComponent(c.builder)}`)}>{c.builder}</a> (until {until(c)})</span>)}. You can build it too.</p>}
      {mine && <p role="status"><b>You are building this.</b> Your claim is shown here until {until(mine)}. <button type="button" className="text-link" onClick={() => void drop()}>Let it go</button></p>}
      <div className="actions">
        {!open ? <button type="button" className="btn dark" onClick={onUpload}>Claim this place <Icon name="arrow" /></button>
          : me === null ? <SignInButton label="Sign in to claim it" back={`/${placePath({ ...place, displayName: place.displayName.slice(0, 80), bbox: undefined })}`} />
          : <>{!mine && <button type="button" className="btn dark" disabled={busy || !me} onClick={() => void claim()}>{busy ? 'Claiming…' : 'Claim this place'} <Icon name="pin" /></button>}{upload}</>}
        <a className="btn light" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=16/${place.lat}/${place.lng}`}>Study the real place <Icon name="out" size={16} /></a>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="hint">{open ? 'A claim shows others that you are at work, for 60 days. It does not lock the place, and a place can have more than one build.' : 'Claiming starts your upload with this place filled in. It does not reserve the spot, and a place can have more than one build.'}</p>
    </div>
  );
}

/** The signed-in builder's claims, on their own page. */
export function MyClaims() {
  const [list, setList] = useState<Claim[]>([]);
  useEffect(() => { api<{ claims: Claim[] }>('claims?mine=1').then((r) => setList(r.claims), () => {}); }, []);
  if (!list.length) return null;
  return (
    <div className="panel"><h2>Places you claimed</h2>
      <ul className="rows">{list.map((c) => <li key={c.id}><a {...link(placePath({ name: c.place, displayName: `${c.place}, ${c.country}`, lat: c.lat, lng: c.lng, country: c.country, osm: c.osm ?? undefined }))}>{c.place}</a><span>until {until(c)}</span></li>)}</ul>
    </div>
  );
}
