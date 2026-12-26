import type { Project } from '../data/projects';
import Carousel from '../components/Carousel';
import { Art, artUrl, Eyebrow, Icon } from '../components/ui';
import { BRAND } from '../lib/brand';
import { link } from '../lib/router';

const KINDS = [['Landmarks', 'pin'], ['Cities', 'cube'], ['Villages', 'heart'], ['Harbors', 'map'], ['Nature', 'spark']] as const;
const STEPS = [
  ['search', 'Search a real place', 'Your street, Central Park, the village you grew up in. See if it is built or still open.'],
  ['cube', 'Build it and pin it', 'Recreate it in your voxel game, add screenshots and its story, and pin it where it really stands.'],
  ['download', 'Explore and download', 'Visit other builders’ places and download the worlds they share.'],
] as const;

export default function Home({ projects }: { projects: Project[] }) {
  // Real builds take over the front row as soon as there are four of them.
  const real = projects.filter((p) => p.likes !== undefined).sort((a, b) => b.likes! - a.likes!).slice(0, 6);
  const featured = real.length >= 4 ? real : projects.filter((p) => p.demo);
  const countries = new Set(projects.map((p) => p.country)).size;
  return (
    <>
      <section className="hero">
        <div className="grid-lines" aria-hidden="true" />
        <div className="wrap">
          <div className="hero-text">
            <Eyebrow>The world, rebuilt in blocks</Eyebrow>
            <h1 className="big-wordmark" aria-label={BRAND.name}>{BRAND.dark}<span>{BRAND.green}</span></h1>
            <p className="sub">Build the world <em>together.</em></p>
            <p className="lede">People rebuild real places — their street, their city, the port they grew up on — block by block. Upload yours, pin it on the world map, and watch one shared world grow.</p>
            <div className="actions">
              <a className="btn dark" {...link('projects')}>Explore projects <Icon name="arrow" /></a>
              <a className="btn light" {...link('upload')}><Icon name="upload" /> Upload your place</a>
            </div>
            <ul className="stats">
              <li><b>{projects.length}</b> projects</li><li><b>{countries}</b> countries</li><li className="open"><Icon name="spark" size={16} /> Open for uploads</li>
            </ul>
          </div>
          <div className="hero-art">
            <span className="sun" aria-hidden="true" />
            <span className="ground-shadow" aria-hidden="true" />
            <Art name="island" small={720} large={1440} sizes="(max-width: 900px) 92vw, 540px" className="island" eager alt="A floating voxel island with a wooden cabin, trees and a waterfall" />
            <span className="pill top"><Icon name="pin" size={15} /> Pinned on the world map</span>
            <a className="pill bottom" {...link('project/hallstatt')}><i /> <b>Hallstatt, Austria</b> <span>· featured build</span></a>
          </div>
        </div>
      </section>

      <section className="wrap featured">
        <Eyebrow>Featured projects</Eyebrow>
        <h2>Places into <em>Worlds.</em></h2>
        <div className="head-row">
          <p className="lede">Featured concept builds open the atlas — then yours. Tap a card to step inside.</p>
          <a className="btn light" {...link('projects')}>View all projects <Icon name="arrow" /></a>
        </div>
        <Carousel projects={featured} />
      </section>

      <section className="wrap purpose">
        <svg width="0" height="0" aria-hidden="true"><clipPath id="wave" clipPathUnits="objectBoundingBox"><path d="M0,.12 C0,.03 .05,.0 .12,.03 C.22,.075 .28,.01 .38,.03 C.5,.055 .56,.13 .68,.11 C.8,.09 .86,.05 .93,.07 C.98,.085 1,.13 1,.2 L1,.86 C1,.95 .96,.985 .9,.975 C.8,.955 .74,.9 .62,.925 C.48,.955 .4,1.01 .28,.985 C.17,.96 .13,.985 .07,.965 C.02,.945 0,.9 0,.84 Z" /></clipPath></svg>
        <div className="wave"><Art name="maker" small={700} large={1400} sizes="(max-width: 900px) 100vw, 720px" alt="A voxel mapmaker in a yellow raincoat at her workbench, with a heron, in front of a castle" /></div>
        <div className="purpose-card">
          <Eyebrow>For builders</Eyebrow>
          <h2>Building with <em>Purpose.</em></h2>
          <p>Every place has someone who knows it best. <b>{BRAND.name}</b> gives your build a home: its real spot on the map, its story, and your name on it.</p>
          <a className="text-link" {...link('join')}>Become a builder <Icon name="arrow" size={16} /></a>
        </div>
        <ul className="kinds">{KINDS.map(([label, icon]) => <li key={label}><i><Icon name={icon} size={18} /></i>{label}</li>)}</ul>
      </section>

      <section className="wrap how" id="how">
        <div className="how-top">
          <div>
            <Eyebrow>How it works</Eyebrow>
            <h2>From real place to <em>shared world.</em></h2>
            <p className="lede">Three steps from a spot on the map to a place anyone can visit.</p>
            <a className="text-link" {...link('map')}>Find a place <Icon name="arrow" size={16} /></a>
          </div>
          <div className="orbit" aria-hidden="true">
            <span className="ring r1" /><span className="ring r2" />
            <Art name="globe" small={450} large={900} sizes="260px" className="globe" />
            {(['search', 'pin', 'upload', 'download'] as const).map((n, i) => <i key={n} className={`o${i}`}><Icon name={n} size={22} /></i>)}
          </div>
          <a className="map-card" {...link('map')} style={{ backgroundImage: `url(${artUrl('worldmap')})` }}>
            <span className="play"><Icon name="map" size={24} /></span>
            <span className="cap"><b>Open the world map</b><span>{projects.length} places</span></span>
          </a>
        </div>
        <ol className="steps">{STEPS.map(([icon, title, text]) => <li key={title}><Icon name={icon} size={24} /><h3>{title}</h3><p>{text}</p></li>)}</ol>
      </section>
    </>
  );
}
