import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { seedProjects, type Project } from '../data/projects';
import { api } from './api';
import { useMe } from './me';
import { go } from './router';
import { loadMyProjects, saveMyProjects } from './store';

type Shared = {
  /** Published places first, then those saved in this browser, then our examples. */
  projects: Project[];
  loading: boolean;
  /** The list could not be loaded; what is shown may be incomplete. */
  offline: boolean;
  reload: () => Promise<void>;
  saveLocal: (p: Project) => boolean;
  removeLocal: (id: string) => void;
  like: (p: Project) => Promise<void>;
};
const Context = createContext<Shared>(null!);
export const useProjects = () => useContext(Context);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const { me } = useMe();
  const [server, setServer] = useState<Project[]>([]);
  const [local, setLocal] = useState<Project[]>(loadMyProjects);
  const [state, setState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const reload = useCallback(async () => {
    try { setServer((await api<{ projects: Project[] }>('projects')).projects); setState('ready'); } catch { setState('offline'); }
  }, []);
  const who = me === undefined ? undefined : me?.id ?? null;
  useEffect(() => { if (who !== undefined) void reload(); }, [who, reload]);

  const value = useMemo<Shared>(() => ({
    projects: [...server, ...local, ...seedProjects],
    loading: state === 'loading',
    offline: state === 'offline',
    reload,
    saveLocal: (p) => { const next = [p, ...local]; if (!saveMyProjects(next)) return false; setLocal(next); return true; },
    removeLocal: (id) => { const next = local.filter((p) => p.id !== id); saveMyProjects(next); setLocal(next); },
    like: async (p) => {
      if (!me?.name) return go('join');
      const put = (liked: boolean, likes: number) => setServer((l) => l.map((x) => (x.id === p.id ? { ...x, liked, likes } : x)));
      const now = { liked: !p.liked, likes: (p.likes ?? 0) + (p.liked ? -1 : 1) };
      put(now.liked, now.likes);
      try { const r = await api<{ liked: boolean; likes: number }>(`projects/${p.id}/like`, { method: now.liked ? 'PUT' : 'DELETE' }); put(r.liked, r.likes); } catch { put(!!p.liked, p.likes ?? 0); }
    },
  }), [server, local, state, reload, me]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
/** Places that exist only as an example or in this browser cannot collect likes. */
export const isShared = (p: Project) => p.likes !== undefined;
