import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { BRAND } from './lib/brand';
import { go, link, parse, useLocation, type Route } from './lib/router';
import { useProjects } from './lib/projects';
import { loadProfile } from './lib/store';
import type { PlaceResult } from './lib/geo';
import { artUrl, Icon, Wordmark } from './components/ui';
import PageLoading from './components/Loading';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import { countPage } from './lib/pulse';
import { useReveal } from './lib/motion';
import Home from './pages/Home';
import Projects from './pages/Projects';
import MapPage from './pages/MapPage';
import PlacePage from './pages/PlacePage';
import ProjectPage from './pages/ProjectPage';
import { MyClaims } from './components/Claims';
import MyPlaces from './components/MyPlaces';
import { useMe } from './lib/me';

// Pages that fewer visitors open are loaded when they are needed.
const UploadPage = lazy(() => import('./pages/UploadPage'));
const JoinPage = lazy(() => import('./pages/JoinPage'));
const ReviewPage = lazy(() => import('./pages/ReviewPage'));
const BuilderPage = lazy(() => import('./pages/BuilderPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const GuidePage = lazy(() => import('./pages/GuidePage'));
const Legal = lazy(() => import('./pages/Legal'));

const NAV = [['home', '', 'Home'], ['projects', 'projects', 'Projects'], ['map', 'map', 'Map'], ['upload', 'upload', 'Upload'], ['join', 'join', 'Join']] as const;

function Header({ page, name, waiting }: { page: Route['page']; name: string | null; waiting: number }) {
  const { open } = useMe();
  const [menu, setMenu] = useState(false);
  const location = useLocation();
  const box = useRef<HTMLElement>(null);
  useEffect(() => setMenu(false), [location]);
  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); box.current?.querySelector<HTMLElement>('.menu-button')?.focus(); } };
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', away);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away); };
  }, [menu]);
  return (
    <header className="site-header" ref={box}>
      <div className="wrap">
        <a className="logo" {...link('')}>
          <img src={artUrl('logo.svg')} alt="" width="36" height="36" />
          <span><Wordmark /><small>{BRAND.tagline}</small></span>
        </a>
        <button type="button" className="menu-button" aria-expanded={menu} aria-controls="main-menu" onClick={() => setMenu(!menu)}><Icon name={menu ? 'close' : 'menu'} size={20} /> Menu</button>
        <nav id="main-menu" aria-label="Main" className={menu ? 'shown' : ''}>
          {NAV.map(([id, path, label]) => <a key={id} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} {...link(path)} onClick={(e) => { setMenu(false); link(path).onClick(e); }}>{id === 'join' && name ? 'Me' : label}{(id === 'upload' || id === 'join') && !open && <small className="nav-soon"> soon</small>}{id === 'join' && waiting > 0 && <b className="count">{waiting}<span className="sr-only"> waiting for review</span></b>}</a>)}
          <a className={`nav-more${page === 'guide' ? ' active' : ''}`} aria-current={page === 'guide' ? 'page' : undefined} {...link('guide')} onClick={(e) => { setMenu(false); link('guide').onClick(e); }}>How it works</a>
        </nav>
        {open ? <a className="btn dark small header-cta" {...link('upload')}>Upload a build <Icon name="arrow" size={16} /></a> : page === 'map' ? <a className="btn dark small header-cta" {...link('projects')}>See the builds <Icon name="arrow" size={16} /></a>
          : <a className="btn dark small header-cta" {...link('map')}>Open the map <Icon name="arrow" size={16} /></a>}
      </div>
    </header>
  );
}

export default function App() {
  const location = useLocation();
  const route = useMemo(() => { const url = new URL(location, window.location.origin); return parse(url.pathname, url.search); }, [location]);
  const { me, waiting } = useMe();
  const { projects, loading, offline, reload } = useProjects();
  const [profile] = useState(loadProfile);
  const [claim, setClaim] = useState<PlaceResult | null>(null);

  useEffect(() => {
    const p = route.page === 'project' ? projects.find((x) => x.id === route.id) : undefined;
    const title = { home: BRAND.tagline, projects: 'Projects', map: 'World map', upload: 'Upload', join: 'Join', privacy: 'Privacy', terms: 'Terms', copyright: 'Copyright', credits: 'Credits', about: 'About', rules: 'Upload rules', guide: 'How it works', contact: 'Contact', review: 'Review', missing: 'Page not found', project: p?.title ?? 'Project', builder: route.page === 'builder' ? route.name : '', place: route.page === 'place' ? route.place.name : '' }[route.page];
    document.title = route.page === 'home' ? `${BRAND.name}: ${title}` : `${title} · ${BRAND.name}`;
  }, [route, projects]);

  // After following a link, screen readers and the keyboard continue at the new page.
  // A filter on the same page is not a new page.
  const path = route.page === 'place' ? location : location.split('?')[0];
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    countPage(route.page);
    if (first.current) first.current = false;
    else if (!(route.page === 'projects' && route.find)) main.current?.focus({ preventScroll: true }); // there the search field takes the focus
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps

  useReveal(location);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header page={route.page} name={me?.name ?? null} waiting={waiting} />
      <main id="main" ref={main} tabIndex={-1}>
        <ErrorBoundary key={route.page === 'place' ? location : location.split('?')[0]}><Suspense fallback={<PageLoading page={route.page} />}>
        {route.page === 'home' && <Home projects={projects} />}
        {route.page === 'projects' && <Projects projects={projects} loading={loading} offline={offline} kind={route.kind} find={route.find} />}
        {route.page === 'map' && <MapPage projects={projects} loading={loading} offline={offline} />}
        {route.page === 'place' && <PlacePage place={route.place} projects={projects} loading={loading} offline={offline} onClaim={(p) => { setClaim(p); go('upload'); }} />}
        {route.page === 'project' && <ProjectPage key={route.id} id={route.id} />}
        {route.page === 'builder' && <BuilderPage name={route.name} profile={profile} projects={projects} />}
        {route.page === 'upload' && (
          <UploadPage key={route.edit ?? 'new'} edit={route.edit} claim={claim} onPublished={() => { setClaim(null); void reload(); }} />
        )}
        {route.page === 'join' && <JoinPage><><MyClaims /><MyPlaces /></></JoinPage>}
        {route.page === 'review' && <ReviewPage />}
        {route.page === 'guide' && <GuidePage builders={route.builders} projects={projects} />}
        {route.page === 'contact' && <ContactPage about={route.about} />}
        {(route.page === 'privacy' || route.page === 'terms' || route.page === 'copyright' || route.page === 'credits' || route.page === 'about' || route.page === 'rules') && <Legal page={route.page} />}
        {route.page === 'missing' && (
          <section className="wrap page empty-page"><meta name="robots" content="noindex" /><h1>This page is still an empty plot.</h1><p className="lede">The link may be old or mistyped.</p><a className="btn dark" {...link('')}>Back to the home page</a></section>
        )}
        </Suspense></ErrorBoundary>
      </main>
      <Footer />
    </>
  );
}
