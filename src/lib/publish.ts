import { api } from './api';

export type Draft = { title: string; place: string; country: string; lat: number; lng: number; osm?: string; tag: string; game: string; scale: string; story: string };

/** Sends details, pictures and the world file, then asks for review. Leaves nothing half-done behind. */
export async function publish(draft: Draft, images: Blob[], world: File | null, onStep: (done: number, of: number, what: string) => void): Promise<{ id: string; status: string }> {
  const steps = images.length + (world ? 1 : 0) + 2;
  let done = 0;
  const next = (what: string) => onStep(done++, steps, what);
  next('Saving the details');
  const { id } = await api<{ id: string }>('projects', { method: 'POST', json: draft });
  try {
    for (const [i, image] of images.entries()) {
      next(`Sending picture ${i + 1} of ${images.length}`);
      await api(`projects/${id}/images`, { method: 'POST', body: image, type: 'image/jpeg' });
    }
    if (world) {
      next('Sending the world file');
      await api(`projects/${id}/world?name=${encodeURIComponent(world.name)}`, { method: 'PUT', body: world, type: 'application/octet-stream' });
    }
    next('Finishing');
    const { status } = await api<{ status: string }>(`projects/${id}/submit`, { method: 'POST' });
    return { id, status };
  } catch (err) {
    await api(`projects/${id}`, { method: 'DELETE' }).catch(() => {});
    throw err;
  }
}
