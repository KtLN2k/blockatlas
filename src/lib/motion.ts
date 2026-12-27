import { useEffect, useSyncExternalStore, type PointerEvent } from 'react';

const query = window.matchMedia('(prefers-reduced-motion: reduce)');
/** True when the visitor asked their device for less motion. Nothing moves by itself then. */
export const useCalm = () => useSyncExternalStore((l) => { query.addEventListener('change', l); return () => query.removeEventListener('change', l); }, () => query.matches);

// The pause button stops everything that moves by itself: the cards, the floating build and the globe.
const KEY = 'atlas.still';
let still = (() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } })();
const listeners = new Set<() => void>();
const show = () => document.documentElement.classList.toggle('still', still);
show();
export function setStill(next: boolean) {
  still = next;
  try { sessionStorage.setItem(KEY, next ? '1' : '0'); } catch { /* storage is off */ }
  show();
  listeners.forEach((l) => l());
}
export const useStill = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => still);

// Only solid cards move. Text never fades: it is there in full from the first moment.
const PARTS = '.scene, .purpose-card, .steps li, .cards > .card:not(.ghost), .map-card';
const seenPages = new Set<string>();

/**
 * Lets cards rise into place the first time a page is scrolled in this visit.
 * They are plainly visible until then and never lose more than a little of
 * their strength, so the page is complete for search engines, printing,
 * screenshots and slow devices.
 */
export function useReveal(location: string) {
  useEffect(() => {
    const page = location.split('?')[0];
    if (query.matches || seenPages.has(page) || !('IntersectionObserver' in window)) return;
    let armed = false;
    const clear = (el: HTMLElement) => { delete el.dataset.reveal; el.style.removeProperty('--turn'); };
    const seen = new IntersectionObserver((entries) => {
      // Parts that arrive together follow each other in a short wave.
      entries.filter((e) => e.isIntersecting).forEach(({ target }, turn) => {
        const el = target as HTMLElement;
        seen.unobserve(el);
        el.style.setProperty('--turn', String(Math.min(turn, 3)));
        el.dataset.reveal = 'rise';
        el.addEventListener('animationend', (e) => { if (e.target === el) clear(el); });
      });
      // Everything above the screen counts as seen, so a fast scroll leaves nothing hidden behind.
    }, { rootMargin: '1000000px 0px -20px 0px' });
    const arm = () => {
      if (armed || window.scrollY < 5) return;
      armed = true;
      seenPages.add(page);
      document.querySelectorAll<HTMLElement>(PARTS).forEach((el) => {
        if (el.getBoundingClientRect().top > window.innerHeight) { el.dataset.reveal = 'wait'; seen.observe(el); }
      });
    };
    const showAll = () => { seen.disconnect(); document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(clear); };
    window.addEventListener('scroll', arm, { passive: true });
    window.addEventListener('beforeprint', showAll);
    return () => { window.removeEventListener('scroll', arm); window.removeEventListener('beforeprint', showAll); showAll(); };
  }, [location]);
}

/** The hero follows a mouse by a few pixels, near parts more than far ones. */
export function lean(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse' || query.matches || still) return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--px', ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
  e.currentTarget.style.setProperty('--py', ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
}
export const straighten = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.removeProperty('--px'); e.currentTarget.style.removeProperty('--py'); };
