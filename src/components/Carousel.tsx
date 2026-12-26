import { useState, type KeyboardEvent, type TouchEvent } from 'react';
import type { Project } from '../data/projects';
import { link } from '../lib/router';
import { Icon, ProjectImage } from './ui';

/** Featured builds: a large card in front, its neighbours tilted at the sides. */
export default function Carousel({ projects }: { projects: Project[] }) {
  const [at, setAt] = useState(0);
  const [startX, setStartX] = useState<number | null>(null);
  const n = projects.length;
  const move = (by: number) => setAt((i) => (i + by + n) % n);
  const place = (i: number) => {
    const d = (i - at + n) % n;
    return d === 0 ? 'front' : d === 1 ? 'right' : d === n - 1 ? 'left' : 'behind';
  };
  return (
    <div className="carousel" role="group" aria-roledescription="carousel" aria-label="Featured projects"
      onKeyDown={(e: KeyboardEvent) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}
      onTouchStart={(e: TouchEvent) => setStartX(e.touches[0].clientX)}
      onTouchEnd={(e: TouchEvent) => { const dx = e.changedTouches[0].clientX - (startX ?? 0); if (startX !== null && Math.abs(dx) > 45) move(dx < 0 ? 1 : -1); setStartX(null); }}>
      <div className="stage">
        {projects.map((p, i) => {
          const pos = place(i);
          const front = pos === 'front';
          const inner = (
            <>
              <ProjectImage p={p} sizes="(max-width: 700px) 78vw, 480px" />
              <span className="tag">{p.tag}</span>
              <span className="slide-text"><strong>{p.title}</strong><span>{p.story}</span></span>
              <span className="round" aria-hidden="true"><Icon name="arrow" size={17} /></span>
            </>
          );
          return front
            ? <a key={p.id} className="slide front" {...link(`project/${p.id}`)} aria-label={`Open ${p.title}`}>{inner}</a>
            : <button key={p.id} type="button" className={`slide ${pos}`} tabIndex={-1} aria-hidden="true" onClick={() => setAt(i)}>{inner}</button>;
        })}
      </div>
      <div className="carousel-nav">
        <button type="button" className="round solid" onClick={() => move(-1)} aria-label="Previous project"><Icon name="back" size={17} /></button>
        <span className="dots">{projects.map((p, i) => <button key={p.id} type="button" className={i === at ? 'on' : ''} aria-label={`Show ${p.title}`} aria-current={i === at} onClick={() => setAt(i)} />)}</span>
        <button type="button" className="round solid" onClick={() => move(1)} aria-label="Next project"><Icon name="arrow" size={17} /></button>
      </div>
      <p className="sr-only" aria-live="polite">{projects[at].title}</p>
    </div>
  );
}
