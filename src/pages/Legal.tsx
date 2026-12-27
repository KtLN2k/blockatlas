import type { ReactNode } from 'react';
import { DISCLAIMER, Eyebrow, INDEPENDENT } from '../components/ui';
import { seedProjects } from '../data/projects';
import { BRAND } from '../lib/brand';
import { Soon, useMe } from '../lib/me';
import { TRUSTED_AFTER } from '../lib/rules';
import { link } from '../lib/router';

const Contact = () => <a {...link('contact')}>our contact page</a>;
const Page = ({ title, undated, children }: { title: string; undated?: boolean; children: ReactNode }) => (
  <article className="wrap page"><Eyebrow>{BRAND.name}</Eyebrow><h1>{title}</h1><div className="prose">{!undated && <p>Last changed 27 December 2026.</p>}{children}</div></article>
);

/** While accounts are closed, pages that explain taking part begin with what is true today. */
const NotYet = ({ children }: { children: ReactNode }) => (useMe().open ? null : <div className="notice today"><p><b>Early beta: what is true today.</b> {children}</p></div>);
const PREVIEW = 'You can search, look at the builds and download them. Accounts, uploads, comments, likes, claims and private messages are not open yet. What this page says about them starts when they open.';

const Privacy = () => (
  <Page title="Privacy">
    <NotYet>Nobody has an account here, so we hold no names, emails, uploads or messages. Only the parts about looking around, counting visits, limits, Cloudflare and OpenStreetMap apply now. The parts marked “Coming soon” start when accounts open.</NotYet>
    <h2>What we keep</h2>
    <ul>
      <li><b>If you only look around:</b> no account, no tracking cookies and no advertising.</li>
      <li><b>If you sign in:</b> <Soon /> the number Google gives us for your account, and the builder name, text, town and colour you choose. We compare your email address once when you sign in, to recognise the site’s owner, and do not store it.</li>
      <li><b>If you comment or claim a place:</b> <Soon /> what you write or claim, with your builder name and the date. Everyone can see it.</li>
      <li><b>If you upload:</b> <Soon /> your project, screenshots and world or schematic file. We remove hidden details such as camera data and GPS position from pictures.</li>
      <li><b>If you report a project:</b> <Soon /> what you write and any contact details you add. Only our reviewers see them.</li>
      <li><b>If you write to us:</b> <Soon /> your message and any contact details you add. Only the owner of the site sees them.</li>
    </ul>
    <h2>Why we may keep it</h2>
    <p>We need your account and uploads to give you the service you asked for. We keep reports, messages, limits and counts because we have a fair interest in a safe site that works. We do not sell data, show advertising or build profiles of people.</p>
    <h2>How long we keep it</h2>
    <ul>
      <li>Your account and places: until you delete them</li>
      <li>Drafts that were never sent: two days. Claims: 60 days</li>
      <li>Closed reports and messages: 180 days</li>
      <li>The list of review decisions, which holds only internal numbers: two years</li>
      <li>Backups: 30 days</li>
    </ul>
    <h2>Cookies and browser storage</h2>
    <p>Looking around sets no cookie. Your browser remembers the draft you are working on, with its pictures and file, whether you paused the motion, and whether accounts were open last time. That stays on your device.</p>
    <p><Soon /> One cookie keeps you signed in, for up to 30 days. A second one lasts ten minutes while you sign in.</p>
    <h2>Limits against abuse</h2>
    <p>To stop floods of requests we count them with a scrambled form of your internet address. The key that scrambles it changes every day, and the counts are cleared after about a day. We never store the address itself.</p>
    <h2>Counting visits</h2>
    <p>We count how often each kind of page is opened per day, and errors that pages or our server run into. The counts hold no address, cookie or anything else about you.</p>
    <h2>Who else is involved</h2>
    <ul>
      <li><b>Cloudflare</b> runs our servers and stores the data.</li>
      <li><b>Google</b> <Soon /> handles sign-in, if you choose it.</li>
      <li><b>OpenStreetMap</b> serves the map pictures directly to your browser, so it sees your internet address on pages with a map. Place searches, a pin you put on the map while uploading, and the check that an upload or claim stands in the right spot, go through our server, without your address or name.</li>
      <li><b>VirusTotal</b> <Soon /> may be asked by a reviewer whether an uploaded file is known to be harmful. Only the file’s fingerprint is looked up, never the file or your name.</li>
    </ul>
    <h2>Your choices</h2>
    <p><Soon /> You can change your profile, download your data or delete your account at any time on the <a {...link('join')}>Join page</a>. Deleting removes your profile, projects, pictures and world files. Copies in backups are gone within 30 days, and a picture can stay in a nearby cache for up to two hours.</p>
    <p>To ask a question, correct something or object, use <Contact />. You can also complain to the data protection authority where you live.</p>
  </Page>
);

