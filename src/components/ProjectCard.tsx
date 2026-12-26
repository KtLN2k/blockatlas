import type { Project } from '../data/projects';
import { link } from '../lib/router';
import { Icon, ProjectImage } from './ui';

export type LikeProps = { likes: string[]; onLike: (p: Project) => void };

export function LikeButton({ p, likes, onLike }: { p: Project } & LikeProps) {
  const on = likes.includes(p.id);
  return <button type="button" className={`like${on ? ' on' : ''}`} aria-pressed={on} aria-label={`Like ${p.title}`} onClick={() => onLike(p)}><Icon name="heart" /></button>;
}

export function ProjectCard({ p, ...like }: { p: Project } & LikeProps) {
  return (
    <article className="card">
      <a className="card-art" {...link(`project/${encodeURIComponent(p.id)}`)} aria-label={`Open ${p.title}`}>
        <ProjectImage p={p} sizes="(max-width: 700px) 92vw, 360px" />
        <span className="tag">{p.tag}</span>
        {p.demo && <span className="tag end">Example</span>}
        {p.mine && <span className="tag end mine">Yours</span>}
      </a>
      <div className="card-body">
        <h3><a {...link(`project/${encodeURIComponent(p.id)}`)}>{p.title}</a></h3>
        <p>{p.story}</p>
        <footer><span className="where"><Icon name="pin" size={15} />{p.place}, {p.country}</span><LikeButton p={p} {...like} /></footer>
      </div>
    </article>
  );
}
