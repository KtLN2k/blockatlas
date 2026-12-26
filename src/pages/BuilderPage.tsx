import type { Project } from '../data/projects';
import { ProjectCard, type LikeProps } from '../components/ProjectCard';
import { Avatar, Icon } from '../components/ui';
import { BRAND } from '../lib/brand';
import { link } from '../lib/router';
import type { Profile } from '../lib/store';

export default function BuilderPage({ name, profile, projects, ...like }: { name: string; profile: Profile | null; projects: Project[] } & LikeProps) {
  const me = profile?.name === name;
  const list = projects.filter((p) => p.builder === name);
  const about = me ? profile.bio : name === BRAND.name ? 'Example builds that show how the atlas works.' : '';
  return (
    <section className="wrap page">
      <a className="back" {...link('projects')}><Icon name="back" size={16} /> All projects</a>
      <div className="profile-head">
        <Avatar name={name} color={me ? profile.color : undefined} size={84} />
        <div><h1>{name}</h1>{about && <p className="lede">{about}</p>}<p className="hint">{[me && profile.location, `${list.length} ${list.length === 1 ? 'place' : 'places'}`].filter(Boolean).join(' · ')}</p></div>
        {me && <a className="btn light" {...link('join')}>Edit profile</a>}
      </div>
      {list.length ? <div className="cards">{list.map((p) => <ProjectCard key={p.id} p={p} {...like} />)}</div>
        : <div className="empty"><h2>No places yet.</h2><p>Every builder starts with one.</p>{me && <a className="btn dark" {...link('upload')}>Upload your first place <Icon name="arrow" /></a>}</div>}
    </section>
  );
}
