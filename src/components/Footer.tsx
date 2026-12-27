import { useMe } from '../lib/me';
import { link } from '../lib/router';
import { seedProjects } from '../data/projects';
import { DISCLAIMER, Eyebrow, Icon, INDEPENDENT, Seen, Shot, Wordmark } from './ui';

const BEIJING = seedProjects[0];

export default function Footer() {
  const { open } = useMe();
  return (
    <footer className="site-footer">
      <div className="landscape">
        <Shot src={BEIJING.images![2]} sizes="(max-width: 700px) 200vw, 100vw" alt="" className="land" />
        <div className="cta">
          <Eyebrow>Let’s build the world together</Eyebrow>
          <h2>Have a place in mind?</h2>
          <p>{open ? 'Claim it, build it in Minecraft and share it here.' : 'See if somebody built it. Uploads open soon, and you can already prepare a draft.'}</p>
          {open ? <a className="btn dark" {...link('upload')}>Upload your place <Icon name="arrow" size={17} /></a> : <a className="btn dark" {...link('map')}>Find your place <Icon name="arrow" size={17} /></a>}
        </div>
        <Seen p={BEIJING} what="Xitucheng campus, Beijing" />
      </div>
      <div className="legal">
        <div className="wrap">
          <Wordmark />
          <p><strong>{DISCLAIMER}</strong><br />{INDEPENDENT} Builds, screenshots, worlds and schematics belong to their builders. We use the name Minecraft only to say what a build was made in. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.</p>
          <nav aria-label="Footer"><a {...link('guide')}>How it works</a><a {...link('about')}>About</a><a {...link('projects')}>Projects</a><a {...link('map')}>Map</a><a {...link('terms')}>Terms</a><a {...link('privacy')}>Privacy</a><a {...link('copyright')}>Copyright</a><a {...link('credits')}>Credits</a><a {...link('contact')}>Contact</a></nav>
        </div>
      </div>
    </footer>
  );
}
