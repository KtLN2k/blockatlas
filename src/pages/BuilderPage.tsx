import { useEffect, useState } from 'react';
import type { Project } from '../data/projects';
import { ProjectCard } from '../components/ProjectCard';
import { Avatar, Icon } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { useMe } from '../lib/me';
import { link } from '../lib/router';
import type { Profile } from '../lib/store';

export default function BuilderPage({ name, profile, projects }: { name: string; profile: Profile | null; projects: Project[] }) {
  const { me: account } = useMe();
  const [found, setFound] = useState<{ name: string; bio: string; location: string; color: string; since: string; places: number; trusted: boolean; downloads: number; likes: number } | null>(null);
  const [theirs, setTheirs] = useState<Project[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'offline'>('loading');
  const credit = projects.find((p) => p.builder === name && p.credit)?.credit;
  useEffect(() => {
    if (credit) return setState('ready');
    api<{ builder: typeof found; projects: Project[] }>(`builders/${encodeURIComponent(name)}`).then((r) => { setFound(r.builder); setTheirs(r.projects); setState('ready'); }, (e) => setState(e instanceof ApiError && e.status === 404 ? 'missing' : 'offline'));
  }, [name, credit]);
  const local = !account && profile?.name === name ? profile : null;
  const me = (!!account?.name && account.name === (found?.name ?? name)) || !!local;
  const info = found ?? local;
  // The shared list holds the newest builds only, so the server adds the rest.
  const known = found?.name ?? name;
  const listed = projects.filter((p) => p.builder === known);
  const list = [...listed, ...theirs.filter((p) => !listed.some((x) => x.id === p.id))];
  const about = credit ? `${credit.people}. They published this build under an open licence, and we added it here.` : info?.bio;
  if (!info && !list.length && state !== 'ready') return state === 'loading'
    ? <section className="wrap page"><p className="hint" role="status">Opening the page…</p></section>
    : <section className="wrap page empty-page"><h1>{state === 'missing' ? 'No builder has that name.' : 'We can’t load this right now.'}</h1><p className="lede">{state === 'missing' ? 'The name may have changed, or the account was closed.' : 'Check your connection and try again.'}</p><a className="btn dark" {...link('projects')}>Browse projects</a></section>;
  return (
    <section className="wrap page">
      <a className="back" {...link('projects')}><Icon name="back" size={16} /> All projects</a>
      <div className="profile-head">
        <Avatar name={known} color={info?.color} size={84} />
        <div><h1>{known}</h1>{about && <p className="lede">{about}</p>}<p className="hint">{[info?.location, `${list.length} ${list.length === 1 ? 'place' : 'places'}`, found && `${found.downloads} ${found.downloads === 1 ? 'download' : 'downloads'}`, found && `${found.likes} ${found.likes === 1 ? 'like' : 'likes'}`, found && `here since ${found.since}`].filter(Boolean).join(' · ')}</p>{found?.trusted && <p className="trusted"><Icon name="check" size={16} /> Trusted builder</p>}</div>
        {me && <a className="btn light" {...link('join')}>Edit profile</a>}
      </div>
      <h2 className="sr-only">Places</h2>
      {list.length ? <div className="cards">{list.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
        : <div className="empty"><h2>No places yet.</h2><p>{me ? 'Built a real place in Minecraft? Any size counts, from a house to a city.' : 'Builds appear here once they are published.'}</p>{me && <a className="btn dark" {...link('upload')}>Upload your first place <Icon name="arrow" /></a>}</div>}
    </section>
  );
}
