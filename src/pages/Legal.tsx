import type { ReactNode } from 'react';
import { DISCLAIMER, Eyebrow, INDEPENDENT } from '../components/ui';
import { seedProjects } from '../data/projects';
import { BRAND } from '../lib/brand';
import { useMe } from '../lib/me';
import { link } from '../lib/router';

const Contact = () => <a {...link('contact')}>our contact page</a>;
const Page = ({ title, undated, children }: { title: string; undated?: boolean; children: ReactNode }) => (
  <article className="wrap page"><Eyebrow>{BRAND.name}</Eyebrow><h1>{title}</h1><div className="prose">{!undated && <p>Last changed 27 December 2026.</p>}{children}</div></article>
);

const Privacy = () => (
  <Page title="Privacy">
    <h2>What we keep</h2>
    <ul>
      <li><b>If you only look around:</b> no account, no tracking cookies and no advertising.</li>
      <li><b>If you sign in:</b> the number Google gives us for your account, and the builder name, text, town and colour you choose. We compare your email address once when you sign in, to recognise the site’s owner, and do not store it.</li>
      <li><b>If you upload:</b> your project, screenshots and world or schematic file. We remove hidden details such as camera data and GPS position from pictures.</li>
      <li><b>If you report a project:</b> what you write and any contact details you add. Only our reviewers see them.</li>
      <li><b>If you write to us:</b> your message and any contact details you add. Only the owner of the site sees them.</li>
    </ul>
    <h2>Why we may keep it</h2>
    <p>We need your account and uploads to give you the service you asked for. We keep reports, messages, limits and counts because we have a fair interest in a safe site that works. We do not sell data, show advertising or build profiles of people.</p>
    <h2>How long we keep it</h2>
    <ul>
      <li>Your account and places: until you delete them</li>
      <li>Drafts that were never sent: two days</li>
      <li>Closed reports and messages: 180 days</li>
      <li>The list of review decisions, which holds only internal numbers: two years</li>
      <li>Backups: 30 days</li>
    </ul>
    <h2>Cookies and browser storage</h2>
    <p>One cookie keeps you signed in, for up to 30 days. A second one lasts ten minutes while you sign in. Your browser may also remember a profile or places you saved before signing in.</p>
    <h2>Limits against abuse</h2>
    <p>To stop floods of requests we count them with a scrambled form of your internet address. The key that scrambles it changes every day, and the counts are cleared after about a day. We never store the address itself.</p>
    <h2>Counting visits</h2>
    <p>We count how often each kind of page is opened per day, and errors that pages or our server run into. The counts hold no address, cookie or anything else about you.</p>
    <h2>Who else is involved</h2>
    <ul>
      <li><b>Cloudflare</b> runs our servers and stores the data.</li>
      <li><b>Google</b> handles sign-in, if you choose it.</li>
      <li><b>OpenStreetMap</b> serves the map pictures directly to your browser, so it sees your internet address on pages with a map. Place searches go through our server, without your address.</li>
      <li><b>VirusTotal</b> may be asked by a reviewer whether an uploaded file is known to be harmful. Only the file’s fingerprint is looked up, never the file or your name.</li>
    </ul>
    <h2>Your choices</h2>
    <p>You can change your profile, download your data or delete your account at any time on the <a {...link('join')}>Join page</a>. Deleting removes your profile, projects, pictures and world files. Copies in backups are gone within 30 days, and a picture can stay in a nearby cache for up to two hours.</p>
    <p>To ask a question, correct something or object, use <Contact />. You can also complain to the data protection authority where you live.</p>
  </Page>
);

const Terms = () => (
  <Page title="Terms">
    <p>{BRAND.name} is a free and open platform for Minecraft builds of real places. It is not a server and not a game. By making an account or uploading, you agree to this page.</p>
    <p>{INDEPENDENT}</p>
    <h2>Who can join</h2>
    <p>You must be at least 13, or older where your country requires it for giving consent online. If you are not yet an adult, ask a parent or guardian first.</p>
    <h2>What you upload stays yours</h2>
    <p>You keep all rights to your builds, pictures and words. You let us store them, show them and offer your world file for download on {BRAND.name}, until you take them down.</p>
    <h2>Please upload only</h2>
    <ul>
      <li>real places built in Minecraft, by you or with permission to share them</li>
      <li>screenshots taken inside the game, without personal details of other people. No renders, drawings or generated pictures</li>
      <li>the world or schematic of that same build, so others can use it in Minecraft, without harmful software</li>
    </ul>
    <p>Hateful, sexual, violent or illegal content, harassment and spam are not allowed. We review uploads and may decline or remove them, and may suspend accounts that break these rules.</p>
    <h2>Downloads</h2>
    <p>World files come from other people. We check them, but cannot promise that every file is safe or works in your game. Keep a copy of your own worlds before you add anything.</p>
    <h2>No promises</h2>
    <p>The service is offered as it is and may change or stop. The map shows where a build belongs in the real world. Do not use it for navigation.</p>
    <h2>Minecraft</h2>
    <p>{INDEPENDENT} When you upload, your agreement is with us and not with them. Their own rules for the game still apply to what you make in it.</p>
    <p><b>{DISCLAIMER}</b></p>
    <p>Minecraft belongs to Mojang and Microsoft. {BRAND.name} uses the name only to say which game a build was made in and works with. The site uses none of the game’s logos or official artwork. You need your own copy of the game to open a download.</p>
  </Page>
);

