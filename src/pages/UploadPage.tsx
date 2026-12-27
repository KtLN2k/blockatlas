import { useEffect, useRef, useState, type FormEvent } from 'react';
import { GAMES, MAX_SHOTS, MIN_SHOT, TAGS, type Project } from '../data/projects';
import DropZone from '../components/DropZone';
import Finish from '../components/Finish';
import { Ghost, NoAnswer } from '../components/Loading';
import PlacePicker from '../components/PlacePicker';
import PreviewCard, { type Preview } from '../components/PreviewCard';
import { SignInButton } from '../components/SignIn';
import Trust from '../components/Trust';
import { Eyebrow, FAN, Icon } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { clearDraft, loadDraft, saveDraft, type Draft } from '../lib/draft';
import { AREA_ONLY, fileFacts, isArea } from '../lib/file';
import type { PlaceResult } from '../lib/geo';
import { hasLink } from '../lib/links';
import { useMe } from '../lib/me';
import { useProjects } from '../lib/projects';
import { publish } from '../lib/publish';
import { link } from '../lib/router';
import { shrinkImage } from '../lib/store';
import { editionOf, WORLD_ACCEPT, worldProblem } from '../lib/worldfile';

/** A picture without a blob is already on the server. */
type Shot = { id: number; blob?: Blob; url: string; print?: string };
const fileId = (url: string) => url.split('/').pop()!;
const STEPS = [['Place', 'Which real place did you build?'], ['Pictures', 'Show it from inside the game'], ['File', 'Add the world or schematic'], ['Name', 'Give it a name'], ['Check', 'Does this look right?']] as const;

/** A first guess at the kind, from what the map calls the place. */
const kindOf = (type = '') => (/school|university|college|campus/.test(type) ? 'Campus' : /city|town/.test(type) ? 'City' : /village|hamlet/.test(type) ? 'Village' : /park|mountain|peak|forest|water|beach|nature/.test(type) ? 'Nature' : /road|street|residential|pedestrian/.test(type) ? 'Street' : /harbour|port|marina/.test(type) ? 'Harbor' : 'Landmark');
const print = async (b: Blob) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].join();

