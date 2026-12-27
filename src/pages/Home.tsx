import { seedProjects, type Project } from '../data/projects';
import Carousel from '../components/Carousel';
import { artUrl, Eyebrow, Icon, Seen, Shot } from '../components/ui';
import { BRAND } from '../lib/brand';
import { lean, straighten } from '../lib/motion';
import { link } from '../lib/router';

const KINDS = [['Landmarks', 'pin'], ['Cities', 'cube'], ['Campuses', 'map'], ['Villages', 'heart'], ['Nature', 'spark']] as const;
const STEPS = [
  ['search', 'Search a real place', 'Your street, Central Park, the village you grew up in. See who built it, or that it is still open.'],
  ['cube', 'Claim it and build it', 'Build in your own Minecraft, at any scale and on your own. Then upload screenshots from the game with the world or a schematic.'],
  ['download', 'Download and walk in', 'Every build here comes with its world or schematic, so you can open it in your own Minecraft.'],
] as const;

const TAGLINE = BRAND.tagline.split(' ');
const [BEIJING, CAMPUS] = seedProjects;
/** Where a point stands on src/art/world.svg, in percent. Same bounds as tools/maps/draw.mjs. */
const north = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const onMap = (p: Project) => ({ left: `${(p.lng + 180) / 3.6}%`, top: `${(100 * (north(76) - north(p.lat))) / (north(76) - north(-56))}%` });

export default function Home({ projects }: { projects: Project[] }) {
  // Real builds take over the front row as soon as there are four of them.
  const real = projects.filter((p) => p.likes !== undefined).sort((a, b) => b.likes! - a.likes!).slice(0, 6);
  const featured = real.length >= 4 ? real : projects.filter((p) => p.credit);
  const countries = new Set(projects.map((p) => p.country)).size;
  return (
    <>
      <section className="hero" onPointerMove={lean} onPointerLeave={straighten}>
        <div className="grid-lines" aria-hidden="true" />
        <div className="wrap">
          <div className="hero-text">
            <Eyebrow>{BRAND.second}</Eyebrow>
            <h1 className="big-wordmark" aria-label={BRAND.name}>{BRAND.dark} <span>{BRAND.green}</span></h1>
            <p className="sub">{TAGLINE.slice(0, -1).join(' ')} <em>{TAGLINE.at(-1)}.</em></p>
            <p className="lede">The open map of real places built in Minecraft, by anyone and anywhere. See who built a place, download its world and walk in, or claim a spot that nobody has built yet.</p>
            <div className="actions">
              <a className="btn dark" {...link('projects')}>Explore projects <Icon name="arrow" /></a>
              <a className="btn light" {...link('upload')}><Icon name="upload" /> Upload your place</a>
            </div>
            <ul className="stats">
              <li><b>{projects.length}</b> builds</li><li><b>{countries}</b> countries</li><li className="open"><Icon name="spark" size={16} /> All free to download</li>
            </ul>
          </div>
          <div className="hero-art">
            <span className="sun" aria-hidden="true" />
            <span className="ground-shadow" aria-hidden="true" />
            <img src={artUrl('campus-1440.webp')} srcSet={`${artUrl('campus-720.webp')} 720w, ${artUrl('campus-1440.webp')} 1440w`} sizes="(max-width: 560px) 440px, 600px" width="1440" height="1120" className="island" fetchPriority="high" alt="Shenzhen Middle School built in Minecraft, seen from above: a running track, a tower, school buildings and trees" />
            <span className="pill top"><Icon name="pin" size={15} /> Pinned on the world map</span>
            <a className="pill bottom" {...link(`project/${CAMPUS.id}`)}><i /> <b>Shenzhen, China</b> <span>· Minecraft build</span></a>
          </div>
        </div>
      </section>

      <section className="wrap featured">
        <Eyebrow>Featured projects</Eyebrow>
        <h2>Places into <em>Worlds.</em></h2>
        <div className="head-row">
          <p className="lede">Screenshots from inside the game, with the world to download. Tap a card to step inside.</p>
          <a className="btn light" {...link('projects')}>View all projects <Icon name="arrow" /></a>
        </div>
        <Carousel projects={featured} />
      </section>

      <section className="wrap purpose">
        <svg width="0" height="0" aria-hidden="true"><clipPath id="wave" clipPathUnits="objectBoundingBox"><path d="M0,.12 C0,.03 .05,.0 .12,.03 C.22,.075 .28,.01 .38,.03 C.5,.055 .56,.13 .68,.11 C.8,.09 .86,.05 .93,.07 C.98,.085 1,.13 1,.2 L1,.86 C1,.95 .96,.985 .9,.975 C.8,.955 .74,.9 .62,.925 C.48,.955 .4,1.01 .28,.985 C.17,.96 .13,.985 .07,.965 C.02,.945 0,.9 0,.84 Z" /></clipPath></svg>
        <div className="wave"><Shot src={BEIJING.images![1]} sizes="(max-width: 900px) 100vw, 760px" alt="The gate of a Beijing campus, built in Minecraft and photographed inside the game" /></div>
        <Seen p={BEIJING} what="Campus gate, Beijing" />
        <div className="purpose-card">
          <Eyebrow>For builders</Eyebrow>
          <h2>Building with <em>Purpose.</em></h2>
          <p>Any builder, any real place, any scale. <b>{BRAND.name}</b> gives your build a home: its real spot on the map, its story, and your name on it.</p>
          <a className="text-link" {...link('join')}>Become a builder <Icon name="arrow" size={16} /></a>
        </div>
        <ul className="kinds">{KINDS.map(([label, icon]) => <li key={label}><i><Icon name={icon} size={18} /></i>{label}</li>)}</ul>
      </section>

      <section className="wrap how" id="how">
        <div className="how-top">
          <div>
            <Eyebrow>How it works</Eyebrow>
            <h2>From real place to <em>shared world.</em></h2>
            <p className="lede">{BRAND.slogan}</p>
            <a className="text-link" {...link('about')}>What {BRAND.name} is <Icon name="arrow" size={16} /></a>
          </div>
          <div className="orbit" aria-hidden="true">
            <span className="ring r1" /><span className="ring r2" />
            <img src={artUrl('globe.svg')} className="globe" alt="" loading="lazy" />
            {(['search', 'pin', 'upload', 'download'] as const).map((n, i) => <i key={n} className={`o${i}`}><Icon name={n} size={22} /></i>)}
          </div>
          <a className="map-card" {...link('map')}>
            <span className="flat" aria-hidden="true"><img src={artUrl('world.svg')} alt="" loading="lazy" />{projects.map((p) => <i key={p.id} style={onMap(p)} />)}</span>
            <span className="play"><Icon name="map" size={24} /></span>
            <span className="cap"><b>Open the world map</b><span>{projects.length} places</span></span>
          </a>
        </div>
        <ol className="steps">{STEPS.map(([icon, title, text]) => <li key={title}><Icon name={icon} size={24} /><h3>{title}</h3><p>{text}</p></li>)}</ol>
      </section>
    </>
  );
}