const Copyright = () => (
  <Page title="Copyright">
    <p>Builders keep the rights to their work, and we take down work that is used without permission.</p>
    <h2>Report a project</h2>
    <p>Open the project, choose “Report this project” and pick “It uses my work without permission”. A person looks at every report. Please include:</p>
    <ul>
      <li>which work is yours, with a link to the original if there is one</li>
      <li>what on the page copies it</li>
      <li>how we can reach you</li>
      <li>that you believe in good faith the use is not allowed by you or by the law, and that what you wrote is true</li>
      <li>your full name, as a signature</li>
    </ul>
    <p>The contact details you leave are visible only to our reviewers. Please report honestly: knowingly false claims can have legal consequences.</p>
    <h2>What happens next</h2>
    <p>If the report holds up, we remove the project with its pictures and world file, and its builder sees why. Builders who do this repeatedly lose their account.</p>
    <h2>If your work was removed by mistake</h2>
    <p>Write to us through <Contact /> and say which project it was, why you may use the work, and how we can reach you. We may pass your answer on to the person who reported it.</p>
    <h2>Builds we added ourselves</h2>
    <p>{BRAND.name} opened with a few Minecraft builds that their builders had published under open licences. The <a {...link('credits')}>credits</a> name them. If one is yours and you want it changed or taken down, tell us through <Contact /> and we will do it.</p>
  </Page>
);

const Credits = () => (
  <Page title="Credits">
    <p>Every build picture on {BRAND.name} shows a real Minecraft build that you can download here. These builds were published by their builders under open licences, and we added them so there is something to visit from the first day.</p>
    {seedProjects.map(({ id, title, credit }) => credit && (
      <section key={id}>
        <h2><a {...link(`project/${id}`)}>{title}</a></h2>
        <p>By {credit.people}. <a href={credit.licenceFile}>{credit.licence}</a>. <a href={credit.source} target="_blank" rel="noreferrer">Original files</a>.</p>
        <p>{credit.changes}</p>
      </section>
    ))}
    <h2>The home page</h2>
    <p>The floating campus is the FORMS team’s own render of their Minecraft world, with the plain background removed. All other build pictures are screenshots from inside the game.</p>
    <h2>Maps</h2>
    <p>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>. The coastlines on the globe and the small world map come from Natural Earth, which is in the public domain.</p>
    <h2>Minecraft</h2>
    <p><b>{DISCLAIMER}</b></p>
  </Page>
);

const FAQ: [string, ReactNode][] = [
  [`Is ${BRAND.name} a Minecraft server or a game?`, 'Neither. There is nothing to join or install. You build in your own Minecraft and share the result here, and visitors open your download in theirs.'],
  ['Who can upload?', 'Anyone who built a real place in Minecraft, from one house to a whole city, at any scale, in Java or Bedrock. We look at every upload before it appears.'],
  ['What does an upload need?', 'At least one screenshot taken inside the game, and the world or a schematic to download. No renders, drawings or generated pictures.'],
  ['What does claiming a place do?', 'It starts your upload with the place filled in. It does not reserve the spot, and a place can have more than one build.'],
  ['How is this different from BuildTheEarth?', <>BuildTheEarth is one shared project that builds the whole planet at 1:1, with regional teams and their own servers. {BRAND.name} is not a building project. It is an open place to publish and find builds by anyone, made anywhere. If you build with a team, ask the team before you share its work. The two are not connected.</>],
  ['What does it cost?', 'Nothing. Browsing and downloading need no account. You do need your own copy of Minecraft to open a build.'],
  ['Who owns a build?', <>Its builder, always. The <a {...link('terms')}>terms</a> say what you allow us to do, and the <a {...link('credits')}>credits</a> name the builders behind the first builds.</>],
  ['Is this an official Minecraft site?', <>No. {INDEPENDENT} We use the name Minecraft only to say which game a build was made in and opens in. The site shows none of the game’s logos or official artwork. <b>{DISCLAIMER}</b></>],
];
const About = () => {
  const { me, open } = useMe();
  return (
  <Page title="About" undated>
    <p className="slogan">{BRAND.slogan}</p>
    <p>All over the world, people rebuild real places inside Minecraft: their school, their street, a whole city centre. Most of that work is hard to find. {BRAND.name} is an open platform that puts it on one map.</p>
    <ul>
      <li><b>Discover.</b> Search a real place and see who built it, with screenshots from the game.</li>
      <li><b>Download.</b> Every build comes with its world or schematic, so you can walk through it yourself.</li>
      <li><b>Claim.</b> If nobody has uploaded a place yet, it is open, and it can be yours.</li>
    </ul>
    <h2>How it works, in plain words</h2>
    <p>People build real places inside their own copy of Minecraft. They take screenshots in the game, save the world or export a schematic, and upload both here with the spot on the real map. We look at each upload, then show it with the builder’s name. Visitors can look around, and download the file to walk through the build in their own game.</p>
    <p>We make none of the builds and we do not run the game. {INDEPENDENT}</p>
    <div className="actions"><a className="btn dark" {...link('projects')}>Explore projects</a><a className="btn light" {...link('upload')}>Upload your place</a></div>
    <h2 id="faq">Questions</h2>
    {me !== undefined && !open && <p className="notice">Uploading for everyone opens soon, together with sign-in. Until then you can prepare a draft in your own browser.</p>}
    {FAQ.map(([q, a]) => <section key={q}><h3>{q}</h3><p>{a}</p></section>)}
  </Page>
  );
};

const PAGES = { about: About, credits: Credits, privacy: Privacy, terms: Terms, copyright: Copyright };
export default function Legal({ page }: { page: keyof typeof PAGES }) {
  const Shown = PAGES[page];
  return <Shown />;
}
