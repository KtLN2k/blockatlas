import { useState, type FormEvent } from 'react';
import { Ghost, NoAnswer } from '../components/Loading';
import { Eyebrow, Icon } from '../components/ui';
import { seedProjects } from '../data/projects';
import { TOPICS } from '../data/topics';
import { api, messageOf } from '../lib/api';
import { useMe } from '../lib/me';
import { link } from '../lib/router';

const PUBLIC_PAGE = 'https://github.com/KtLN2k/blockatlas/issues';

export default function ContactPage({ about }: { about: string | null }) {
  const { me, open, failed, refresh } = useMe();
  // Coming from the report button of a build that we added ourselves.
  const build = seedProjects.find((p) => p.id === about);
  const [form, setForm] = useState({ topic: build ? 'copyright' : '', note: build ? `About the build “${build.title}” (${build.id}): ` : '', contact: '' });
  const publicPage = build ? `${PUBLIC_PAGE}/new?${new URLSearchParams({ title: `Report: ${build.title}`, body: `Build: ${build.id}\n\nWhat is wrong:\n` })}` : PUBLIC_PAGE;
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState('');
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState('busy'); setError('');
    try { await api('contact', { method: 'POST', json: form }); setState('sent'); } catch (err) { setError(messageOf(err)); setState('idle'); }
  };
  return (
    <section className="wrap page narrow">
      <Eyebrow>Contact</Eyebrow>
      <h1>{build ? <>Report <em>{build.title}.</em></> : <>Write to <em>us.</em></>}</h1>
      <p className="lede">{build ? 'Tell us what is wrong: stolen work, the wrong place, a bad file, or anything else. A person reads every report.' : 'About one build? Open it and choose “Report this build”, so we know which one you mean. For everything else, use this page.'}</p>
      {me === undefined ? <><p className="hint gap" role="status">Checking whether private messages are open…</p><Ghost /></>
        : failed ? <NoAnswer what="We can’t tell right now whether private messages are open." retry={() => void refresh()} />
        : !open ? <div className="panel"><h2>Private messages open soon</h2><p>They open together with sign-in. Until then you can write on our public page. Everyone can read it, so leave out private details.</p><a className="btn dark" href={publicPage} target="_blank" rel="noreferrer">{build ? 'Report it on the public page' : 'Open the public page'} <Icon name="out" size={16} /></a><p className="hint">It opens on GitHub, where writing needs a free GitHub account.</p></div>
        : state === 'sent' ? <div className="panel"><h2 role="status">Thank you.</h2><p>Your message arrived. If you left a way to reach you, a person will write back.</p></div>
        : (
          <form className="panel" onSubmit={(e) => void submit(e)}>
            <label>What is it about?<select required value={form.topic} onChange={set('topic')}><option value="" disabled>Choose a topic</option>{Object.entries(TOPICS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
            <label>Your message<textarea required minLength={10} maxLength={3000} rows={6} value={form.note} onChange={set('note')} /></label>
            <label>How can we reach you? (optional)<input value={form.contact} onChange={set('contact')} maxLength={120} autoComplete="email" /></label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn dark" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send message'}</button>
            <p className="hint">Only the owner of this site reads it. See the <a {...link('privacy')}>privacy notice</a>.</p>
          </form>
        )}
    </section>
  );
}
