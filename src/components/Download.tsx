import type { Project } from '../data/projects';
import { fileFacts } from '../lib/file';
import { Icon } from './ui';

/** The small download button on a card. The kind and size stand on it, so nobody clicks blindly. */
export function CardDownload({ p }: { p: Project }) {
  const f = fileFacts(p);
  if (!f || !p.world?.url) return null;
  return <a className="has-world" href={p.world.url} download ><Icon name="download" size={17} /> <span>Download {f.kind.toLowerCase()} <small>{f.size}</small></span><span className="sr-only"> of {p.title}, {f.version}</span></a>;
}
/** One line for cards: what it is, which version, and the licence. */
export function FileLine({ p }: { p: Project }) {
  const f = fileFacts(p);
  if (!f) return null;
  return <p className="file-line">{f.kind} · {f.version}{f.kind === 'Schematic' && ' · needs a paste tool'}{p.credit && ` · ${p.credit.licence}`}</p>;
}
