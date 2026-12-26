import { useState, type FormEvent } from 'react';
import { Art, Avatar, Eyebrow } from '../components/ui';
import { link } from '../lib/router';
import type { Profile } from '../lib/store';

export default function JoinPage({ profile, count, onSave }: { profile: Profile | null; count: number; onSave: (p: Profile) => void }) {
  const [form, setForm] = useState<Profile>(profile ?? { name: '', bio: '', location: '', color: '#57a639', since: String(new Date().getFullYear()) });
  const [saved, setSaved] = useState(false);
  const set = (k: keyof Profile) => (e: { target: { value: string } }) => { setForm({ ...form, [k]: e.target.value }); setSaved(false); };
  const submit = (e: FormEvent) => { e.preventDefault(); if (!form.name.trim()) return; onSave({ ...form, name: form.name.trim(), bio: form.bio.trim(), location: form.location.trim() }); setSaved(true); };
  return (
    <section className="wrap page split">
      <div>
        <Eyebrow>Join</Eyebrow>
        <h1>{profile ? <>Hello, <em>{profile.name}.</em></> : <>Put your name on a <em>place.</em></>}</h1>
        <p className="lede">Browsing is free and needs no account. A builder profile gives your places a name and a page.</p>
        <form onSubmit={submit} className="panel">
          <div className="preview"><Avatar name={form.name || '?'} color={form.color} size={60} /><div><strong>{form.name || 'Your builder name'}</strong><span>{form.location || 'Your town'}</span></div></div>
          <label>Builder name<input required value={form.name} onChange={set('name')} maxLength={30} autoComplete="nickname" /></label>
          <label>About you<textarea rows={3} value={form.bio} onChange={set('bio')} maxLength={300} placeholder="What do you like to build?" /></label>
          <div className="row"><label>Town<input value={form.location} onChange={set('location')} maxLength={60} /></label><label>Avatar colour<input type="color" value={form.color} onChange={set('color')} /></label></div>
          <button className="btn dark">{profile ? 'Save profile' : 'Create my profile'}</button>
          <p className="hint" role="status">{saved ? <>Saved in this browser. {count ? <a {...link(`builder/${encodeURIComponent(form.name.trim())}`)}>See my page</a> : <a {...link('upload')}>Upload your first place</a>}</> : 'For now your profile stays in this browser. Shared accounts open with Google sign-in.'}</p>
        </form>
      </div>
      <Art name="maker" small={700} large={1400} sizes="(max-width: 900px) 94vw, 480px" className="side-art" alt="" />
    </section>
  );
}
