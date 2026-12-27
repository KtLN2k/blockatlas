import { useState, type FormEvent } from 'react';
import { api, messageOf } from '../lib/api';
import { Icon } from './ui';

const REASONS = [['copyright', 'It uses my work without permission'], ['offensive', 'It is hateful, sexual or violent'], ['wrong-place', 'It is not this place'], ['unsafe-file', 'The world file is unsafe'], ['spam', 'It is spam'], ['other', 'Something else']];

export default function Report({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ reason: '', note: '', contact: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState('');
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState('busy'); setError('');
    try { await api(`projects/${id}/report`, { method: 'POST', json: form }); setState('sent'); } catch (err) { setError(messageOf(err)); setState('idle'); }
  };
  if (state === 'sent') return <p className="notice" role="status">Thank you. A person will look at it.</p>;
  if (!open) return <button type="button" className="btn light small" onClick={() => setOpen(true)}><Icon name="flag" size={16} /> Report this build</button>;
  return (
    <form className="panel" onSubmit={(e) => void submit(e)}>
      <h2>Report this build</h2>
      <label>What is wrong?<select required value={form.reason} onChange={set('reason')}><option value="" disabled>Choose a reason</option>{REASONS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <label>Tell us more<textarea value={form.note} onChange={set('note')} maxLength={1000} rows={3} /></label>
      <label>How can we reach you? (optional)<input value={form.contact} onChange={set('contact')} maxLength={120} autoComplete="email" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions"><button className="btn dark small" disabled={state === 'busy'}>Send report</button><button type="button" className="btn light small" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}