export default function UploadPage({ edit, claim, onPublished }: { edit: string | null; claim: PlaceResult | null; onPublished: () => void }) {
  const { me, open, failed, uploads, maxWorldMb, refresh } = useMe();
  const { projects } = useProjects();
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [place, setPlace] = useState<PlaceResult | null>(null);
  const [area, setArea] = useState(false);
  const [form, setForm] = useState({ title: '', tag: '', game: '', scale: '1:1', story: '' });
  const [shots, setShots] = useState<Shot[]>([]);
  const [world, setWorld] = useState<File | null>(null);
  const [own, setOwn] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [kept, setKept] = useState<'no' | 'yes' | 'failed'>('no');
  const [back, setBack] = useState(false);
  const [other, setOther] = useState<Draft | null>(null);
  const [sure, setSure] = useState(false);
  const [sending, setSending] = useState<{ done: number; of: number; what: string } | null>(null);
  const [end, setEnd] = useState<{ status: 'preview' | 'pending' | 'published'; id?: string } | null>(null);
  // Changing a place that is already on the server.
  const [old, setOld] = useState<Project | null>(null);
  const [lost, setLost] = useState('');
  const count = useRef(0);
  const live = useRef(shots);
  live.current = shots;
  useEffect(() => () => live.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  const fill = (d: Draft) => {
    setPlace(d.place); setArea(d.area); setForm({ title: d.title, tag: d.tag, game: d.game, scale: d.scale, story: d.story });
    setShots(d.shots.map((blob) => ({ id: ++count.current, blob, url: URL.createObjectURL(blob) })));
    setWorld(d.world); setOwn(d.own); setStep(d.step); setKept('yes');
  };
  // Go on where the visitor stopped. A place chosen elsewhere never throws an unfinished draft away.
  useEffect(() => {
    if (edit) return;
    void loadDraft().then((d) => {
      const same = d && claim && d.place?.name === claim.name;
      if (d && (!claim || same)) { fill(d); setBack(d.step > 0 || d.shots.length > 0 || !!d.world); }
      else if (claim) { setPlace(claim); if (d && (d.shots.length || d.world)) setOther(d); }
      setReady(true);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!edit || !me) return;
    api<{ project: Project }>(`projects/${encodeURIComponent(edit)}`).then(({ project: p }) => {
      if (!p.mine || (p.status !== 'draft' && p.status !== 'rejected')) return setLost('Only a draft, or a place that needs changes, can be changed.');
      setOld(p);
      setPlace({ name: p.place, displayName: `${p.place}, ${p.country}`, lat: p.lat, lng: p.lng, country: p.country, osm: p.osm });
      setArea(isArea(p.lat, p.lng));
      setForm({ title: p.title, tag: p.tag, game: p.game ?? GAMES[0], scale: p.scale ?? '', story: p.story });
      setShots((p.images ?? []).map((url) => ({ id: ++count.current, url })));
      setReady(true);
    }, (e) => setLost(messageOf(e)));
  }, [edit, me]);

  // What the visitor did not choose is filled in for them.
  const title = form.title || place?.name || '';
  const tag = form.tag || kindOf(place?.type);
  const [found, setFound] = useState<string | null>(null);
  const game = form.game || found || GAMES[0];
  const file = world ? { name: world.name, bytes: world.size } : old?.world;
  const facts = fileFacts({ world: file, game });
  const preview: Preview = { title: title.trim(), where: place ? `${place.name}, ${place.country ?? place.displayName.split(',').pop()!.trim()}` : '', tag, story: form.story, cover: shots[0]?.url, pictures: shots.length, file: facts };

  /** Once it is on its way, the draft must not come back and be sent twice. */
  const sent = useRef(false);
  const filled = !!place || shots.length > 0 || !!world || !!form.title || !!form.story;
  useEffect(() => {
    if (!ready || edit || other || !filled) return;
    const t = setTimeout(() => {
      if (sent.current) return;
      void saveDraft({ step, place, area, ...form, shots: shots.flatMap((s) => s.blob ?? []), world, own, savedAt: Date.now() }).then((ok) => setKept(ok ? 'yes' : 'failed'));
    }, 400);
    return () => clearTimeout(t);
  }, [ready, step, place, area, form, shots, world, own, other]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (world) void world.arrayBuffer().then((b) => setFound(editionOf(world.name, new Uint8Array(b))), () => {}); else setFound(null); }, [world]);

  /** What is missing in a step, in one kind sentence. */
  const missing = (i: number): string =>
    i === 0 ? (place ? '' : 'Search for the place first, or put a pin on the map.')
      : i === 1 ? (shots.length ? '' : 'Add at least one screenshot taken inside Minecraft.')
      : i === 2 ? (file ? '' : 'Add the world or schematic, so others can open your build.')
      : i === 3 ? (title.trim().length >= 3 ? '' : 'Give it a name with at least three letters.')
      : own ? '' : 'Please confirm that this is your own build.';
  const reach = [0, 1, 2, 3].findIndex((i) => missing(i));
  const furthest = reach < 0 ? 4 : reach;

  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; return; }
    heading.current?.focus({ preventScroll: true });
    const top = document.querySelector('.wizard')?.getBoundingClientRect().top ?? 0;
    if (top < 0 || window.innerWidth <= 760) window.scrollBy({ top: top - 80, behavior: 'instant' });
  }, [step, ready]);
  const go = (i: number) => { setError(''); setStep(i); };
  // The bar with the buttons stays at the bottom of a phone; a message must not hide behind it.
  useEffect(() => { if (error) document.getElementById('step-error')?.scrollIntoView({ block: 'nearest' }); }, [error]);
  const [seen, setSeen] = useState(0);
  useEffect(() => setSeen((n) => Math.max(n, step)), [step]);

  const addShots = async (files: File[]) => {
    const room = MAX_SHOTS - shots.length;
    setBusy('Getting your pictures ready…'); setError('');
    const prints = new Set(await Promise.all(shots.map(async (s) => s.print ?? (s.blob ? await print(s.blob) : s.url))));
    const added: Shot[] = [];
    let wrong = '';
    for (const f of files.slice(0, room)) {
      try {
        const blob = await shrinkImage(f);
        const p = await print(blob);
        if (prints.has(p)) { wrong = 'You already added that picture.'; continue; }
        prints.add(p);
        added.push({ id: ++count.current, blob, url: URL.createObjectURL(blob), print: p });
      } catch (e) {
        const why = (e as Error)?.message;
        wrong = why === 'camera' ? 'That looks like a photo from a camera. Please use a screenshot taken inside Minecraft.'
          : why === 'too small' ? `That picture is too small. A screenshot from Minecraft is at least ${MIN_SHOT.long} by ${MIN_SHOT.short} pixels.`
          : `“${f.name}” is not a picture this browser can read.`;
      }
    }
    if (files.length > room) wrong ||= `A build can have ${MAX_SHOTS} pictures, so we took the first ones.`;
    setShots((s) => [...s, ...added]); setBusy(''); setError(wrong);
  };
  const addWorld = async (f: File | undefined) => {
    if (!f) return;
    setError('');
    if (f.size > maxWorldMb * 1024 * 1024) return setError(`That file has ${(f.size / 1024 / 1024).toFixed(0)} MB. Up to ${maxWorldMb} MB fits. A schematic of the building alone is much smaller.`);
    setBusy('Looking inside the file…');
    const problem = await f.arrayBuffer().then((b) => worldProblem(f.name, new Uint8Array(b)), () => 'We could not read that. If it is a folder, zip it first.');
    setBusy('');
    if (problem) setError(problem); else setWorld(f);
  };
  const startOver = async () => {
    sent.current = true;
    shots.forEach((s) => URL.revokeObjectURL(s.url));
    setPlace(null); setArea(false); setForm({ title: '', tag: '', game: '', scale: '1:1', story: '' }); setShots([]); setWorld(null); setOwn(false); setBack(false); setSure(false); setKept('no'); go(0);
    await clearDraft();
    sent.current = false;
  };

  const next = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || sending) return;
    const problem = missing(step);
    if (problem) {
      setError(problem);
      return document.querySelector<HTMLElement>('.wizard .search-box input, .wizard .row input, .wizard .zone input, .wizard [name=title], .wizard [name=own]')?.focus();
    }
    if (step < 4) return go(step + 1);
    if (furthest < 4) return go(furthest);
    if (!open) { setEnd({ status: 'preview' }); return window.scrollTo({ top: 0, behavior: 'instant' }); }
    setError(''); sent.current = true;
    const details = {
      title: title.trim(), place: place!.name.slice(0, 80), country: place!.country || place!.displayName.split(',').pop()!.trim(), lat: place!.lat, lng: place!.lng, osm: place!.osm,
      tag, game, scale: form.scale.trim(), story: form.story.trim(), area: area || AREA_ONLY.test(place!.type ?? ''), ownBuild: own,
    };
    try {
      const r = await publish(details, shots.flatMap((s) => s.blob ?? []), world, (done, of, what) => setSending({ done, of, what }), old ? { id: old.id, keep: shots.filter((s) => !s.blob).map((s) => fileId(s.url)) } : undefined);
      if (!edit) await clearDraft();
      setEnd({ status: r.status === 'published' ? 'published' : 'pending', id: r.id });
      onPublished();
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (err) { sent.current = false; setError(messageOf(err)); }
    setSending(null);
  };

  if (lost) return <section className="wrap page empty-page"><h1>This place can’t be changed.</h1><p className="lede">{lost}</p><a className="btn dark" {...link('join')}>Your places</a></section>;
  if (end) return <Finish status={end.status} id={end.id} preview={preview} onBack={() => { setEnd(null); setStep(4); }} />;

  const signIn = open && me !== undefined && !me?.name;
  const question = STEPS[step][1];
  const problem = error && <p className="error" id="step-error" role="alert">{error}</p>;
  return (
    <section className="wrap page upload">
      <Eyebrow>Upload</Eyebrow>
      <h1>{old ? <>Change your <em>place.</em></> : open ? <>Share your <em>place.</em></> : <>Prepare your <em>place.</em></>}</h1>
      <p className="lede">Five small steps. Your draft saves itself, so you can stop and come back. <a {...link('guide?for=builders')}>See how it works</a></p>
      {!open && !failed && <p className="soft closed"><b>Uploads open soon.</b> <span className="wide">Try it out and get everything ready. </span>Nothing is sent or published yet.</p>}
      {failed && <NoAnswer what="We can’t tell right now whether uploads are open. You can still prepare a draft." retry={() => void refresh()} />}
      {open && !uploads && <p className="soft closed">Uploads are paused for the moment. Your draft is safe here.</p>}
      {old?.note && <div className="notice"><p><b>What to change:</b> {old.note}</p></div>}
      {other && <div className="notice"><p>You have an unfinished draft{other.place ? <> for <b>{other.place.name}</b></> : ''}.</p><div className="actions"><button type="button" className="btn dark small" onClick={() => { fill(other); setOther(null); setBack(true); }}>Go on with it</button><button type="button" className="btn light small" onClick={() => setOther(null)}>Start new with {claim!.name}</button></div></div>}
      {back && !other && <div className="notice"><p><b>Welcome back.</b> Your draft is as you left it.</p>{sure ? <div className="actions"><button type="button" className="btn small red" onClick={() => void startOver()}>Yes, delete the draft</button><button type="button" className="btn light small" onClick={() => setSure(false)}>Keep it</button></div> : <button type="button" className="btn light small" onClick={() => setSure(true)}>Start over</button>}</div>}

      <div className="wizard-row">
        <form className="wizard" onSubmit={(e) => void next(e)} noValidate aria-busy={!ready || !!sending}>
          <nav className="progress-steps" aria-label="Steps">
            <p>Step {step + 1} of {STEPS.length}</p>
            <ol>{STEPS.map(([name], i) => <li key={name} className={i === step ? 'now' : i < furthest && i < seen ? 'done' : ''}><button type="button" disabled={i > furthest || !!sending} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}><i aria-hidden="true">{i !== step && i < furthest && i < seen ? <Icon name="check" size={14} /> : i + 1}</i><span>{name}</span></button></li>)}</ol>
          </nav>
          <div className="wizard-body" key={step}>
            <h2 ref={heading} tabIndex={-1}><span className="sr-only">Step {step + 1} of {STEPS.length}: </span>{question}</h2>
            {!ready ? <Ghost /> : step === 0 ? (
              <>
                <PlacePicker place={place} area={area} projects={projects} invalid={!!error} onPick={(p) => { setPlace(p); setArea(false); setError(''); }} onArea={setArea} />
                {problem}
              </>
            ) : step === 1 ? (
              <>
                <DropZone icon="camera" label="Add screenshots from Minecraft" title={<><span className="tap">Choose your screenshots</span><span className="no-tap">Drop your screenshots here</span></>} hint={<><span className="no-tap">Or click to choose, or paste one. </span>Up to {MAX_SHOTS} pictures.</>} accept="image/png,image/jpeg,image/webp" multiple paste describedBy="step-error" disabled={!!busy || shots.length >= MAX_SHOTS} onFiles={(f) => void addShots(f)} />
                {busy && <p className="soft" role="status">{busy}</p>}
                {problem}
                {shots.length > 0 && <ul className="thumbs">{shots.map((s, i) => (
                  <li key={s.id}><img src={s.url} alt={`Screenshot ${i + 1}`} />
                    {i === 0 ? <span className="cover">Cover</span> : s.blob && !old && <button type="button" className="make-cover" aria-label={`Make cover, screenshot ${i + 1}`} onClick={() => setShots([s, ...shots.filter((x) => x.id !== s.id)])}>Make cover</button>}
                    <button type="button" className="drop-it" aria-label={`Remove screenshot ${i + 1}`} onClick={() => { URL.revokeObjectURL(s.url); setShots(shots.filter((x) => x.id !== s.id)); setError(''); }}><Icon name="close" size={16} /></button></li>
                ))}</ul>}
                <details className="more"><summary>How do I take a screenshot?</summary><ul><li><b>Java:</b> press F2. The picture lands in the screenshots folder of your Minecraft folder. Press F1 first to hide the buttons.</li><li><b>Bedrock:</b> use the screenshot button of your device.</li></ul></details>
                <details className="more"><summary>What we check</summary><ul><li>At least {MIN_SHOT.long} by {MIN_SHOT.short} pixels, and no camera photos.</li><li>The same picture is not used by another build.</li><li>A person looks whether it really comes from the game. Renders, drawings and generated pictures are not accepted.</li><li>Hidden details such as the place a picture was taken are removed.</li></ul></details>
              </>
            ) : step === 2 ? (
              <>
                {file && !busy ? <div className="chosen"><Icon name="check" size={22} /><div><strong>{file.name}</strong><span>{facts && `${facts.kind} · ${facts.version} · ${facts.size}`}{!world && old ? ' · stays, unless you add another' : ''}</span></div>{world && <button type="button" className="btn light small" onClick={() => setWorld(null)}>Remove</button>}</div> : null}
                {(!world || busy) && <DropZone icon="cube" label="Add the world or schematic" title={<><span className="tap">{old?.world ? 'Choose another file' : 'Choose the file'}</span><span className="no-tap">{old?.world ? 'Drop another file to replace it' : 'Drop the file here'}</span></>} hint={<><span className="no-tap">Or click to choose. </span>A .zip, .mcworld, .schem, .schematic or .litematic, up to {maxWorldMb} MB.</>} accept={WORLD_ACCEPT} describedBy="step-error" disabled={!!busy} onFiles={(f) => void addWorld(f[0])} />}
                {busy && <p className="soft" role="status">{busy}</p>}
                {problem}
                <details className="more"><summary>Where do I find it?</summary><ul><li><b>Java world:</b> in Singleplayer choose Edit, then Open World Folder. Go one folder up and zip the whole folder of your world.</li><li><b>Bedrock world:</b> open the world settings and choose Export World. You get a .mcworld file.</li><li><b>One building:</b> save it as a schematic with a tool such as WorldEdit or Litematica. It is small, and easy to paste.</li></ul></details>
                <details className="more"><summary>What we check</summary><ul><li>That a Minecraft world or schematic is really inside.</li><li>No programs, locked archives or links in the file.</li><li>Whether the same file is already here under another name.</li></ul></details>
              </>
            ) : step === 3 ? (
              <>
                <label className="big-field">Name of your build<input name="title" value={form.title === ' ' ? '' : form.title || place?.name || ''} maxLength={80} aria-invalid={!!error} aria-describedby="step-error" onChange={(e) => { setForm({ ...form, title: e.target.value || ' ' }); setError(''); }} onFocus={(e) => e.target.select()} /></label>
                {problem}
                {hasLink(`${title} ${form.story}`) && <p className="soft">There is a link in your words. We do not allow links, so please take it out.</p>}
                <fieldset className="choices"><legend>What kind of place is it?</legend>{TAGS.map((t) => <label key={t}><input type="radio" name="tag" checked={tag === t} onChange={() => setForm({ ...form, tag: t })} /><span>{t}</span></label>)}</fieldset>
                <fieldset className="choices"><legend>Built in {!form.game && found && <small>from your file</small>}</legend>{GAMES.map((g) => <label key={g}><input type="radio" name="game" checked={game === g} onChange={() => setForm({ ...form, game: g })} /><span>{g}</span></label>)}</fieldset>
                <details className="more" open={!!form.story}><summary>Tell its story, if you like</summary><label>Story<textarea rows={4} value={form.story} onChange={(e) => setForm({ ...form, story: e.target.value })} maxLength={2000} placeholder="Why this place? How long did it take?" /></label><label>Scale<input value={form.scale} onChange={(e) => setForm({ ...form, scale: e.target.value })} maxLength={12} /></label></details>
              </>
            ) : (
              <>
                <ul className="checks">{STEPS.slice(0, 4).map(([name], i) => <li key={name}><Icon name="check" size={18} /><span><b>{name}</b> {i === 0 ? `${place?.name}${area || AREA_ONLY.test(place?.type ?? '') ? ', area only' : ''}` : i === 1 ? `${shots.length} ${shots.length === 1 ? 'picture' : 'pictures'}` : i === 2 ? facts && `${facts.kind}, ${facts.size}` : `${title}, ${tag}, ${game}`}</span><button type="button" className="text-link" onClick={() => go(i)}>Change<span className="sr-only"> the {name.toLowerCase()}</span></button></li>)}</ul>
                <label className="check big-check"><input type="checkbox" name="own" checked={own} aria-describedby="step-error" onChange={(e) => { setOwn(e.target.checked); setError(''); }} /><span><b>This is my own Minecraft build, or I may share it.</b> The screenshots were taken inside the game, and I am at least 13.</span></label>
                {problem}
                {signIn && <div className="soft"><p><b>Last thing: sign in.</b> Your draft waits here meanwhile.</p><SignInButton back="/upload" /></div>}
                <p className="hint">{open ? <>By sending it you accept the <a {...link('terms')}>terms</a> and the <a {...link('rules')}>upload rules</a>. A person checks first uploads before others see them.</> : <>This is a preview. Nothing is sent. The <a {...link('rules')}>upload rules</a> say what counts later.</>}</p>
              </>
            )}
          </div>
          <div className={`wizard-nav${step === 0 && !place ? ' rest' : ''}`}>
            {step > 0 ? <button type="button" className="btn light" disabled={!!sending} onClick={() => go(step - 1)}><Icon name="back" size={17} /> Back</button> : <span />}
            {sending ? <div className="progress" role="status"><span>{sending.what}…</span><div><i style={{ width: `${(100 * (sending.done + 0.5)) / sending.of}%` }} /></div></div>
              : !(step === 4 && signIn) && <button className="btn dark" disabled={!ready || !!busy || (step === 4 && open && (!uploads || !me))}>{step < 4 ? 'Next' : open ? (old ? 'Send it again' : 'Send it') : 'Finish'} <Icon name={step < 4 ? 'arrow' : 'check'} size={18} /></button>}
          </div>
          {!edit && <p className="kept" role="status">{kept === 'yes' ? <><Icon name="check" size={15} /> Saved in this browser</> : kept === 'failed' ? 'This browser does not let us save. Keep this page open.' : ''}</p>}
        </form>
        <aside className="live-preview" aria-label="Preview">
          <p className="hint">This is how it will look</p>
          <PreviewCard p={preview} />
          <p className="hint">{FAN}</p>
        </aside>
      </div>
      <Trust folded />
    </section>
  );
}
