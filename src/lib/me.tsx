import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type Me } from './api';

type Session = {
  /** undefined while loading */
  me: Me | null | undefined;
  /** Whether accounts are open. While they are not, profiles and places stay in the browser. */
  open: boolean;
  setMe: (me: Me | null) => void;
  refresh: () => Promise<void>;
};
const Context = createContext<Session>({ me: undefined, open: false, setMe: () => {}, refresh: async () => {} });
export const useMe = () => useContext(Context);

export function MeProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const r = await api<{ user: Me | null; signIn: boolean }>('me');
      setOpen(r.signIn || !!r.user);
      setMe(r.user);
    } catch { setMe(null); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <Context.Provider value={useMemo(() => ({ me, open, setMe, refresh }), [me, open, refresh])}>{children}</Context.Provider>;
}