const Terms = () => (
  <Page title="Terms">
    <NotYet>{PREVIEW}</NotYet>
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
      <li>no exact location of a private home or a school. Pin its area only</li>
    </ul>
    <p>Hateful, sexual, violent or illegal content, harassment and spam are not allowed. The <a {...link('rules')}>upload rules</a> say more. We review uploads and comments and may decline or remove them, and may suspend accounts that break these rules.</p>
    <h2>Downloads</h2>
    <p>Worlds and schematics come from other people. We check them, but cannot promise that every file is safe or works in your game. Keep a copy of your own worlds before you add anything.</p>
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
    <p>Open the build and choose “Report this build”. A person looks at every report. Please include:</p>
    <ul>
      <li>which work is yours, with a link to the original if there is one</li>
      <li>what on the page copies it</li>
      <li>how we can reach you</li>
      <li>that you believe in good faith the use is not allowed by you or by the law, and that what you wrote is true</li>
      <li>your full name, as a signature</li>
    </ul>
    <NotYet>Private reports open together with accounts. Until then the report button leads to our public page, so leave out private details there and say how we can reach you.</NotYet>
    <p>Contact details in a private report are visible only to our reviewers. Please report honestly: knowingly false claims can have legal consequences.</p>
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
  [`Is ${BRAND.name} a Minecraft server or a game?`, 'Neither. There is nothing to install. People build in their own Minecraft, and visitors open the download in theirs.'],
  ['What works today?', <>Searching any real place, looking at the first builds, the world map and downloading, all without an account. <Soon>Coming soon:</Soon> accounts, uploads, comments, likes and claims.</>],
  ['Whose are the first builds?', <>They come from builders who published them under open licences. We added them, they did not upload them here. The <a {...link('credits')}>credits</a> name everybody.</>],
  ['Can I just walk into a build?', 'You open it in your own Minecraft. A world is unzipped into your saves folder. A schematic is a single building that you paste into a world with a free tool such as WorldEdit or Litematica. Each build says which one it is, its version and its size before you download.'],
  ['Who will be able to upload?', <><Soon /> Anyone who built a real place in Minecraft, from one house to a whole city, at any scale, in Java or Bedrock. A person looks at first uploads before they appear. The <a {...link('rules')}>upload rules</a> explain it.</>],
  ['What does an upload need?', 'At least one screenshot taken inside the game, and the world or a schematic to download. No renders, drawings or generated pictures.'],
  ['What does claiming a place do?', <><Soon /> It shows others that you are building it, for 60 days. It does not lock the spot, and a place can have more than one build.</>],
  ['How is this different from BuildTheEarth?', <>BuildTheEarth is one shared project that builds the whole planet at 1:1, with regional teams and their own servers. {BRAND.name} is not a building project. It is an open place to publish and find builds by anyone, made anywhere. If you build with a team, ask the team before you share its work. The two are not connected.</>],
  ['What does it cost?', <>Nothing. Browsing and downloading need no account. You do need your own copy of Minecraft to open a build. <Soon /> Uploading, commenting and claiming will take one tap with Google.</>],
  ['Who owns a build?', <>Its builder, always. The <a {...link('terms')}>terms</a> say what you allow us to do, and the <a {...link('credits')}>credits</a> name the builders behind the first builds.</>],
  ['Is this an official Minecraft site?', <>No. {INDEPENDENT} We use the name Minecraft only to say which game a build was made in and opens in. The site shows none of the game’s logos or official artwork. <b>{DISCLAIMER}</b></>],
];
const About = () => (
  <Page title="About" undated>
    <p className="slogan">{BRAND.slogan}</p>
    <p>All over the world, people rebuild real places inside Minecraft: their school, their street, a whole city centre. Most of that work is hard to find. {BRAND.name} is an open platform that puts it on one map.</p>
    <NotYet>{PREVIEW}</NotYet>
    <ul>
      <li><b>Discover.</b> Search a real place and see who built it, with pictures from the game.</li>
      <li><b>Download.</b> Every build comes with a world or a schematic for your own Minecraft.</li>
      <li><b>Share.</b> <Soon /> Upload your own build, or claim a place that is still open.</li>
    </ul>
    <h2>How it works, in plain words</h2>
    <p>People build real places inside their own copy of Minecraft, take pictures in the game and save the world or a schematic. This site shows those builds at their place on the real map, with the builder’s name and the file. We opened with {seedProjects.length} builds whose makers had published them for everyone.</p>
    <p><Soon>From the day uploads open:</Soon> builders send in their own work, we check it, and then it appears.</p>
    <p>We make none of the builds and we do not run the game. {INDEPENDENT}</p>
    <div className="actions"><a className="btn dark" {...link('projects')}>Explore projects</a><a className="btn light" {...link('map')}>Search the map</a></div>
    <h2 id="faq">Questions</h2>
    {FAQ.map(([q, a]) => <section key={q}><h3>{q}</h3><p>{a}</p></section>)}
  </Page>
);

