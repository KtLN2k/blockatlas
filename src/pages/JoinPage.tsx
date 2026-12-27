import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Avatar, Eyebrow, Icon, Shot } from '../components/ui';
import { seedProjects } from '../data/projects';
import { Ghost, NoAnswer } from '../components/Loading';
import { SignInButton } from '../components/SignIn';
import { api, messageOf, type Me } from '../lib/api';
import { useMe } from '../lib/me';
import { go, link } from '../lib/router';

const PROBLEMS: Record<string, string> = {
  expired: 'That sign-in took too long. Please try again.',
  cancelled: 'Sign-in was cancelled. You can try again any time.',
  failed: 'Google could not confirm the sign-in. Please try again.',
  busy: 'Too many tries. Please wait a few minutes.',
  suspended: 'This account is suspended. Write to us on the contact page if you think that is a mistake.',
};
type Fields = { name: string; bio: string; location: string; color: string };

function ProfileForm({ start, isNew, terms, note, onSave }: { start: Fields; isNew: boolean; terms?: boolean; note: ReactNode; onSave: (f: Fields & { terms: boolean }) => Promise<ReactNode> }) {
  const [form, setForm] = useState(start);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<ReactNode>(null);
  const [error, setError] = useState('');
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => { setForm({ ...form, [k]: e.target.value }); setDone(null); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setDone(null);
    try { setDone(await onSave({ ...form, terms: agreed })); } catch (err) { setError(messageOf(err)); }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="panel">
      <div className="preview"><Avatar name={form.name || '?'} color={form.color} size={60} /><div><strong>{form.name || 'Your builder name'}</strong><span>{form.location || 'Your town'}</span></div></div>
      <label>Builder name<input required value={form.name} onChange={set('name')} minLength={2} maxLength={30} autoComplete="nickname" /></label>
      <label>About you<textarea rows={3} value={form.bio} onChange={set('bio')} maxLength={300} placeholder="What do you like to build?" /></label>
      <div className="row"><label>Town<input value={form.location} onChange={set('location')} maxLength={60} /></label><label>Avatar colour<input type="color" value={form.color} onChange={set('color')} /></label></div>
      {terms && <label className="check"><input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /><span>I am at least 13 and I accept the <a {...link('terms')}>terms</a> and the <a {...link('privacy')}>privacy notice</a>.</span></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn dark" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Create my profile' : 'Save profile'}</button>
      <p className="hint" role="status">{done ?? note}</p>
    </form>
  );
}

function Account({ me }: { me: Me }) {
  const { setMe } = useMe();
  const [sure, setSure] = useState(false);
  const [error, setError] = useState('');
  const run = async (what: () => Promise<unknown>) => { try { await what(); setMe(null); go(''); } catch (err) { setError(messageOf(err)); } };
  return (
    <div className="panel account">
      <h2>Your account</h2>
      <div className="actions">
        <a className="btn light small" {...link(`builder/${encodeURIComponent(me.name!)}`)}>See my page</a>
        {me.role !== 'builder' && <a className="btn light small" {...link('review')}>Review uploads</a>}
        <button type="button" className="btn light small" onClick={() => run(() => api('auth/signout', { method: 'POST' }))}>Sign out</button>
        <button type="button" className="btn light small" onClick={() => run(() => api('auth/signout', { method: 'POST', json: { everywhere: true } }))}>Sign out on all devices</button>
        <a className="btn light small" href="/api/me/export" download>Download my data</a>
      </div>
      {sure ? (
        <div className="danger"><p>This deletes your profile, your places, their pictures and world files. It cannot be undone.</p>
          <div className="actions"><button type="button" className="btn small red" onClick={() => run(() => api('me', { method: 'DELETE' }))}>Delete everything</button><button type="button" className="btn light small" onClick={() => setSure(false)}>Keep my account</button></div></div>
      ) : <button type="button" className="text-link" onClick={() => setSure(true)}>Delete my account</button>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export default function JoinPage({ children }: { children?: ReactNode }) {
  const { me, open, failed, setMe, refresh } = useMe();
  const [problem] = useState(() => PROBLEMS[new URLSearchParams(window.location.search).get('signin') ?? ''] ?? '');
  useEffect(() => { if (problem) window.history.replaceState(null, '', '/join'); }, [problem]);
  const name = me?.name;
  return (
    <section className="wrap page split">
      <div>
        <Eyebrow>Join</Eyebrow>
        <h1>{name ? <>Hello, <em>{name}.</em></> : me ? <>Choose your <em>builder name.</em></> : <>Put your name on a <em>place.</em></>}</h1>
        <p className="lede">{me ? 'This is what other people see next to your places.' : open ? 'Browsing is free and needs no account. A builder profile gives your places a name and a page.' : 'Builder accounts open soon. Looking around, searching and downloading are free today, and never need an account.'}</p>
        {problem && <p className="error top" role="alert">{problem}</p>}
        {me === undefined && <><p className="hint gap" role="status">Checking whether accounts are open…</p><Ghost /></>}
        {failed && <NoAnswer what="We can’t tell right now whether accounts are open." retry={() => void refresh()} />}
        {!open && me === null && !failed && (
          <div className="panel">
            <h2>Not open yet</h2>
            <p>This is an early beta. There is no waiting list and nothing to fill in. When accounts open, this is how joining works:</p>
            <ul className="ticks"><li><Icon name="check" />One tap with Google. No form, no password</li><li><Icon name="pin" />Upload your Minecraft builds of real places</li><li><Icon name="heart" />Like, comment and claim places</li><li><Icon name="out" />Leave any time, and take everything down with you</li></ul>
            <div className="actions"><a className="btn dark" {...link('projects')}>See the first builds <Icon name="arrow" /></a><a className="btn light" {...link('upload')}>Prepare a draft</a></div>
            <p className="hint">A draft stays in this browser until uploads open. You must be at least 13 to take part.</p>
          </div>
        )}
        {open && me === null && !failed && (
          <div className="panel">
            <h2>Sign in or join</h2>
            <p>No form and no password. We never see your Google password, and we do not store your email address. Looking around needs no account at all.</p>
            <SignInButton />
            <ul className="ticks"><li><Icon name="pin" />Pin your builds on the world map</li><li><Icon name="heart" />Like, comment and claim places</li><li><Icon name="out" />Leave any time, and take everything down with you</li></ul>
          </div>
        )}
        {me && <ProfileForm key={me.id} start={{ name: me.name ?? '', bio: me.bio, location: me.location, color: me.color }} isNew={!me.name} terms={!me.name} note={/^Builder \d{6}$/.test(me.name ?? '') ? 'We gave you a name so you can start at once. Change it whenever you like. Your profile is public.' : 'Your profile is public.'}
          onSave={async (f) => { const r = await api<{ user: Me }>('me', { method: 'PUT', json: f }); setMe(r.user); return 'Saved.'; }} />}
        {me?.name && children}
        {me?.name && <Account me={me} />}
      </div>
      <Shot src={seedProjects[1].images![0]} sizes="(max-width: 940px) 1px, 480px" className="side-art" alt="" />
    </section>
  );
}
