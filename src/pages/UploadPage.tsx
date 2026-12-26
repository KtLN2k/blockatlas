import { useState, type FormEvent } from 'react';
import { TAGS, type Project } from '../data/projects';
import { PlaceList, usePlaceSearch } from '../components/PlaceSearch';
import { Art, Eyebrow, Icon } from '../components/ui';
import { suggestPlaces, type PlaceResult } from '../lib/geo';
import { link } from '../lib/router';
import { shrinkImage, toDataUrl, type Profile } from '../lib/store';

const MAX_SHOTS = 6;

export default function UploadPage({ profile, claim, onDone }: { profile: Profile | null; claim: PlaceResult | null; onDone: (p: Project) => string }) {
  const [place, setPlace] = useState<PlaceResult | null>(claim);
  const [placeText, setPlaceText] = useState(claim?.displayName ?? '');
  const [form, setForm] = useState({ title: claim?.name ?? '', tag: TAGS[0], game: 'Minecraft Java', scale: '1:1', story: '', download: '', lat: '', lng: '', country: '' });
  const [manual, setManual] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const search = usePlaceSearch();
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const pick = (r: PlaceResult) => { setPlace(r); setPlaceText(r.displayName); search.reset(); setForm((f) => ({ ...f, title: f.title || r.name })); };
  const addImages = async (files: FileList | null) => {
    const picked = [...(files ?? [])].slice(0, MAX_SHOTS - images.length);
    const read = await Promise.allSettled(picked.map(async (f) => toDataUrl(await shrinkImage(f))));
    setImages((old) => [...old, ...read.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))]);
    setError(read.some((r) => r.status === 'rejected') ? 'One of the files is not a picture this browser can read.' : '');
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const [lat, lng] = place && !manual ? [place.lat, place.lng] : [form.lat, form.lng].map((s) => (s.trim() ? Number(s) : NaN));
    if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return setError(manual ? 'Check the coordinates. Latitude runs from -90 to 90, longitude from -180 to 180.' : 'Search for the real place and pick it from the list.');
    if (!placeText.trim()) return setError('Say which real place this is.');
    if (form.download && !/^https:\/\/[^\s]+\.[^\s]+/.test(form.download)) return setError('The download link must start with https://');
    const id = `${form.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'place'}-${Date.now().toString(36)}`;
    setError(onDone({
      id, title: form.title.trim(), place: (manual ? null : place?.name) ?? placeText.split(',')[0].trim(), country: (manual ? form.country : place?.country) || placeText.split(',').pop()!.trim(),
      builder: profile.name, lat, lng, osm: manual ? undefined : place?.osm, tag: form.tag, story: form.story.trim(), images, game: form.game, scale: form.scale.trim() || undefined,
      downloadUrl: form.download || undefined, mine: true, createdAt: new Date().toISOString(),
    }));
  };

  return (
    <section className="wrap page split">
      <div>
        <Eyebrow>Upload</Eyebrow>
        <h1>{claim ? <>Build <em>{claim.name}.</em></> : <>Share your <em>place.</em></>}</h1>
        <p className="lede">Your screenshots, its story, and where it stands in the real world.</p>
        {!profile && <div className="notice"><p>First, give yourself a builder name.</p><a className="btn dark small" {...link('join')}>Create my profile <Icon name="arrow" size={16} /></a></div>}
        <form className="panel" onSubmit={submit}>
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
          {manual && <div className="row three"><label>Latitude<input inputMode="decimal" value={form.lat} onChange={set('lat')} placeholder="40.7829" /></label><label>Longitude<input inputMode="decimal" value={form.lng} onChange={set('lng')} placeholder="-73.9654" /></label><label>Country<input value={form.country} onChange={set('country')} /></label></div>}
          <label>Project title<input required value={form.title} onChange={set('title')} maxLength={80} placeholder="Central Park in autumn" /></label>
          <div className="field">
            <label className={`drop${images.length >= MAX_SHOTS ? ' full' : ''}`}><Icon name="upload" size={26} /><strong>Add screenshots</strong><span>Up to {MAX_SHOTS} pictures of your own build</span><input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={images.length >= MAX_SHOTS} onChange={(e) => { void addImages(e.target.files); e.target.value = ''; }} /></label>
            {images.length > 0 && <ul className="thumbs">{images.map((src, i) => <li key={src.slice(-32) + i}><img src={src} alt={`Screenshot ${i + 1}`} /><button type="button" aria-label={`Remove screenshot ${i + 1}`} onClick={() => setImages(images.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button></li>)}</ul>}
          </div>
          <div className="row three">
            <label>Kind<select value={form.tag} onChange={set('tag')}>{TAGS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Built in<select value={form.game} onChange={set('game')}>{['Minecraft Java', 'Minecraft Bedrock', 'Luanti', 'Other voxel game'].map((g) => <option key={g}>{g}</option>)}</select></label>
            <label>Scale<input value={form.scale} onChange={set('scale')} maxLength={12} /></label>
          </div>
          <label>Story<textarea rows={4} value={form.story} onChange={set('story')} maxLength={2000} placeholder="What did you build, and why this place?" /></label>
          <label>World download link, if you share one<input value={form.download} onChange={set('download')} inputMode="url" placeholder="https://" /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn dark" disabled={!profile}>Save my place <Icon name="arrow" /></button>
          <p className="hint">For now your place is saved in this browser only. Publishing for everyone opens with sign-in.</p>
        </form>
      </div>
      <Art name="plot" small={500} large={1000} sizes="(max-width: 900px) 80vw, 440px" className="side-art floaty" alt="" />
    </section>
  );
}
