// Screenshots and world files. Uses R2 when it is bound; until then Workers KV,
// which is free and holds files up to 25 MB.
import type { Env } from './http';

const MB = 1024 * 1024;
export const MAX_IMAGE = 3 * MB;
export const maxWorld = (env: Env): number => (env.FILES ? 50 : 20) * MB;
export const canStore = (env: Env): boolean => !!(env.FILES || env.FILES_KV);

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
  if (!width || !height || width > 4096 || height > 4096 || width < 200 || height < 150) return null;
  const data = new Uint8Array(keep.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of keep) { data.set(p, at); at += p.length; }
  return { data, width, height };
}

const WORLD_TYPES = /\.(zip|mcworld|schem|schematic|litematic)$/i;
const RISKY = /\.(exe|dll|bat|cmd|com|scr|msi|ps1|vbs|js|jse|wsf|hta|jar|class|sh|app|dmg|pkg|deb|apk|lnk|url|html?|svg|py|php|docm|xlsm)$/i;

/** Checks a world file by its contents, not only by its name. Returns a problem, or null when fine. */
export function worldProblem(name: string, b: Uint8Array): string | null {
  if (!WORLD_TYPES.test(name)) return 'World files can be .zip, .mcworld, .schem, .schematic or .litematic.';
  if (!/\.(zip|mcworld)$/i.test(name)) return b[0] === 0x1f && b[1] === 0x8b ? null : 'This does not look like a schematic file.';
  if (b[0] !== 0x50 || b[1] !== 0x4b || b[2] !== 3 || b[3] !== 4) return 'This does not look like a zip file.';
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let end = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65_557); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) return 'This zip file is damaged.';
  const count = v.getUint16(end + 10, true);
  let at = v.getUint32(end + 16, true);
  if (!count || count > 20_000) return 'This zip file is empty or has too many files.';
  let unpacked = 0;
  let isWorld = false;
  const text = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (at + 46 > b.length || v.getUint32(at, true) !== 0x02014b50) return 'This zip file is damaged.';
    unpacked += v.getUint32(at + 24, true);
    const len = v.getUint16(at + 28, true);
    const file = text.decode(b.subarray(at + 46, at + 46 + len));
    if (/(^|[\\/])\.\.([\\/]|$)|^[\\/]|^[a-z]:/i.test(file)) return 'This zip file has unsafe paths inside.';
    if (RISKY.test(file)) return `This zip has a file we do not allow: ${file.split(/[\\/]/).pop()!.slice(0, 60)}`;
    if (/(^|\/)(level\.dat|map\.sqlite|world\.mt)$/i.test(file) || /\.(schem|schematic|litematic)$/i.test(file)) isWorld = true;
    at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  if (unpacked > 2_000 * MB) return 'This zip file unpacks to more than 2 GB.';
  return isWorld ? null : 'We found no world inside. Zip the whole world folder, with level.dat in it.';
}
export const safeFileName = (name: string): string => name.normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/^[-.]+/, '').slice(-80) || 'world.zip';
