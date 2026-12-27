import type { FileFacts } from '../lib/file';
import { Icon } from './ui';

export type Preview = { title: string; where: string; tag: string; story: string; cover?: string; pictures: number; file: FileFacts | null };

/** The card that visitors will see, filled in as the builder goes along. Empty parts say what comes there. */
export default function PreviewCard({ p }: { p: Preview }) {
  return (
    <article className="card preview-card" aria-label="How your build will look">
      <div className="card-art">
        {p.cover ? <img key={p.cover} src={p.cover} alt="Your first picture" /> : <span className="no-image"><Icon name="cube" size={40} /><small>Your picture</small></span>}
        <span className="tag">{p.tag}</span>
        {p.pictures > 1 && <span className="tag end">{p.pictures} pictures</span>}
      </div>
      <div className="card-body">
        <p className={`card-title${p.title ? '' : ' empty-line'}`}>{p.title || 'Its name'}</p>
        <p className={`where${p.where ? '' : ' empty-line'}`}><Icon name="pin" size={15} />{p.where || 'Its real place'}</p>
        {p.story && <p>{p.story}</p>}
        <p className={`file-line${p.file ? '' : ' empty-line'}`}>{p.file ? `${p.file.kind} · ${p.file.version} · ${p.file.size}` : 'World or schematic'}</p>
      </div>
    </article>
  );
}
