import { INDEPENDENT } from './ui';
import { Soon } from '../lib/me';
import { link } from '../lib/router';

/** Who made this, who checks it, and what happens when something is wrong. On the upload and project pages. */
export default function Trust({ seeded, folded }: { seeded?: boolean; folded?: boolean }) {
  const text = (
      <dl>
        <div><dt>The first builds</dt><dd>{seeded ? 'This build was' : 'The builds you see today were'} published by {seeded ? 'its' : 'their'} builders under an open licence, and we added {seeded ? 'it' : 'them'}. They did not upload {seeded ? 'it' : 'them'} here. Every page names the builders, the licence and the original.</dd></div>
        <div><dt>Uploads <Soon /></dt><dd>The site checks the file, the place and copies at once. Then a person looks at the pictures before anybody else sees them.</dd></div>
        <div><dt>If something is not right <Soon /></dt><dd>The builder is told what to change and can send it again. Stolen, fake or harmful builds are taken down, and repeat offenders lose their account.</dd></div>
        <div><dt>Found a stolen or bad build?</dt><dd>Use the report button on its page. A person reads every report.</dd></div>
        <div><dt>Homes and schools</dt><dd>Never pin the exact spot of a private home or a school. Those builds are pinned to their area only, about a kilometre wide.</dd></div>
        <div><dt>Age</dt><dd>You must be at least 13 to take part, and older where your country asks for it. Looking around has no age limit.</dd></div>
      </dl>
  );
  // Always in sight, also when the rest is folded.
  const who = <p className="hint">{INDEPENDENT} <a {...link('rules')}>All upload rules</a></p>;
  return folded
    ? <section className="trust folded" aria-labelledby="trust"><details className="more"><summary id="trust">Who checks this?</summary>{text}</details>{who}</section>
    : <section className="trust" aria-labelledby="trust"><h2 className="mid" id="trust">Who checks this?</h2>{text}{who}</section>;
}
