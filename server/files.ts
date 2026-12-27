// Screenshots and world files. Uses R2 when it is bound; until then Workers KV,
// which is free and holds files up to 25 MB.
import type { Env } from './http';
import { MIN_SHOT } from '../src/data/projects';
import { useLimit } from './ratelimit';

const MB = 1024 * 1024;
export const MAX_IMAGE = 3 * MB;
export const maxWorld = (env: Env): number => (env.FILES ? 50 : 20) * MB;
export const canStore = (env: Env): boolean => !!(env.FILES || env.FILES_KV);

/** The free storage holds 1 GB and takes 1,000 new files a day. Stop before that, so backups always fit. */
export const FREE = { bytes: 900 * MB, filesPerDay: 800 };
export async function noRoom(env: Env, bytes: number): Promise<string | null> {
  if (env.FILES) return null;
  const { used } = (await env.DB!.prepare('SELECT (SELECT COALESCE(SUM(bytes), 0) FROM images) + (SELECT COALESCE(SUM(bytes), 0) FROM worlds) AS used').first<{ used: number }>())!;
  if (used + bytes > FREE.bytes) return 'Our storage is full right now. Please try again in a few days.';
  if (await useLimit(env.DB, { name: 'files', max: FREE.filesPerDay, windowSec: 86_400 }, '*')) return 'We have received all the files we can take today. Please continue tomorrow.';
  return null;
}
export const sha256Hex = async (b: Uint8Array<ArrayBuffer>): Promise<string> =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Stores a file and its row together: when the row is refused, the file goes too. */
export async function keepFile(env: Env, key: string, body: ArrayBuffer | Uint8Array, addRow: () => Promise<unknown>): Promise<boolean> {
  await putFile(env, key, body);
  try {
    if (await addRow()) return true;
  } catch (err) { await deleteFiles(env, [key]); throw err; }
  await deleteFiles(env, [key]);
  return false;
}
export async function putFile(env: Env, key: string, body: ArrayBuffer | Uint8Array): Promise<void> {
  if (env.FILES) await env.FILES.put(key, body);
  else if (env.FILES_KV) await env.FILES_KV.put(key, body);
  else throw new Error('no file storage bound');
}
export async function getFile(env: Env, key: string): Promise<ReadableStream | null> {
  if (env.FILES) return (await env.FILES.get(key))?.body ?? null;
  return env.FILES_KV ? env.FILES_KV.get(key, { type: 'stream', cacheTtl: 3600 }) : null;
}
export async function deleteFiles(env: Env, keys: string[]): Promise<void> {
  if (!keys.length) return;
  if (env.FILES) await env.FILES.delete(keys);
  if (env.FILES_KV) await Promise.all(keys.map((k) => env.FILES_KV!.delete(k)));
}

/** Reads a body but stops as soon as it is larger than allowed. */
export async function readLimited(request: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get('content-length') ?? 0) > max || !request.body) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader() as ReadableStreamDefaultReader<Uint8Array>;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { await reader.cancel(); return null; }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/**
 * Checks that the bytes really are a JPEG and rebuilds it without metadata:
 * no camera details, GPS position, comments, or anything after the picture.
 * Refuses what is too small to be a screenshot of the game.
 */
export function cleanJpeg(b: Uint8Array): { data: Uint8Array; width: number; height: number } | null {
  if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const keep: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  let width = 0;
  let height = 0;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; }
    const size = (b[i + 2] << 8) | b[i + 3];
    if (size < 2 || i + 2 + size > b.length) return null;
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) { height = (b[i + 5] << 8) | b[i + 6]; width = (b[i + 7] << 8) | b[i + 8]; }
    const metadata = (marker >= 0xe1 && marker <= 0xef && marker !== 0xee) || marker === 0xfe;
    if (!metadata) keep.push(b.subarray(i, i + 2 + size));
    i += 2 + size;
    if (marker === 0xda) {
      let end = -1;
      for (let k = b.length - 2; k >= i; k--) if (b[k] === 0xff && b[k + 1] === 0xd9) { end = k + 2; break; }
      if (end < 0) return null;
      keep.push(b.subarray(i, end));
      break;
    }
  }
  if (!width || !height || width > 4096 || height > 4096 || Math.max(width, height) < MIN_SHOT.long || Math.min(width, height) < MIN_SHOT.short) return null;
  const data = new Uint8Array(keep.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of keep) { data.set(p, at); at += p.length; }
  return { data, width, height };
}

export const safeFileName = (name: string): string => name.normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/^[-.]+/, '').slice(-80) || 'world.zip';
