import { useEffect, useState } from 'react';
import type { Project } from '../data/projects';
import { ProjectCard } from '../components/ProjectCard';
import { Avatar, Icon } from '../components/ui';
import { api } from '../lib/api';
import { useMe } from '../lib/me';
import { link } from '../lib/router';
import type { Profile } from '../lib/store';

export default function BuilderPage({ name, profile, projects }: { name: string; profile: Profile | null; projects: Project[] }) {
  const { me: account } = useMe();
  const [found, setFound] = useState<{ name: string; bio: string; location: string; color: string } | null>(null);
  const credit = projects.find((p) => p.builder === name && p.credit)?.credit;
  useEffect(() => { if (!credit) api<{ builder: typeof found }>(`builders/${encodeURIComponent(name)}`).then((r) => setFound(r.builder), () => {}); }, [name, credit]);
  const local = !account && profile?.name === name ? profile : null;
  const me = account?.name === name || !!local;
  const info = found ?? local;
  const list = projects.filter((p) => p.builder === name);
  const about = credit ? `${credit.people}. They published this build under an open licence, and we added it here.` : info?.bio;
  return (
    <section className="wrap page">
      <a className="back" {...link('projects')}><Icon name="back" size={16} /> All projects</a>
      <div className="profile-head">
        <Avatar name={name} color={info?.color} size={84} />
        <div><h1>{name}</h1>{about && <p className="lede">{about}</p>}<p className="hint">{[info?.location, `${list.length} ${list.length === 1 ? 'place' : 'places'}`].filter(Boolean).join(' · ')}</p></div>
        {me && <a className="btn light" {...link('join')}>Edit profile</a>}
      </div>
      <h2 className="sr-only">Places</h2>
      {list.length ? <div className="cards">{list.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
        : <div className="empty"><h2>No places yet.</h2><p>{me ? 'Built a real place in Minecraft? Any size counts, from a house to a city.' : 'Builds appear here once they are published.'}</p>{me && <a className="btn dark" {...link('upload')}>Upload your first place <Icon name="arrow" /></a>}</div>}
    </section>
  );
}
