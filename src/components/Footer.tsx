import { BRAND } from '../lib/brand';
import { link } from '../lib/router';
import { Art, Eyebrow, Icon, Wordmark } from './ui';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="landscape">
        <Art name="footer" small={1200} large={2400} sizes="(max-width: 700px) 200vw, 100vw" className="land" />
        <div className="cta">
          <Eyebrow>Let’s build the world together</Eyebrow>
          <h2>Have a place in mind?</h2>
          <p>Build it, pin it and share it.</p>
          <a className="btn dark" {...link('upload')}>Upload your place <Icon name="arrow" size={17} /></a>
        </div>
      </div>
      <div className="legal">
        <div className="wrap">
          <Wordmark />
          <p>{BRAND.name} is an independent community showcase. It is not affiliated with Minecraft, Mojang or Microsoft. Artwork is original. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.</p>
          <nav aria-label="Footer"><a {...link('projects')}>Projects</a><a {...link('map')}>Map</a><a {...link('terms')}>Terms</a><a {...link('privacy')}>Privacy</a><a {...link('copyright')}>Copyright</a></nav>
        </div>
      </div>
    </footer>
  );
}
