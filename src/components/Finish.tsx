import type { ReactNode } from 'react';
import { TRUSTED_AFTER } from '../lib/rules';
import { link } from '../lib/router';
import { FAN, Icon } from './ui';
import PreviewCard, { type Preview } from './PreviewCard';

type Status = 'preview' | 'pending' | 'published';
const HEAD: Record<Status, [ReactNode, string]> = {
  preview: [<>Your draft is <em>ready.</em></>, 'Nothing was sent, because uploads are not open yet. Everything waits in this browser, with its pictures and file. Once uploads open, come back, sign in with Google and send it.'],
  pending: [<>Your place is <em>in review.</em></>, 'It arrived. A person looks at it before anybody else sees it. You find the answer under your places.'],
  published: [<>It’s on the <em>map.</em></>, 'Everyone can visit it now.'],
};

/** The end of the upload: what happened, and what happens next, without promises we cannot keep. */
export default function Finish({ status, id, preview, onBack }: { status: Status; id?: string; preview: Preview; onBack: () => void }) {
  const [title, text] = HEAD[status];
  const later = status === 'preview';
  return (
    <section className="wrap page finish">
      <div className="finish-top">
        <div>
          <span className="done-mark" aria-hidden="true"><Icon name="check" size={34} /></span>
          <h1 ref={(h) => h?.focus()} tabIndex={-1}>{title}</h1>
          <p className="lede">{text}</p>
          <div className="actions">
            {status === 'preview' ? <><button type="button" className="btn dark" onClick={onBack}>Look at it again</button><a className="btn light" {...link('guide')}>How it works</a></>
              : <><a className="btn dark" {...link(`project/${id}`)}>See your place <Icon name="arrow" /></a><a className="btn light" {...link('join')}>Your places</a></>}
          </div>
          {later && <p className="hint">Keep your own copy of the file too. Browsers sometimes clear what they store.</p>}
        </div>
        <PreviewCard p={preview} />
      </div>
      {status !== 'published' && (
        <>
          <h2 className="mid">{later ? 'What happens once you send it' : 'What happens next'}</h2>
          <ol className="next-steps">
            <li><b>A person looks at it.</b><span>Are the pictures from the game, does the file open, is it the right place?</span></li>
            <li><b>You get an answer.</b><span>It stands under your places. We do this by hand, so we cannot promise a time. If something needs changing, you change it and send it again.</span></li>
            <li><b>It appears on the map.</b><span>With your name, for everyone to visit and download.</span></li>
          </ol>
        </>
      )}
      <details className="more">
        <summary>The rules in short</summary>
        <ul>
          <li><b>Trusted builders are faster.</b> After {TRUSTED_AFTER} approved builds, your next ones appear at once when our automatic checks find nothing.</li>
          <li><b>Anybody can report a build.</b> A person reads each report. Stolen, fake or harmful builds are taken down, and that costs the builder this trust.</li>
          <li><b>No exact homes or schools.</b> We show only their area.</li>
          <li><b>You must be at least 13</b>, or older where your country asks for it.</li>
        </ul>
        <p className="hint"><a {...link('rules')}>All upload rules</a>. {FAN}</p>
      </details>
    </section>
  );
}
