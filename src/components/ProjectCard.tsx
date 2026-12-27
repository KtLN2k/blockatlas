import type { Project } from '../data/projects';
import { isShared, useProjects } from '../lib/projects';
import { link } from '../lib/router';
import { Icon, ProjectImage } from './ui';

export function LikeButton({ p }: { p: Project }) {
  const { like } = useProjects();
  if (!isShared(p)) return null;
  return <button type="button" className={`like${p.liked ? ' on' : ''}`} aria-pressed={!!p.liked} aria-label={`Like ${p.title}, ${p.likes} so far`} onClick={() => void like(p)}><Icon name="heart" />{p.likes || ''}</button>;
}

export function ProjectCard({ p }: { p: Project }) {
  const to = link(`project/${encodeURIComponent(p.id)}`);
  return (
    <article className="card">
      <div className="card-art">
        <a {...to} aria-label={`Open ${p.title}`}><ProjectImage p={p} sizes="(max-width: 700px) 92vw, 360px" /></a>
        <span className="tag">{p.tag}</span>
        {p.credit ? <span className="tag end">Open licence</span> : p.mine && <span className="tag end mine">Yours</span>}
      </div>
      <div className="card-body">
        <h3><a {...to}>{p.title}</a></h3>
        <p>{p.story}</p>
        <footer>
          <span className="where"><Icon name="pin" size={15} />{p.place}, {p.country}</span>
          {p.world?.url && <a className="has-world" href={p.world.url} download title={`Download for ${p.game}`} aria-label={`Download ${p.title} for ${p.game}`}><Icon name="download" size={18} /></a>}
          <LikeButton p={p} />
        </footer>
      </div>
    </article>
  );
}
