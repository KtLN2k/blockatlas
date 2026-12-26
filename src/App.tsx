import { useEffect, useMemo, useState } from 'react';
import { seedProjects, type Project } from './data/projects';
import { BRAND } from './lib/brand';
import { go, link, parse, useLocation, type Route } from './lib/router';
import { loadLikes, loadMyProjects, loadProfile, saveLikes, saveMyProjects, saveProfile } from './lib/store';
import type { PlaceResult } from './lib/geo';
import { artUrl, Icon, Wordmark } from './components/ui';
import Footer from './components/Footer';
import Home from './pages/Home';
import Projects from './pages/Projects';
import MapPage from './pages/MapPage';
import PlacePage from './pages/PlacePage';
import ProjectPage from './pages/ProjectPage';
import BuilderPage from './pages/BuilderPage';
import UploadPage from './pages/UploadPage';
import JoinPage from './pages/JoinPage';
import MyPlaces from './components/MyPlaces';
import ReviewPage from './pages/ReviewPage';
import { Privacy, Terms } from './pages/Legal';
import { useMe } from './lib/me';

const NAV = [['home', '', 'Home'], ['projects', 'projects', 'Projects'], ['map', 'map', 'Map'], ['upload', 'upload', 'Upload'], ['join', 'join', 'Join']] as const;

function Header({ page, name }: { page: Route['page']; name: string | null }) {
  return (
    <header className="site-header">
      <div className="wrap">
        <a className="logo" {...link('')} aria-label={`${BRAND.name} home`}>
          <img src={artUrl('logo')} alt="" width="36" height="36" />
          <span><Wordmark /><small>{BRAND.tagline}</small></span>
        </a>
        <nav aria-label="Main">
          {NAV.map(([id, path, label]) => <a key={id} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} {...link(path)}>{id === 'join' && name ? 'Me' : label}</a>)}
        </nav>
        <a className="btn dark small header-cta" {...link('upload')}>Upload a build <Icon name="arrow" size={16} /></a>
      </div>
    </header>
  );
}

export default function App() {
  const location = useLocation();
  const route = useMemo(() => { const url = new URL(location, window.location.origin); return parse(url.pathname, url.search); }, [location]);
  const { me } = useMe();
  const [mine, setMine] = useState<Project[]>(loadMyProjects);
  const [profile, setProfile] = useState(loadProfile);
  const [likes, setLikes] = useState<string[]>(loadLikes);
  const [claim, setClaim] = useState<PlaceResult | null>(null);

  const projects = useMemo(() => [...mine, ...seedProjects], [mine]);
  const like = {
    likes,
    onLike: (p: Project) => { const next = likes.includes(p.id) ? likes.filter((id) => id !== p.id) : [...likes, p.id]; setLikes(next); saveLikes(next); },
  };

  useEffect(() => {
    const p = route.page === 'project' ? projects.find((x) => x.id === route.id) : undefined;
    const title = { home: BRAND.tagline, projects: 'Projects', map: 'World map', upload: 'Upload', join: 'Join', privacy: 'Privacy', terms: 'Terms', review: 'Review', missing: 'Page not found', project: p?.title ?? 'Project', builder: route.page === 'builder' ? route.name : '', place: route.page === 'place' ? route.place.name : '' }[route.page];
    document.title = route.page === 'home' ? `${BRAND.name}: ${title}` : `${title} · ${BRAND.name}`;
  }, [route, projects]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header page={route.page} name={me?.name ?? null} />
      <main id="main">
        {route.page === 'home' && <Home projects={projects} />}
        {route.page === 'projects' && <Projects projects={projects} {...like} />}
        {route.page === 'map' && <MapPage projects={projects} />}
        {route.page === 'place' && <PlacePage place={route.place} projects={projects} onClaim={(p) => { setClaim(p); go('upload'); }} {...like} />}
        {route.page === 'project' && <ProjectPage key={route.id} id={route.id} projects={projects} {...like} />}
        {route.page === 'builder' && <BuilderPage name={route.name} profile={profile} projects={projects} {...like} />}
        {route.page === 'upload' && (
          <UploadPage profile={profile} claim={claim} onPublished={() => setClaim(null)} onLocal={(p) => {
            const next = [p, ...mine];
            if (!saveMyProjects(next)) return 'This browser has no room left. Remove a screenshot and try again.';
            setMine(next);
            setClaim(null);
            go(`project/${p.id}`);
            return '';
          }} />
        )}
        {route.page === 'join' && <JoinPage profile={profile} count={mine.length} onSave={(p) => { setProfile(p); saveProfile(p); }}><MyPlaces /></JoinPage>}
        {route.page === 'review' && <ReviewPage />}
        {route.page === 'privacy' && <Privacy />}
        {route.page === 'terms' && <Terms />}
        {route.page === 'missing' && (
          <section className="wrap page empty-page"><h1>This page is still an empty plot.</h1><p className="lede">The link may be old or mistyped.</p><a className="btn dark" {...link('')}>Back to the home page</a></section>
        )}
      </main>
      <Footer />
    </>
  );
}
