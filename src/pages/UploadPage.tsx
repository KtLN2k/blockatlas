import { useEffect, useRef, useState, type FormEvent } from 'react';
import { GAMES, TAGS, type Project } from '../data/projects';
import { PlaceList, usePlaceSearch } from '../components/PlaceSearch';
import { SignInButton } from '../components/SignIn';
import { Art, Eyebrow, Icon } from '../components/ui';
import { messageOf } from '../lib/api';
import { suggestPlaces, type PlaceResult } from '../lib/geo';
import { useMe } from '../lib/me';
import { publish } from '../lib/publish';
import { link } from '../lib/router';
import { shrinkImage, toDataUrl, type Profile } from '../lib/store';

const MAX_SHOTS = 6;
type Shot = { id: number; blob: Blob; url: string };

export default function UploadPage({ profile, claim, onLocal, onPublished }: { profile: Profile | null; claim: PlaceResult | null; onLocal: (p: Project) => string; onPublished: () => void }) {
  const { me, open, uploads, maxWorldMb } = useMe();
  const [place, setPlace] = useState<PlaceResult | null>(claim);
  const [placeText, setPlaceText] = useState(claim?.displayName ?? '');
  const [form, setForm] = useState({ title: claim?.name ?? '', tag: TAGS[0], game: GAMES[0], scale: '1:1', story: '', lat: '', lng: '', country: '' });
  const [manual, setManual] = useState(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const [world, setWorld] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState<{ done: number; of: number; what: string } | null>(null);
  const [result, setResult] = useState<{ id: string; status: string } | null>(null);
  const search = usePlaceSearch();
  const count = useRef(0);
  const live = useRef(shots);
  live.current = shots;
  useEffect(() => () => live.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const builder = open ? me?.name : profile?.name;
  const pick = (r: PlaceResult) => { setPlace(r); setPlaceText(r.displayName); search.reset(); setForm((f) => ({ ...f, title: f.title || r.name })); };
  const addShots = async (files: FileList | null) => {
    const read = await Promise.allSettled([...(files ?? [])].slice(0, MAX_SHOTS - shots.length).map((f) => shrinkImage(f)));
    setShots((old) => [...old, ...read.flatMap((r) => (r.status === 'fulfilled' ? [{ id: ++count.current, blob: r.value, url: URL.createObjectURL(r.value) }] : []))]);
    setError(read.some((r) => r.status === 'rejected') ? 'One of the files is not a picture this browser can read.' : '');
  };
  const addWorld = (f: File | undefined) => {
    if (!f) return;
    if (!/\.(zip|mcworld|schem|schematic|litematic)$/i.test(f.name)) return setError('World files can be .zip, .mcworld, .schem, .schematic or .litematic.');
    if (f.size > maxWorldMb * 1024 * 1024) return setError(`World files can be up to ${maxWorldMb} MB.`);
    setWorld(f);
    setError('');
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!builder || step) return;
    const [lat, lng] = place && !manual ? [place.lat, place.lng] : [form.lat, form.lng].map((s) => (s.trim() ? Number(s) : NaN));
    if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return setError(manual ? 'Check the coordinates. Latitude runs from -90 to 90, longitude from -180 to 180.' : 'Search for the real place and pick it from the list.');
    if (!placeText.trim()) return setError('Say which real place this is.');
    if (open && !shots.length) return setError('Add at least one screenshot of your build.');
    setError('');
    const draft = {
      title: form.title.trim(), place: (manual ? null : place?.name) ?? placeText.split(',')[0].trim(), country: (manual ? form.country.trim() : place?.country) || placeText.split(',').pop()!.trim(),
      lat, lng, osm: manual ? undefined : place?.osm, tag: form.tag, game: form.game, scale: form.scale.trim(), story: form.story.trim(),
    };
    if (open) {
      try {
        setResult(await publish(draft, shots.map((s) => s.blob), world, (done, of, what) => setStep({ done, of, what })));
        onPublished();
        window.scrollTo({ top: 0, behavior: 'instant' });
      } catch (err) { setError(messageOf(err)); }
      setStep(null);
      return;
    }
    const slug = draft.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'place';
    setError(onLocal({ ...draft, id: `${slug}-${Date.now().toString(36)}`, builder, images: await Promise.all(shots.map((s) => toDataUrl(s.blob))), mine: true, createdAt: new Date().toISOString() }));
  };

  if (result) return (
    <section className="wrap page">
      <div className="panel done-card">
        <Art name="island" small={720} large={1440} sizes="300px" alt="" className="done-art" />
        <h1 ref={(h) => h?.focus()} tabIndex={-1}>{result.status === 'published' ? <>It’s on the <em>map.</em></> : <>Your place is <em>in review.</em></>}</h1>
        <p>{result.status === 'published' ? 'Everyone can visit it now.' : 'We look at every upload before it appears. You can follow it under your places.'}</p>
        <div className="actions"><a className="btn dark" {...link(`project/${result.id}`)}>See your place <Icon name="arrow" /></a><a className="btn light" {...link('join')}>Your places</a></div>
      </div>
    </section>
  );

  const closed = open && !uploads;
  return (
    <section className="wrap page split">
      <div>
        <Eyebrow>Upload</Eyebrow>
        <h1>{claim ? <>Build <em>{claim.name}.</em></> : <>Share your <em>place.</em></>}</h1>
        <p className="lede">Your screenshots, its story, and where it stands in the real world.</p>
        {me !== undefined && !builder && <div className="notice"><p>{open && !me ? 'Sign in to upload. Your place carries your builder name.' : 'First, give yourself a builder name.'}</p>{open && !me ? <SignInButton back="/upload" /> : <a className="btn dark small" {...link('join')}>Create my profile <Icon name="arrow" size={16} /></a>}</div>}
        {closed && <div className="notice"><p>Uploads are paused for the moment. Please come back soon.</p></div>}
        <form className="panel" onSubmit={(e) => void submit(e)} aria-busy={!!step}>
          <div className="field">
            <label htmlFor="place-field">Which real place is it?</label>
            <div className="pick">
              <input id="place-field" value={placeText} placeholder="Central Park, my street, Eiffel Tower" enterKeyHint="search" autoComplete="off"
                onChange={(e) => { setPlaceText(e.target.value); setPlace(null); search.type(e.target.value); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void search.submit(); } }} />
              <button type="button" className="btn light small" disabled={search.busy} onClick={() => void search.submit()}>{search.busy ? 'Searching…' : 'Search'}</button>
            </div>
            {!place && !manual && (search.found ?? suggestPlaces(placeText)).length > 0 && <PlaceList inline results={search.found ?? suggestPlaces(placeText)} credit={!!search.found} onPick={pick} />}
            <p className="hint" role="status">{place && !manual ? `Pinned at ${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}` : search.error || (search.found?.length === 0 ? 'No place found. Try another name, or type the coordinates.' : '')}</p>
            <button type="button" className="text-link" onClick={() => setManual(!manual)}>{manual ? 'Use the search result instead' : 'Type the coordinates myself'}</button>
          </div>
          {manual && <div className="row three"><label>Latitude<input inputMode="decimal" value={form.lat} onChange={set('lat')} placeholder="40.7829" /></label><label>Longitude<input inputMode="decimal" value={form.lng} onChange={set('lng')} placeholder="-73.9654" /></label><label>Country<input value={form.country} onChange={set('country')} maxLength={60} /></label></div>}
          <label>Project title<input required value={form.title} onChange={set('title')} minLength={3} maxLength={80} placeholder="Central Park in autumn" /></label>
          <div className="field">
            <label className={`drop${shots.length >= MAX_SHOTS ? ' full' : ''}`}><Icon name="upload" size={26} /><strong>Add screenshots</strong><span>Up to {MAX_SHOTS} pictures of your own build</span><input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={shots.length >= MAX_SHOTS} onChange={(e) => { void addShots(e.target.files); e.target.value = ''; }} /></label>
            {shots.length > 0 && <ul className="thumbs">{shots.map((s, i) => <li key={s.id}><img src={s.url} alt={`Screenshot ${i + 1}`} /><button type="button" aria-label={`Remove screenshot ${i + 1}`} onClick={() => { URL.revokeObjectURL(s.url); setShots(shots.filter((x) => x.id !== s.id)); }}><Icon name="close" size={14} /></button></li>)}</ul>}
          </div>
          <div className="row three">
            <label>Kind<select value={form.tag} onChange={set('tag')}>{TAGS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Built in<select value={form.game} onChange={set('game')}>{GAMES.map((g) => <option key={g}>{g}</option>)}</select></label>
            <label>Scale<input value={form.scale} onChange={set('scale')} maxLength={12} /></label>
          </div>
          <label>Story<textarea rows={4} value={form.story} onChange={set('story')} maxLength={2000} placeholder="What did you build, and why this place?" /></label>
          {open && (
            <div className="field">
              <label className="drop"><Icon name="cube" size={26} /><strong>Add the world file</strong><span>Only if you want to share it. Zipped world, .mcworld or schematic, up to {maxWorldMb} MB</span><input type="file" accept=".zip,.mcworld,.schem,.schematic,.litematic" onChange={(e) => { addWorld(e.target.files?.[0]); e.target.value = ''; }} /></label>
              {world && <div className="file-row"><span>{world.name}</span><button type="button" className="text-link" onClick={() => setWorld(null)}>Remove</button></div>}
            </div>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          {step ? <div className="progress" role="status"><span>{step.what}…</span><div><i style={{ width: `${(100 * (step.done + 0.5)) / step.of}%` }} /></div></div>
            : <button className="btn dark" disabled={!builder || closed}>{open ? 'Send for review' : 'Save my place'} <Icon name="arrow" /></button>}
          <p className="hint">{open ? <>Upload only your own work. By sending it you accept the <a {...link('terms')}>terms</a>.</> : 'For now your place is saved in this browser only. Publishing for everyone opens with sign-in.'}</p>
        </form>
      </div>
      <Art name="plot" small={500} large={1000} sizes="(max-width: 900px) 80vw, 440px" className="side-art floaty" alt="" />
    </section>
  );
}
