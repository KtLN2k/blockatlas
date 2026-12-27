import type { ReactNode } from 'react';
import { BRAND } from '../lib/brand';
import { link } from '../lib/router';
import type { Project } from '../data/projects';

const PATHS: Record<string, ReactNode> = {
  arrow: <path d="M4 12h15M13 6l6 6-6 6" />,
  back: <path d="M20 12H5M11 6l-6 6 6 6" />,
  upload: <path d="M12 15V4M7.5 8 12 3.5 16.5 8M4 14v5a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-5" />,
  download: <path d="M12 4v11M7.5 11 12 15.5 16.5 11M4 16v3a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-3" />,
  pin: <><path d="M12 21.5s7-6.4 7-12a7 7 0 0 0-14 0c0 5.6 7 12 7 12Z" /><circle cx="12" cy="9.5" r="2.6" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  spark: <path d="M10 4l1.6 4.4L16 10l-4.4 1.6L10 16l-1.6-4.4L4 10l4.4-1.6ZM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8ZM17.5 3.5v3M16 5h3" />,
  heart: <path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.1-8.5 11.1Z" />,
  cube: <path d="M12 3 4 7.5v9L12 21l8-4.5v-9ZM4 7.5l8 4.5 8-4.5M12 12v9" />,
  map: <path d="m3.5 6.5 5.5-2.5 6 2.5 5.5-2.5v13.5L15 20l-6-2.5L3.5 20ZM9 4v13.5M15 6.5V20" />,
  camera: <><path d="M4 8.500h3.500L9 6h6l1.500 2.500H20v10.500H4Z" /><circle cx="12" cy="13.300" r="3.200" /></>,
  flag: <path d="M5.500 21V4M5.500 5h11.500l-2 4 2 4H5.500" />,
  menu: <path d="M4 7.500h16M4 12h16M4 16.500h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  pause: <path d="M8.500 5v14M15.500 5v14" />,
  play: <path d="M8 5.500v13l10.500-6.500Z" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  out: <path d="M9 5h10v10M19 5 6 18" />,
};
export function Icon({ name, size = 18 }: { name: keyof typeof PATHS & string; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>;
}

export const Wordmark = () => <span className="wordmark">{BRAND.dark} <span>{BRAND.green}</span></span>;
export const Eyebrow = ({ children }: { children: ReactNode }) => <p className="eyebrow"><i aria-hidden="true" />{children}</p>;
export const Avatar = ({ name, color, size = 36 }: { name: string; color?: string; size?: number }) => (
  <span className="avatar" style={{ width: size, height: size, background: color || 'var(--green-mid)', fontSize: size * 0.44 }} aria-hidden="true">{[...name][0]?.toUpperCase() ?? '?'}</span>
);

const art = import.meta.glob<string>('../art/*.{webp,svg}', { eager: true, query: '?url', import: 'default' });
export const artUrl = (file: string) => art[`../art/${file}`];

/** A builder's screenshot. Ours also come in a small size. */
export function Shot({ src, sizes, alt, eager, className }: { src: string; sizes: string; alt: string; eager?: boolean; className?: string }) {
  const small = src.startsWith('/builds/') && src.endsWith('-1600.webp') ? src.replace('-1600.', '-640.') : '';
  return <img className={className} src={src} srcSet={small && `${small} 640w, ${src} 1600w`} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" {...(eager ? { fetchPriority: 'high' as const } : {})} />;
}
export function ProjectImage({ p, sizes, index = 0, eager }: { p: Project; sizes: string; index?: number; eager?: boolean }) {
  if (p.images?.[index]) return <Shot src={p.images[index]} sizes={sizes} alt={`${p.title} in Minecraft, screenshot ${index + 1}`} eager={eager} />;
  return <span className="no-image"><Icon name="cube" size={44} /></span>;
}
/** A picture taken from one of the builds, with a link to it. */
export const Seen = ({ p, what }: { p: Project; what: string }) => <a className="seen" {...link(`project/${p.id}`)}>{what}, built by {p.builder}</a>;
/** Says plainly who we are not. The capitals are the words that Mojang's usage guidelines ask for. */
export const INDEPENDENT = `${BRAND.name} is an independent platform. It is not affiliated with, endorsed by or connected to Mojang, Microsoft or Minecraft.`;
/** The short form, for places where a visitor decides something. */
export const FAN = 'Independent fan platform. Not by Mojang or Microsoft.';
export const DISCLAIMER = 'NOT AN OFFICIAL MINECRAFT SERVICE. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.';
