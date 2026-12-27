import { useEffect, useSyncExternalStore, type PointerEvent, type RefObject } from 'react';

const query = window.matchMedia('(prefers-reduced-motion: reduce)');
/** True when the visitor asked their device for less motion. Nothing moves by itself then. */
export const useCalm = () => useSyncExternalStore((l) => { query.addEventListener('change', l); return () => query.removeEventListener('change', l); }, () => query.matches);

const PARTS = '.featured .head-row, .carousel, .purpose-card, .kinds li, .how-top > *, .steps li, .cards > .card, .prose section, .rows li, .open-plot, .still-open, .landscape .cta';

/**
 * Lets parts of the page rise into view as the visitor scrolls to them.
 * Everything is plainly visible until the first real scroll, and only parts
 * still below the screen are held back. So the page is complete without
 * scrolling: for search engines, printing, screenshots and slow devices.
 */
export function useReveal(location: string) {
  useEffect(() => {
    if (query.matches || !('IntersectionObserver' in window)) return;
    let armed = false;
    const clear = (el: HTMLElement) => { delete el.dataset.reveal; el.style.removeProperty('--turn'); };
    const seen = new IntersectionObserver((entries) => {
      // Parts that arrive together follow each other in a short wave.
      entries.filter((e) => e.isIntersecting).forEach(({ target }, turn) => {
        const el = target as HTMLElement;
        seen.unobserve(el);
        el.style.setProperty('--turn', String(Math.min(turn, 5)));
        el.dataset.reveal = 'rise';
        el.addEventListener('animationend', (e) => { if (e.target === el) clear(el); });
      });
      // Everything above the screen counts as seen, so a fast scroll leaves nothing hidden behind.
    }, { rootMargin: '1000000px 0px -40px 0px' });
    const arm = () => {
      if (armed || window.scrollY < 5) return;
      armed = true;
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

/** A soft entrance when moving from one page to the next. The first page simply appears. */
export function enterPage(main: RefObject<HTMLElement | null>) {
  if (!query.matches) main.current?.animate?.([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
}

/** The hero follows a mouse by a few pixels, near parts more than far ones. */
export function lean(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse' || query.matches) return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--px', ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
  e.currentTarget.style.setProperty('--py', ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
}
export const straighten = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.removeProperty('--px'); e.currentTarget.style.removeProperty('--py'); };
