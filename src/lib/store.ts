import type { Project } from '../data/projects';

export type Profile = { name: string; bio: string; location: string; color: string; since: string };

const KEYS = { profile: 'blockatlas.profile', projects: 'blockatlas.myProjects', likes: 'blockatlas.likes' };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // storage full (large screenshots) — caller warns the user
  }
}

export const loadProfile = (): Profile | null => read<Profile | null>(KEYS.profile, null);
export const saveProfile = (p: Profile) => write(KEYS.profile, p);
export const loadMyProjects = (): Project[] => read<Project[]>(KEYS.projects, []);
export const saveMyProjects = (p: Project[]) => write(KEYS.projects, p);
export const loadLikes = (): string[] => read<string[]>(KEYS.likes, []);
export const saveLikes = (ids: string[]) => write(KEYS.likes, ids);

/** Downscale an uploaded screenshot so several fit in local storage. */
export function fileToImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = 1280;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = url;
  });
}

/**
 * Downloadable BlockAtlas project pack: everything known about the build,
 * including where the builder's world file lives and how to open it.
 * When the builder shares a world/schematic link, that is the real download;
 * this pack is the manifest that travels with it.
 */
export function downloadProjectPack(p: Project) {
  const pack = {
    blockatlas: 1,
    title: p.title,
    place: p.place,
    country: p.country,
    coordinates: { lat: p.lat, lng: p.lng },
    builder: p.builder,
    story: p.story,
    game: p.game ?? null,
    scale: p.scale ?? null,
    worldDownload: p.downloadUrl ?? null,
    worldFileName: p.worldFileName ?? null,
    howToVisit: [
      p.downloadUrl
        ? 'Download the world/schematic file from worldDownload.'
        : 'The builder has not shared a world file yet — ask them on their profile, or build this place yourself and upload it.',
      'World folder (.zip): unzip into your game saves folder (Minecraft Java: .minecraft/saves) and open it as a single-player world.',
      'Schematic (.schem / .litematic): paste it into your own world with WorldEdit or Litematica.',
      'Bedrock (.mcworld): open the file and it imports into your worlds list.',
    ],
    note: 'BlockAtlas is an independent community showcase, not affiliated with Mojang or Microsoft. Screenshots belong to the builder.',
  };
  const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${p.id}-blockatlas-pack.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}
