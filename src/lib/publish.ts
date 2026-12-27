import { api } from './api';

export type Draft = { title: string; place: string; country: string; lat: number; lng: number; osm?: string; tag: string; game: string; scale: string; story: string; area: boolean; ownBuild: boolean };

/** A place that is being changed: its id, and the names of the pictures that stay. */
export type Edit = { id: string; keep: string[] };

/** Sends details, pictures and the world file, then asks for review. A new place that fails leaves nothing half-done behind. */
export async function publish(draft: Draft, images: Blob[], world: File | null, onStep: (done: number, of: number, what: string) => void, edit?: Edit): Promise<{ id: string; status: string }> {
  const steps = images.length + 3;
  let done = 0;
  const next = (what: string) => onStep(done++, steps, what);
  next('Saving the details');
  const { id } = edit ? await api<{ id: string }>(`projects/${edit.id}`, { method: 'PUT', json: { ...draft, keep: edit.keep } }) : await api<{ id: string }>('projects', { method: 'POST', json: draft });
  try {
    for (const [i, image] of images.entries()) {
      next(`Sending picture ${i + 1} of ${images.length}`);
      const saved = await api<{ id: string }>(`projects/${id}/images`, { method: 'POST', body: image, type: 'image/jpeg' });
      edit?.keep.push(saved.id);
    }
    next('Sending the world');
    if (world) await api(`projects/${id}/world?name=${encodeURIComponent(world.name)}`, { method: 'PUT', body: world, type: 'application/octet-stream' });
    next('Finishing');
    const { status } = await api<{ status: string }>(`projects/${id}/submit`, { method: 'POST' });
    return { id, status };
  } catch (err) {
    if (!edit) await api(`projects/${id}`, { method: 'DELETE' }).catch(() => {});
    throw err;
  }
}
