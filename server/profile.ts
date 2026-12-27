import { OWN_NAMES } from '../src/lib/brand';
import { clean } from './http';

const RESERVED = new Set([...OWN_NAMES.map((n) => n.toLowerCase()), 'admin', 'administrator', 'moderator', 'mod', 'owner', 'support', 'staff', 'official', 'system', 'minecraft', 'mojang', 'microsoft', 'google', 'formsteam', 'mcbuptteam', 'seuminecraftteam', 'eduardgeorgiev']);

/** One key for names that look the same, so nobody can pose as somebody else. */
export const nameKey = (name: string): string => name.normalize('NFKC').toLowerCase().replace(/[\s._-]+/g, '');

export type ProfileInput = { name: string; bio: string; location: string; color: string };
export function checkProfile(b: Record<string, unknown>): ProfileInput | { error: string } {
  const name = clean(b.name, 60);
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{1,29}$/u.test(name)) return { error: 'Pick a name of 2 to 30 letters or numbers.' };
  if (RESERVED.has(nameKey(name))) return { error: 'That name is reserved. Please pick another.' };
  const color = clean(b.color, 7);
  return { name, bio: clean(b.bio, 300, true), location: clean(b.location, 60), color: /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : '#57a639' };
}
