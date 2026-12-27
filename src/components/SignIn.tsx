import { link } from '../lib/router';
import { Icon } from './ui';

/** A normal link, because signing in leaves the page. Tapping it is all there is to joining. */
export const SignInButton = ({ back = '/join', label = 'Continue with Google' }: { back?: string; label?: string }) => (
  <span className="sign-in">
    <a className="btn dark" href={`/api/auth/google?back=${encodeURIComponent(back)}`}>{label} <Icon name="arrow" /></a>
    <small>One tap with Google. By continuing you confirm that you are at least 13 and accept the <a {...link('terms')}>terms</a>, the <a {...link('rules')}>upload rules</a> and the <a {...link('privacy')}>privacy notice</a>.</small>
  </span>
);
