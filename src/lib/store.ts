import { fromCamera } from './picture';
import { MIN_SHOT, type Project } from '../data/projects';

export type Profile = { name: string; bio: string; location: string; color: string; since: string };

const read = <T,>(key: string, fallback: T): T => {
  try {
    // The two older keys hold what was saved under earlier names.
    const raw = localStorage.getItem(`atlas.${key}`) ?? localStorage.getItem(`voxely.${key}`) ?? localStorage.getItem(`blockatlas.${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
};
const write = (key: string, value: unknown): boolean => {
  try { localStorage.setItem(`atlas.${key}`, JSON.stringify(value)); return true; } catch { return false; }
};

export const loadProfile = () => read<Profile | null>('profile', null);
export const saveProfile = (p: Profile) => write('profile', p);
export const loadMyProjects = () => read<Project[]>('myProjects', []);
export const saveMyProjects = (p: Project[]) => write('myProjects', p);

/** Redraws a picture at a sensible size. This also drops hidden data such as GPS position. */
export async function shrinkImage(file: File, max = 1600): Promise<Blob> {
  if (fromCamera(new Uint8Array(await file.slice(0, 65_536).arrayBuffer()))) throw new Error('camera');
  const bitmap = await createImageBitmap(file);
  if (Math.max(bitmap.width, bitmap.height) < MIN_SHOT.long || Math.min(bitmap.width, bitmap.height) < MIN_SHOT.short) { bitmap.close(); throw new Error('too small'); }
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('unreadable image'))), 'image/jpeg', 0.84));
}
export const toDataUrl = (blob: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result as string);
  r.onerror = () => no(r.error);
  r.readAsDataURL(blob);
});
