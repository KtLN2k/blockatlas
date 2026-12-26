import type { ReactNode } from 'react';
import { Eyebrow } from '../components/ui';
import { BRAND } from '../lib/brand';
import { link } from '../lib/router';

const CONTACT = 'https://github.com/KtLN2k/blockatlas/issues';
const Contact = () => <a href={CONTACT} target="_blank" rel="noreferrer">our public contact page</a>;
const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <article className="wrap page"><Eyebrow>{BRAND.name}</Eyebrow><h1>{title}</h1><div className="prose"><p>Last changed 26 December 2026.</p>{children}</div></article>
);

export const Privacy = () => (
  <Page title="Privacy">
    <h2>What we keep</h2>
    <ul>
      <li><b>If you only look around:</b> no account, no tracking cookies and no advertising.</li>
      <li><b>If you sign in:</b> the number Google gives us for your account, and the builder name, text, town and colour you choose. We compare your email address once when you sign in, to recognise the site’s owner, and do not store it.</li>
      <li><b>If you upload:</b> your project, pictures and world file. We remove hidden details such as camera data and GPS position from pictures.</li>
    </ul>
    <h2>Cookies and browser storage</h2>
    <p>One cookie keeps you signed in, for up to 30 days. A second one lasts ten minutes while you sign in. Your browser may also remember a profile or places you saved before signing in.</p>
    <h2>Limits against abuse</h2>
    <p>To stop floods of requests we count them with a scrambled form of your internet address. The key that scrambles it changes every day, and the counts are cleared after about a day. We never store the address itself.</p>
    <h2>Who else is involved</h2>
    <ul>
      <li><b>Cloudflare</b> runs our servers and stores the data.</li>
      <li><b>Google</b> handles sign-in, if you choose it.</li>
      <li><b>OpenStreetMap</b> serves the map pictures directly to your browser, so it sees your internet address on pages with a map. Place searches go through our server, without your address.</li>
    </ul>
    <h2>Your choices</h2>
    <p>You can change your profile or delete your account at any time on the <a {...link('join')}>Join page</a>. Deleting removes your profile, projects, pictures and world files. Copies in backups are gone within 30 days.</p>
    <p>For questions, or to ask for a copy of your data, use <Contact />. It is public, so leave out private details.</p>
  </Page>
);

export const Terms = () => (
  <Page title="Terms">
    <p>{BRAND.name} is a free community showcase. By making an account or uploading, you agree to this page.</p>
    <h2>Who can join</h2>
    <p>You must be at least 13, or older where your country requires it for giving consent online. If you are not yet an adult, ask a parent or guardian first.</p>
    <h2>What you upload stays yours</h2>
    <p>You keep all rights to your builds, pictures and words. You let us store them, show them and offer your world file for download on {BRAND.name}, until you take them down.</p>
    <h2>Please upload only</h2>
    <ul>
      <li>builds you made, or have permission to share</li>
      <li>your own screenshots, without personal details of other people</li>
      <li>world files without harmful software</li>
    </ul>
    <p>Hateful, sexual, violent or illegal content, harassment and spam are not allowed. We review uploads and may decline or remove them, and may suspend accounts that break these rules.</p>
    <h2>Downloads</h2>
    <p>World files come from other people. We check them, but cannot promise that every file is safe or works in your game. Keep a copy of your own worlds before you add anything.</p>
    <h2>No promises</h2>
    <p>The service is offered as it is and may change or stop. The map shows where a build belongs in the real world. Do not use it for navigation.</p>
    <h2>Independence</h2>
    <p>{BRAND.name} is not affiliated with or approved by Mojang, Microsoft or any other game company. Game names say only where a build was made.</p>
  </Page>
);
