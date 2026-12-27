import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type TouchEvent } from 'react';
import type { Project } from '../data/projects';
import { fileFacts } from '../lib/file';
import { setStill, useCalm, useStill } from '../lib/motion';
import { link } from '../lib/router';
import { Icon, ProjectImage } from './ui';

/** How long a card stays in front, in milliseconds. */
const PACE = 5000;

/**
 * Featured builds: a large card in front, its neighbours tilted at the sides.
 * The cards take turns by themselves. That waits while someone points at them,
 * uses the keyboard in them or cannot see them, and ends as soon as someone
 * picks a card, presses pause, or asks their device for less motion. Pause also
 * stops the other things on the page that move by themselves.
 */
export default function Carousel({ projects }: { projects: Project[] }) {
  const calm = useCalm();
  const [at, setAt] = useState(0);
  const still = useStill();
  const [picked, setPicked] = useState(false);
  const playing = !picked && !still;
  const [held, setHeld] = useState(false);
  const [away, setAway] = useState(true);
  const [startX, setStartX] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const n = projects.length;
  const auto = playing && !calm && n > 1;
  const running = auto && !held && !away;

  const pick = (i: number) => { setPicked(true); setAt((i + n) % n); };
  const place = (i: number) => {
    const d = (i - at + n) % n;
    return d === 0 ? 'front' : d === 1 ? 'right' : d === n - 1 ? 'left' : 'behind';
  };

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setAt((i) => (i + 1) % n), PACE);
    return () => clearTimeout(t);
  }, [running, at, n]);
  useEffect(() => {
    let onScreen = false;
    const update = () => setAway(!onScreen || document.hidden);
    const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; update(); }, { threshold: 0.35 });
    seen.observe(root.current!);
    document.addEventListener('visibilitychange', update);
    return () => { seen.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);
  // The keyboard stays on the card in front.
  useEffect(() => {
    const now = document.activeElement;
    if (now?.classList.contains('slide') && !now.classList.contains('front') && root.current!.contains(now)) root.current!.querySelector<HTMLElement>('.slide.front')?.focus({ preventScroll: true });
  }, [at]);

  return (
    <div ref={root} className={`carousel${auto ? ' auto' : ''}${running ? '' : ' waiting'}${playing ? '' : ' paused'}`} style={{ '--pace': `${PACE}ms` } as React.CSSProperties} role="group" aria-roledescription="carousel" aria-label="Featured projects"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHeld(true); }} onPointerLeave={() => setHeld(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setHeld(true); }} onBlur={() => setHeld(false)}
      onKeyDown={(e: KeyboardEvent) => { if (e.key === 'ArrowRight') pick(at + 1); if (e.key === 'ArrowLeft') pick(at - 1); }}
      onTouchStart={(e: TouchEvent) => setStartX(e.touches[0].clientX)}
      onTouchEnd={(e: TouchEvent) => { const dx = e.changedTouches[0].clientX - (startX ?? 0); if (startX !== null && Math.abs(dx) > 45) pick(at + (dx < 0 ? 1 : -1)); setStartX(null); }}>
      <div className="stage">
        {projects.map((p, i) => {
          const pos = place(i);
          const front = pos === 'front';
          const to = link(`project/${encodeURIComponent(p.id)}`);
          const f = fileFacts(p);
          // One kind of element for every position, so that a card can glide from one to the next.
          return (
            <a key={p.id} className={`slide ${pos}`} href={to.href} tabIndex={front ? undefined : -1} aria-hidden={front ? undefined : true} draggable={false}
              onClick={front ? to.onClick : (e: MouseEvent) => { e.preventDefault(); pick(i); }}>
              <ProjectImage p={p} sizes="(max-width: 700px) 92vw, 480px" />
              <span className="tag">{p.tag}</span>
              <span className="slide-text"><strong>{p.title}</strong><span>{p.story}</span>{f && <small>{f.kind} · {f.version} · {f.size}</small>}</span>
              <span className="round" aria-hidden="true"><Icon name="arrow" size={17} /></span>
            </a>
          );
        })}
      </div>
      <div className="carousel-nav">
        <button type="button" className="round solid" onClick={() => pick(at - 1)} aria-label="Previous project"><Icon name="back" size={17} /></button>
        <span className="dots">{projects.map((p, i) => <button key={p.id} type="button" className={i === at ? 'on' : ''} aria-label={`Show ${p.title}`} aria-current={i === at} onClick={() => pick(i)} />)}</span>
        <button type="button" className="round solid" onClick={() => pick(at + 1)} aria-label="Next project"><Icon name="arrow" size={17} /></button>
        {!calm && n > 1 && <button type="button" className="pace" onClick={() => { setPicked(false); setStill(playing); setHeld(false); }} aria-label={playing ? 'Pause the changing cards' : 'Let the cards change by themselves'}><Icon name={playing ? 'pause' : 'play'} size={15} /> <span aria-hidden="true">{playing ? 'Pause' : 'Play'}</span></button>}
      </div>
      <p className="sr-only" aria-live={auto ? 'off' : 'polite'}>{projects[at].title}</p>
    </div>
  );
}
