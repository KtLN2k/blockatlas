import { Icon } from './ui';

/** A normal link, because signing in leaves the page. */
export const SignInButton = ({ back = '/join' }: { back?: string }) => (
  <a className="btn dark" href={`/api/auth/google?back=${encodeURIComponent(back)}`}>Continue with Google <Icon name="arrow" /></a>
);
