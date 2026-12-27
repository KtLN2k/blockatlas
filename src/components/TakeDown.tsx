import { useState } from 'react';
import { api, messageOf } from '../lib/api';
import { go } from '../lib/router';

/** For reviewers: take a public project down, with a reason its builder will read. */
export default function TakeDown({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  if (!open) return <button type="button" className="text-link quiet" onClick={() => setOpen(true)}>Take this project down</button>;
  const remove = async () => { try { await api('admin/review', { method: 'POST', json: { action: 'remove', id, note } }); go('review'); } catch (e) { setError(messageOf(e)); } };
  return (
    <div className="danger">
      <label>Why? The builder reads this.<textarea value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></label>
      <p>This deletes its pictures, file and comments for good.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions"><button type="button" className="btn small red" disabled={!note.trim()} onClick={() => void remove()}>Take it down</button><button type="button" className="btn light small" onClick={() => setOpen(false)}>Go back</button></div>
    </div>
  );
}
