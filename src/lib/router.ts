import { useSyncExternalStore, type MouseEvent } from 'react';
import { placeFromQuery, type PlaceResult } from './geo';

export type Route =
  | { page: 'home' | 'map' | 'join' | 'privacy' | 'terms' | 'copyright' | 'credits' | 'about' | 'rules' | 'review' | 'missing' }
  | { page: 'projects'; kind: string | null; find: boolean }
  | { page: 'guide'; builders: boolean }
  | { page: 'contact'; about: string | null }
  | { page: 'upload'; edit: string | null }
  | { page: 'project'; id: string }
  | { page: 'builder'; name: string }
  | { page: 'place'; place: PlaceResult };

export const href = (path: string) => `/${path}`;

const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return ''; } };

export function parse(pathname: string, search = ''): Route {
  const [head = '', tail = '', ...more] = pathname.replace(/^\/|\/$/g, '').split('/');
  if (more.length) return { page: 'missing' };
  const id = decode(tail);
  if (!tail) {
    if (head === '') return { page: 'home' };
    if (head === 'map' || head === 'join' || head === 'privacy' || head === 'terms' || head === 'copyright' || head === 'credits' || head === 'about' || head === 'rules' || head === 'review') return { page: head };
    if (head === 'projects') { const q = new URLSearchParams(search); return { page: 'projects', kind: q.get('kind'), find: q.has('find') }; }
    if (head === 'guide') return { page: 'guide', builders: new URLSearchParams(search).get('for') === 'builders' };
    if (head === 'contact') return { page: 'contact', about: new URLSearchParams(search).get('about') };
    if (head === 'upload') return { page: 'upload', edit: new URLSearchParams(search).get('edit') };
    if (head === 'place') {
      const place = placeFromQuery(search.replace(/^\?/, ''));
      return place ? { page: 'place', place } : { page: 'missing' };
    }
  } else if (id) {
    if (head === 'project') return { page: 'project', id };
    if (head === 'builder') return { page: 'builder', name: id };
  }
  return { page: 'missing' };
}

/** Links from the first version looked like /#/projects. Keep them working. */
export function upgradeOldLink() {
  const old = window.location.hash.match(/^#\/(.*)$/);
  if (!old) return;
  const path = old[1].startsWith('place/') ? `place?${old[1].slice(6)}` : old[1];
  window.history.replaceState(null, '', href(path));
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
window.addEventListener('popstate', notify);

/** Opens another page. `stay` keeps the scroll position, for filters on the same page. */
export function go(path: string, stay = false) {
  window.history[stay ? 'replaceState' : 'pushState'](null, '', href(path));
  notify();
  if (!stay) window.scrollTo({ top: 0, behavior: 'instant' });
}

/** Props for a real link that also works without a page load. */
export const link = (path: string, stay = false) => ({
  href: href(path),
  onClick: (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    go(path, stay);
  },
});

export const useLocation = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => window.location.pathname + window.location.search);
