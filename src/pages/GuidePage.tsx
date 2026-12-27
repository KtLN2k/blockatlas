import type { ReactNode } from 'react';
import { seedProjects, type Project } from '../data/projects';
import { artUrl, Eyebrow, FAN, Icon, Shot } from '../components/ui';
import { fileFacts } from '../lib/file';
import { knownPlaces, onWorld } from '../lib/geo';
import { Soon, useMe } from '../lib/me';
import { link } from '../lib/router';

const [BEIJING, , SOFIA] = seedProjects;
const FACTS = fileFacts(BEIJING)!;
const Dot = ({ at, open }: { at: { lat: number; lng: number }; open?: boolean }) => <i className={open ? 'open' : ''} style={onWorld(at)} />;
const World = ({ children }: { children: ReactNode }) => <div className="scene-map"><div className="scene-world"><img src={artUrl('world.svg')} alt="" />{children}</div></div>;

type Step = { title: string; text: string; scene: ReactNode; soon?: boolean };

function visitors(projects: Project[]): Step[] {
  return [
    { title: 'Find a real place', text: 'Your street, Central Park, the village you grew up in. Any place in the world.',
      scene: <div className="scene-search"><span><Icon name="search" size={19} /> Central Park</span><ul><li><Icon name="pin" size={17} /><b>Central Park</b> New York</li></ul></div> },
    { title: 'See if it is built or still open', text: 'A dark pin is a build you can visit. An orange one is still waiting for somebody.',
      scene: <World>{knownPlaces.slice(0, 13).map((p) => <Dot key={p.name} at={p} open />)}{projects.map((p) => <Dot key={p.id} at={p} />)}</World> },
    { title: 'Open it in your own Minecraft', text: 'Download the world and walk around in it. Each build says what you need. No account, no cost.',
      scene: <div className="scene-photo"><Shot src={BEIJING.images![0]} sizes="(max-width: 760px) 92vw, 480px" alt="" /><span className="scene-chip"><Icon name="download" size={16} /> {FACTS.kind} · {FACTS.version} · {FACTS.size}</span></div> },
  ];
}
function builders(projects: Project[]): Step[] {
  return [
    { title: 'Pick a real place', text: 'Search it or put a pin on the map. If somebody built it already, yours is welcome too.',
      scene: <World>{projects.map((p) => <Dot key={p.id} at={p} />)}<Dot at={{ lat: 40.78, lng: -73.97 }} open /><span className="scene-flag" style={onWorld({ lat: 40.78, lng: -73.97 })}>Yours?</span></World> },
    { title: 'Build it in Minecraft', text: 'In your own game, Java or Bedrock. One house or a whole city, at any scale.',
      scene: <div className="scene-photo"><Shot src={SOFIA.images![0]} sizes="(max-width: 760px) 92vw, 480px" alt="" /><span className="scene-chip"><Icon name="cube" size={16} /> A real build by {SOFIA.builder}</span></div> },
    { title: 'Add pictures and the file', text: 'Five small steps. Drop in screenshots from the game and your world or schematic. The rest fills itself in.', soon: true,
      scene: <div className="scene-upload"><div>{BEIJING.images!.slice(1, 4).map((src) => <Shot key={src} src={src} sizes="150px" alt="" />)}</div><span><Icon name="cube" size={18} /><b>my-world.zip</b><Icon name="check" size={18} /></span><p><i className="on" /><i className="on" /><i className="on" /><i /><i /></p></div> },
    { title: 'A person checks, then it is on the map', text: 'We look at first uploads before others see them. If something needs changing, you hear what, and send it again.', soon: true,
      scene: <ul className="scene-checks">{['Pictures from the game', 'The right place', 'A file that opens'].map((t) => <li key={t}><Icon name="check" size={17} /> {t}</li>)}<li className="last"><Icon name="pin" size={18} /> <b>On the map, with your name</b></li></ul> },
  ];
}

/** The way from a real place to the map, once for visitors and once for builders. */
export default function GuidePage({ builders: forBuilders, projects }: { builders: boolean; projects: Project[] }) {
  const { open } = useMe();
  const steps = forBuilders ? builders(projects) : visitors(projects);
  return (
    <section className="wrap page guide">
      <Eyebrow>Guide</Eyebrow>
      <h1>How it <em>works.</em></h1>
      <p className="lede">People rebuild real places in Minecraft. Here is how you visit them, and how you add your own.</p>
      <nav className="paths" aria-label="What would you like to do?">
        <a className={forBuilders ? '' : 'on'} aria-current={forBuilders ? undefined : 'true'} {...link('guide', true)}><Icon name="search" size={18} /> <span><span className="wide">I want to </span>explore</span></a>
        <a className={forBuilders ? 'on' : ''} aria-current={forBuilders ? 'true' : undefined} {...link('guide?for=builders', true)}><Icon name="cube" size={18} /> <span><span className="wide">I want to </span>build</span></a>
      </nav>
      <ol className="guide-steps">
        {steps.map((s, i) => (
          <li key={s.title}>
            <div className="scene" aria-hidden="true">{s.scene}</div>
            <div className="guide-words"><span className="number" aria-hidden="true">{i + 1}</span><h2>{s.title}</h2>{s.soon && <Soon>Opens soon</Soon>}<p>{s.text}</p></div>
          </li>
        ))}
      </ol>
      <div className="guide-end">
        {forBuilders
          ? <><h2>{open ? 'Ready when you are.' : 'Want to try it?'}</h2><p>{open ? 'Your draft saves itself, so you can stop and come back.' : 'Uploads open soon. You can already go through the steps and prepare a draft. Nothing is sent.'}</p><a className="way-in" {...link('upload')}><Icon name="upload" size={20} /> {open ? 'Upload your place' : 'Try the five steps'} <i><Icon name="arrow" size={17} /></i></a><p className="hint"><a {...link('rules')}>What counts as a good upload</a></p></>
          : <><h2>Where would you like to go?</h2><p>Looking around is free and needs no account.</p><a className="way-in" {...link('projects?find=1')}><Icon name="search" size={20} /> Find a real place… <i><Icon name="arrow" size={17} /></i></a><p className="hint"><a {...link('guide?for=builders', true)}>Built something yourself? See how to add it</a></p></>}
        <p className="fan">{FAN}</p>
      </div>
    </section>
  );
}
