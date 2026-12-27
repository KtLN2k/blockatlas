import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type Me } from './api';

type Session = {
  /** undefined while loading */
  me: Me | null | undefined;
  /** Whether accounts are open. While they are not, the site is a preview: drafts stay in the browser. */
  open: boolean;
  /** Our server did not answer, so we do not know. */
  failed: boolean;
  uploads: boolean;
  maxWorldMb: number;
  /** For moderators: how many uploads, reports and messages wait for them. */
  waiting: number;
  setMe: (me: Me | null) => void;
  refresh: () => Promise<void>;
};
const Context = createContext<Session>({ me: undefined, open: false, failed: false, uploads: false, maxWorldMb: 20, waiting: 0, setMe: () => {}, refresh: async () => {} });
export const useMe = () => useContext(Context);

// What the server said last time, so that returning visitors do not see the words change.
const KEY = 'atlas.open';
const remembered = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

export function MeProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [server, setServer] = useState(() => ({ open: remembered(), uploads: false, maxWorldMb: 20, waiting: 0 }));
  const refresh = useCallback(async () => {
    setFailed(false);
    try {
      const r = await api<{ user: Me | null; signIn: boolean; uploads: boolean; maxWorldMb: number; waiting?: number }>('me', { patience: 10_000 });
      const open = r.signIn || !!r.user;
      setServer({ open, uploads: r.uploads, maxWorldMb: r.maxWorldMb ?? 20, waiting: r.waiting ?? 0 });
      setMe(r.user);
      try { localStorage.setItem(KEY, open ? '1' : '0'); } catch { /* storage is off */ }
    } catch { setFailed(true); setMe(null); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <Context.Provider value={useMemo(() => ({ me, failed, ...server, setMe, refresh }), [me, failed, server, refresh])}>{children}</Context.Provider>;
}
/** Marks something that is planned but not open yet. Shows nothing once accounts are open. */
export const Soon = ({ children = 'Coming soon' }: { children?: string }) => (useMe().open ? null : <span className="soon">{children}</span>);
