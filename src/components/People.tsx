import { useState, type FormEvent } from 'react';
import { api, messageOf } from '../lib/api';

const ACTIONS: [string, string, string][] = [
  ['suspend', 'Suspend', 'is suspended, signed out, and their places are hidden'],
  ['restore', 'Restore', 'can use the site again'],
  ['forgive', 'Forgive past removals', 'can earn trust again'],
  ['make-moderator', 'Make a moderator', 'can now review uploads and reports'],
  ['make-builder', 'Take the moderator role away', 'is an ordinary builder again'],
];

/** For the owner: who may review, and who may no longer take part. */
export default function People() {
  const [name, setName] = useState('');
  const [action, setAction] = useState('');
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaid(null);
    try {
      await api('admin/review', { method: 'POST', json: { action, id: name } });
      setSaid({ ok: true, text: `${name} ${ACTIONS.find(([a]) => a === action)![2]}.` });
      setName(''); setAction('');
    } catch (err) { setSaid({ ok: false, text: messageOf(err) }); }
  };
  return (
    <form className="panel" onSubmit={(e) => void submit(e)}>
      <h2>People</h2>
      <div className="row"><label>Builder name<input required value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="off" /></label>
        <label>What to do<select required value={action} onChange={(e) => setAction(e.target.value)}><option value="" disabled>Choose</option>{ACTIONS.map(([a, t]) => <option key={a} value={a}>{t}</option>)}</select></label></div>
      <button className="btn dark small">Do it</button>
      {said && <p className={said.ok ? 'hint' : 'error'} role={said.ok ? 'status' : 'alert'}>{said.text}</p>}
    </form>
  );
}