const Rules = () => (
  <Page title="Upload rules">
    <NotYet>{PREVIEW} You can already prepare a draft in your own browser.</NotYet>
    <p>{BRAND.name} is open to every builder, alone or in a team, anywhere in the world. These rules keep it worth visiting.</p>
    <h2>No account needed</h2>
    <p>Searching, looking around, reading and downloading are free for everyone, without signing in.</p>
    <h2>One tap to take part</h2>
    <p>To upload, comment or claim a place, sign in with Google. There is no form and no password. You get a builder name that you can change at any time.</p>
    <h2>What an upload needs</h2>
    <ul>
      <li>A real place, built in Minecraft. Any size and any scale</li>
      <li>One to six screenshots taken inside the game. No photos, renders, drawings, generated or heavily edited pictures</li>
      <li>The world or a schematic of that same build</li>
      <li>The pin on the right spot. We compare it with the map</li>
      <li>Your own work, or work you may share. If you built as a team, ask the team and name it</li>
    </ul>
    <h2>What is not allowed</h2>
    <ul>
      <li>Other people’s builds without their permission</li>
      <li>Hate, harassment, sexual or violent content, and rude words in names or comments</li>
      <li>Links, advertising and the same thing again and again</li>
      <li>Programs, locked archives or anything harmful in a file</li>
      <li>Personal details of other people</li>
      <li>The exact spot of a private home or a school. We pin those to their area, about a kilometre wide, and leave out the address</li>
    </ul>
    <h2>How uploads are checked</h2>
    <ol>
      <li><b>At once, by the site:</b> picture size, file type and size, a look inside the file, the spot on the map, copies of files that are already here, links and rude words.</li>
      <li><b>Then by a person:</b> that the pictures come from the game, show this build and fit the place. You see the answer under your places. If something needs changing, you can change it and send it again.</li>
    </ol>
    <h2>Trusted builders</h2>
    <p>After {TRUSTED_AFTER} approved builds, your next ones appear at once when the site’s own checks find nothing, up to three a day. We still look at them afterwards. If a build of yours has to be taken down, a person checks every upload again.</p>
    <h2>Claims and comments</h2>
    <p>A claim tells others that you are building a place. You can hold three, each for 60 days, and it never locks the place. Your first comment is read by a person before others see it.</p>
    <h2>Something wrong?</h2>
    <p>Every uploaded project and every comment has a report button, and a person looks at each report. For work used without permission, see <a {...link('copyright')}>copyright</a>.</p>
    <h2>Independent</h2>
    <p>{INDEPENDENT}</p>
  </Page>
);

const PAGES = { rules: Rules, about: About, credits: Credits, privacy: Privacy, terms: Terms, copyright: Copyright };
export default function Legal({ page }: { page: keyof typeof PAGES }) {
  const Shown = PAGES[page];
  return <Shown />;
}
