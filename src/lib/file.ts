import type { Project } from '../data/projects';

/** What a download is, said before anybody clicks: kind, version, size and what it takes to open it. */
export type FileFacts = { kind: 'World' | 'Schematic'; edition: string; version: string; size: string; needs: string; steps: string };
export const megabytes = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

export function fileFacts(p: Pick<Project, 'world' | 'game' | 'version'>): FileFacts | null {
  if (!p.world) return null;
  const { name, bytes } = p.world;
  const edition = p.game?.replace('Minecraft ', '') || 'Java';
  const version = [edition, p.version].filter(Boolean).join(' ');
  const shared = { edition, version, size: megabytes(bytes) };
  if (/\.mcworld$/i.test(name)) return { kind: 'World', ...shared, needs: 'Your own Minecraft Bedrock', steps: 'Open the file on a device with Minecraft Bedrock. It is added to your worlds.' };
  if (/\.(schem|schematic|litematic)$/i.test(name)) return {
    kind: 'Schematic', ...shared, needs: 'Your own Minecraft Java and a free tool such as WorldEdit or Litematica',
    steps: 'This is one building, not a whole world, so it does not open by itself. Paste it into a world of your own with a free tool such as WorldEdit or Litematica.',
  };
  return edition === 'Bedrock'
    ? { kind: 'World', ...shared, needs: 'Your own Minecraft Bedrock', steps: 'Unzip it into the minecraftWorlds folder of Minecraft Bedrock, then open it from your worlds.' }
    : { kind: 'World', ...shared, needs: `Your own Minecraft Java${p.version ? `, version ${p.version} or newer` : ''}`, steps: 'Unzip it into the saves folder of Minecraft Java, then open it under Singleplayer. A newer version of the game converts it first, so keep the original file.' };
}
/** Kinds of places on the map that are pinned to their area only: homes, and schools that children go to. */
export const AREA_ONLY = /^(school|kindergarten|childcare|house|detached|semidetached_house|terrace|residential|apartments|bungalow|farm|dormitory|orphanage)$/;
/** Private homes and schools are pinned to their area: two decimals, about a kilometre. */
export const isArea = (lat: number, lng: number) => [lat, lng].every((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6);
export const spot = (p: { lat: number; lng: number }) => (isArea(p.lat, p.lng) ? `About ${p.lat.toFixed(2)}, ${p.lng.toFixed(2)}` : `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`);
export const osmLink = (p: { lat: number; lng: number }) => (isArea(p.lat, p.lng) ? `https://www.openstreetmap.org/#map=14/${p.lat}/${p.lng}` : `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=16/${p.lat}/${p.lng}`);
