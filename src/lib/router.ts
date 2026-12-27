import { useSyncExternalStore, type MouseEvent } from 'react';
import { placeFromQuery, type PlaceResult } from './geo';

export type Route =
  | { page: 'home' | 'projects' | 'map' | 'join' | 'privacy' | 'terms' | 'copyright' | 'credits' | 'about' | 'rules' | 'contact' | 'review' | 'missing' }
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
    if (head === 'projects' || head === 'map' || head === 'join' || head === 'privacy' || head === 'terms' || head === 'copyright' || head === 'credits' || head === 'about' || head === 'rules' || head === 'contact' || head === 'review') return { page: head };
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

export function go(path: string) {
  window.history.pushState(null, '', href(path));
  notify();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/** Props for a real link that also works without a page load. */
export const link = (path: string) => ({
  href: href(path),
  onClick: (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    go(path);
  },
});

export const useLocation = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => window.location.pathname + window.location.search);
