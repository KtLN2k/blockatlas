import { useEffect, useRef, useState, type FormEvent } from 'react';
import { GAMES, MAX_SHOTS, MIN_SHOT, seedProjects, TAGS, type Project } from '../data/projects';
import { PlaceList, usePlaceSearch } from '../components/PlaceSearch';
import { NoAnswer } from '../components/Loading';
import Trust from '../components/Trust';
import { SignInButton } from '../components/SignIn';
import { Eyebrow, Icon, INDEPENDENT, Shot as Picture } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { suggestPlaces, type PlaceResult } from '../lib/geo';
import { isArea } from '../lib/file';
import { useMe } from '../lib/me';
import { publish } from '../lib/publish';
import { link } from '../lib/router';
import { shrinkImage, toDataUrl, type Profile } from '../lib/store';
import { WORLD_ACCEPT, worldProblem } from '../lib/worldfile';

/** A picture without a blob is already on the server. */
type Shot = { id: number; blob?: Blob; url: string };
const fileId = (url: string) => url.split('/').pop()!;

export default function UploadPage({ edit, profile, claim: claimed, onLocal, onPublished }: { edit: string | null; profile: Profile | null; claim: PlaceResult | null; onLocal: (p: Project) => string; onPublished: () => void }) {
  const claim = edit ? null : claimed;
  const { me, open, failed, uploads, maxWorldMb, refresh } = useMe();
  const [place, setPlace] = useState<PlaceResult | null>(claim);
  const [placeText, setPlaceText] = useState(claim?.displayName ?? '');
  const [form, setForm] = useState({ title: claim?.name ?? '', tag: TAGS[0], game: GAMES[0], scale: '1:1', story: '', area: false, lat: '', lng: '', country: '' });
  const [manual, setManual] = useState(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const [world, setWorld] = useState<File | null>(null);
  const [checking, setChecking] = useState(false);
  const [own, setOwn] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<{ done: number; of: number; what: string } | null>(null);
  const [result, setResult] = useState<{ id: string; status: string } | null>(null);
  const search = usePlaceSearch();
  const count = useRef(0);
  // Changing a place that is already on the server.
  const [old, setOld] = useState<Project | null>(null);
  const [lost, setLost] = useState('');
  useEffect(() => {
    if (!edit || !me) return;
    api<{ project: Project }>(`projects/${encodeURIComponent(edit)}`).then(({ project: p }) => {
      if (!p.mine || (p.status !== 'draft' && p.status !== 'rejected')) return setLost('Only a draft, or a place that needs changes, can be changed.');
      setOld(p);
      setPlace({ name: p.place, displayName: `${p.place}, ${p.country}`, lat: p.lat, lng: p.lng, country: p.country, osm: p.osm });
      setPlaceText(`${p.place}, ${p.country}`);
      setForm({ title: p.title, tag: p.tag, game: p.game ?? GAMES[0], scale: p.scale ?? '', story: p.story, area: isArea(p.lat, p.lng), lat: String(p.lat), lng: String(p.lng), country: p.country });
      setShots((p.images ?? []).map((url) => ({ id: ++count.current, url })));
    }, (e) => setLost(messageOf(e)));
  }, [edit, me]);
  const live = useRef(shots);
  live.current = shots;
  useEffect(() => () => live.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  const set = (k: Exclude<keyof typeof form, 'area'>) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  // While accounts are closed this is a preview: a draft needs no name.
  const builder = open ? me?.name : profile?.name ?? 'You';
  const pick = (r: PlaceResult) => { setPlace(r); setPlaceText(r.displayName); search.reset(); setForm((f) => ({ ...f, title: f.title || r.name })); };
  const addShots = async (files: FileList | null) => {
    const read = await Promise.allSettled([...(files ?? [])].slice(0, MAX_SHOTS - shots.length).map((f) => shrinkImage(f)));
    setShots((old) => [...old, ...read.flatMap((r) => (r.status === 'fulfilled' ? [{ id: ++count.current, blob: r.value, url: URL.createObjectURL(r.value) }] : []))]);
    const bad = read.find((r) => r.status === 'rejected');
    setError(!bad ? '' : (bad.reason as Error)?.message === 'camera' ? 'That looks like a photo from a camera. Please add screenshots taken inside Minecraft.' : (bad.reason as Error)?.message === 'too small' ? `That picture is too small. A screenshot from Minecraft is at least ${MIN_SHOT.long} by ${MIN_SHOT.short} pixels.` : 'One of the files is not a picture this browser can read.');
  };
  const addWorld = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > maxWorldMb * 1024 * 1024) return setError(`World files can be up to ${maxWorldMb} MB.`);
    setChecking(true);
    const problem = await f.arrayBuffer().then((b) => worldProblem(f.name, new Uint8Array(b)), () => 'This file cannot be read.');
    setChecking(false);
    setError(problem ?? '');
    if (!problem) setWorld(f);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!builder || step || checking) return;
    const [lat, lng] = place && !manual ? [place.lat, place.lng] : [form.lat, form.lng].map((s) => (s.trim() ? Number(s) : NaN));
    if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return setError(manual ? 'Check the coordinates. Latitude runs from -90 to 90, longitude from -180 to 180.' : 'Search for the real place and pick it from the list.');
    if (!placeText.trim()) return setError('Say which real place this is.');
    if (!shots.length) return setError('Add at least one screenshot taken inside Minecraft.');
    if (!world && !old?.world) return setError('Add the world or schematic file, so people can download your build.');
    if (!own) return setError('Confirm that this is your own build, shown in screenshots from Minecraft.');
    setError('');
    const draft = {
      title: form.title.trim(), place: (manual ? null : place?.name) ?? placeText.split(',')[0].trim(), country: (manual ? form.country.trim() : place?.country) || placeText.split(',').pop()!.trim(),
      lat, lng, osm: manual ? undefined : place?.osm, tag: form.tag, game: form.game, scale: form.scale.trim(), story: form.story.trim(), area: form.area, ownBuild: own,
    };
    if (open) {
      try {
        setResult(await publish(draft, shots.flatMap((s) => s.blob ?? []), world, (done, of, what) => setStep({ done, of, what }), old ? { id: old.id, keep: shots.filter((s) => !s.blob).map((s) => fileId(s.url)) } : undefined));
        onPublished();
        window.scrollTo({ top: 0, behavior: 'instant' });
      } catch (err) { setError(messageOf(err)); }
      setStep(null);
      return;
    }
    const slug = draft.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'place';
    const { ownBuild: _, area, ...details } = draft;
    const about = (n: number) => (area ? Math.round(n * 100) / 100 : n);
    setError(onLocal({ ...details, lat: about(lat), lng: about(lng), world: { name: world!.name, bytes: world!.size }, id: `${slug}-${Date.now().toString(36)}`, builder, images: await Promise.all(shots.map((s) => toDataUrl(s.blob!))), mine: true, createdAt: new Date().toISOString() }));
  };

  if (result) return (
    <section className="wrap page">
      <div className="panel done-card">
        <img src={shots[0]?.url} alt="" className="done-art" />
        <h1 ref={(h) => h?.focus()} tabIndex={-1}>{result.status === 'published' ? <>It’s on the <em>map.</em></> : <>Your place is <em>in review.</em></>}</h1>
        <p>{result.status === 'published' ? 'Everyone can visit it now.' : 'A person looks at it before it appears. You can follow it under your places.'}</p>
        <div className="actions"><a className="btn dark" {...link(`project/${result.id}`)}>See your place <Icon name="arrow" /></a><a className="btn light" {...link('join')}>Your places</a></div>
      </div>
    </section>
  );

  if (lost) return <section className="wrap page empty-page"><h1>This place can’t be changed.</h1><p className="lede">{lost}</p><a className="btn dark" {...link('join')}>Your places</a></section>;
  const closed = open && !uploads;
  return (
    <section className="wrap page split">
      <div>
        <Eyebrow>Upload</Eyebrow>
        <h1>{old ? <>Change your <em>place.</em></> : claim ? <>Build <em>{claim.name}.</em></> : open ? <>Share your <em>place.</em></> : <>Prepare your <em>place.</em></>}</h1>
        <p className="lede">{open ? 'Open to every builder and every real place. Build it in your own Minecraft, then share your screenshots and the world here.' : 'Uploads open soon. This preview shows what a build needs, and checks your pictures and file on your own device.'}</p>
        {!open && !failed && <div className="notice"><p><b>Nothing is sent or published yet.</b> Your draft stays in this browser, and nobody else sees it.</p></div>}
        {failed && <NoAnswer what="We can’t tell right now whether uploads are open. You can still prepare a draft in this browser." retry={() => void refresh()} />}
        {open && me !== undefined && !builder && <div className="notice"><p>{open && !me ? 'Sign in to upload. Your place carries your builder name.' : 'First, give yourself a builder name.'}</p>{open && !me ? <SignInButton back="/upload" /> : <a className="btn dark small" {...link('join')}>Create my profile <Icon name="arrow" size={16} /></a>}</div>}
        {old?.note && <div className="notice"><p><b>What to change:</b> {old.note}</p></div>}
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
          <label className="check"><input type="checkbox" checked={form.area} onChange={(e) => setForm({ ...form, area: e.target.checked })} /><span>It is a private home or a school. Pin only its area, about a kilometre wide. This is required for both.</span></label>
          {manual && <div className="row three"><label>Latitude<input inputMode="decimal" value={form.lat} onChange={set('lat')} placeholder="40.7829" /></label><label>Longitude<input inputMode="decimal" value={form.lng} onChange={set('lng')} placeholder="-73.9654" /></label><label>Country<input value={form.country} onChange={set('country')} maxLength={60} /></label></div>}
          <label>Project title<input required value={form.title} onChange={set('title')} minLength={3} maxLength={80} placeholder="Central Park in autumn" /></label>
          <div className="field">
            <label className={`drop${shots.length >= MAX_SHOTS ? ' full' : ''}`}><Icon name="upload" size={26} /><strong>Add screenshots from Minecraft</strong><span>1 to {MAX_SHOTS} pictures of your build, taken inside the game</span><input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={shots.length >= MAX_SHOTS} onChange={(e) => { void addShots(e.target.files); e.target.value = ''; }} /></label>
            {shots.length > 0 && <ul className="thumbs">{shots.map((s, i) => <li key={s.id}><img src={s.url} alt={`Screenshot ${i + 1}`} /><button type="button" aria-label={`Remove screenshot ${i + 1}`} onClick={() => { URL.revokeObjectURL(s.url); setShots(shots.filter((x) => x.id !== s.id)); }}><Icon name="close" size={14} /></button></li>)}</ul>}
          </div>
          <div className="row three">
            <label>Kind<select value={form.tag} onChange={set('tag')}>{TAGS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Built in<select value={form.game} onChange={set('game')}>{GAMES.map((g) => <option key={g}>{g}</option>)}</select></label>
            <label>Scale<input value={form.scale} onChange={set('scale')} maxLength={12} /></label>
          </div>
          <label>Story<textarea rows={4} value={form.story} onChange={set('story')} maxLength={2000} placeholder="What did you build in Minecraft, and why this place?" /></label>
          <div className="field">
            <label className="drop"><Icon name="cube" size={26} /><strong>Add the world or schematic</strong><span>Zipped world, .mcworld, .schem, .schematic or .litematic, up to {maxWorldMb} MB</span><input type="file" accept={WORLD_ACCEPT} disabled={checking} onChange={(e) => { void addWorld(e.target.files?.[0]); e.target.value = ''; }} /></label>
            <p className="hint" role="status">{checking ? 'Looking inside the file…' : ''}</p>
            {!world && old?.world && <div className="file-row"><Icon name="check" /><span>{old.world.name} stays, unless you add another file</span></div>}
            {world && <div className="file-row"><Icon name="check" /><span>{world.name}</span><button type="button" className="text-link" onClick={() => setWorld(null)}>Remove</button></div>}
          </div>
          <label className="check"><input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} /><span>This is my own Minecraft build, or I may share it. The screenshots were taken inside the game.</span></label>
          <p className="independent">{INDEPENDENT} You share your own work here, not with the makers of the game. Your build stays yours.</p>
          {error && <p className="error" role="alert">{error}</p>}
          {step ? <div className="progress" role="status"><span>{step.what}…</span><div><i style={{ width: `${(100 * (step.done + 0.5)) / step.of}%` }} /></div></div>
            : <button className="btn dark" disabled={!builder || closed || (!!edit && !old)}>{open ? 'Send for review' : 'Save my draft'} <Icon name="arrow" /></button>}
          <p className="hint">{open ? <>Upload only your own work. By sending it you accept the <a {...link('terms')}>terms</a> and the <a {...link('rules')}>upload rules</a>.</> : 'Saving keeps the draft in this browser only. Your world file stays on your device, so keep it.'}</p>
        </form>
      </div>
      <div className="beside"><aside className="ready">
        <Picture src={seedProjects[0].images![0]} sizes="(max-width: 940px) 94vw, 440px" alt="A screenshot from inside Minecraft: a campus square with a tall white building and trees" />
        <h2>What makes a build complete</h2>
        <ul className="ticks">
          <li><Icon name="check" /><span><b>Screenshots from the game.</b> Press F2 in Java, or use your device’s screenshot button in Bedrock.</span></li>
          <li><Icon name="check" /><span><b>The world or a schematic.</b> The zipped folder from saves, an exported .mcworld, or a .schem or .litematic file.</span></li>
          <li><Icon name="check" /><span><b>The real place.</b> It is pinned where it stands. Any scale is welcome.</span></li>
        </ul>
        <p className="hint">No renders, drawings or pictures of other people’s builds. If you built as part of a team, check that you may share it. The <a {...link('rules')}>upload rules</a> say how we check.</p>
      </aside></div>
      <div className="wide"><Trust /></div>
    </section>
  );
}
