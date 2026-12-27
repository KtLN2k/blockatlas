import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type Me } from './api';

type Session = {
  /** undefined while loading */
  me: Me | null | undefined;
  /** Whether accounts are open. While they are not, profiles and places stay in the browser. */
  open: boolean;
  uploads: boolean;
  maxWorldMb: number;
  /** For moderators: how many uploads, reports and messages wait for them. */
  waiting: number;
  setMe: (me: Me | null) => void;
  refresh: () => Promise<void>;
};
const Context = createContext<Session>({ me: undefined, open: false, uploads: false, maxWorldMb: 20, waiting: 0, setMe: () => {}, refresh: async () => {} });
export const useMe = () => useContext(Context);

export function MeProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [server, setServer] = useState({ open: false, uploads: false, maxWorldMb: 20, waiting: 0 });
  const refresh = useCallback(async () => {
    try {
      const r = await api<{ user: Me | null; signIn: boolean; uploads: boolean; maxWorldMb: number; waiting?: number }>('me');
      setServer({ open: r.signIn || !!r.user, uploads: r.uploads, maxWorldMb: r.maxWorldMb, waiting: r.waiting ?? 0 });
      setMe(r.user);
    } catch { setMe(null); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <Context.Provider value={useMemo(() => ({ me, ...server, setMe, refresh }), [me, server, refresh])}>{children}</Context.Provider>;
}
