import { useEffect, useState, type FormEvent } from 'react';
import { api, messageOf } from '../lib/api';
import { useMe } from '../lib/me';
import { link } from '../lib/router';
import { SignInButton } from './SignIn';
import { Avatar } from './ui';

type Comment = { id: string; note: string; status: 'visible' | 'pending'; created_at: string; builder: string; color: string; mine: boolean };
const day = (utc: string) => new Date(`${utc.replace(' ', 'T')}Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

function One({ c, gone }: { c: Comment; gone: () => void }) {
  const [said, setSaid] = useState('');
  const run = async (method: string, after: () => void) => { try { await api(`comments/${c.id}`, { method }); after(); } catch (e) { setSaid(messageOf(e)); } };
  return (
    <li>
      <Avatar name={c.builder} color={c.color} size={38} />
      <div>
        <p className="who"><a {...link(`builder/${encodeURIComponent(c.builder)}`)}>{c.builder}</a> <time dateTime={c.created_at.slice(0, 10)}>{day(c.created_at)}</time></p>
        <p className="story">{c.note}</p>
        {c.status === 'pending' && <p className="hint">Only you can see this until a person has looked at it.</p>}
        {said ? <p className="hint" role="status">{said}</p>
          : c.mine ? <button type="button" className="text-link quiet" onClick={() => void run('DELETE', gone)}>Delete</button>
          : <button type="button" className="text-link quiet" aria-label={`Report the comment by ${c.builder}`} onClick={() => void run('POST', () => setSaid('Thank you. A person will look at it.'))}>Report</button>}
      </div>
    </li>
  );
}

export default function Comments({ id }: { id: string }) {
  const { me, open } = useMe();
  const [list, setList] = useState<Comment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const load = () => api<{ comments: Comment[] }>(`projects/${encodeURIComponent(id)}/comments`).then((r) => { setList(r.comments); setFailed(false); }, () => setFailed(true));
  useEffect(() => { if (open) void load(); }, [id, open, me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setSaid(null);
    try {
      const { status } = await api<{ status: string }>(`projects/${encodeURIComponent(id)}/comments`, { method: 'POST', json: { note } });
      setNote('');
      setSaid({ ok: true, text: status === 'visible' ? 'Your comment is up.' : 'Thank you. A person looks at your first comment before others see it.' });
      await load();
    } catch (err) { setSaid({ ok: false, text: messageOf(err) }); }
    setBusy(false);
  };
  if (!open) return null;
  return (
    <section className="comments" aria-labelledby="comments">
      <h2 className="mid" id="comments">Comments</h2>
      {me ? (
        <form className="panel" onSubmit={(e) => void submit(e)}>
          <label>Say something to the builder<textarea required minLength={2} maxLength={500} rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <div className="actions"><button className="btn dark small" disabled={busy}>{busy ? 'Sending…' : 'Send comment'}</button><span className="hint">Be kind. No links.</span></div>
          {said && <p className={said.ok ? 'hint' : 'error'} role={said.ok ? 'status' : 'alert'}>{said.text}</p>}
        </form>
      ) : me === null && <div className="notice"><p>Reading is open to everyone. To write, sign in with one tap.</p><SignInButton back={`/project/${encodeURIComponent(id)}`} /></div>}
      {failed ? <p className="hint" role="status">The comments could not be loaded. Try again in a moment.</p>
        : list?.length === 0 ? <p className="hint">No comments yet.</p>
        : <ul className="comment-list">{list?.map((c) => <One key={c.id} c={c} gone={() => setList((l) => l!.filter((x) => x.id !== c.id))} />)}</ul>}
    </section>
  );
}
