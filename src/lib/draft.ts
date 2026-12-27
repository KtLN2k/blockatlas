import type { PlaceResult } from './geo';

/** What somebody has filled in so far. Pictures and the file are kept as they are. */
export type Draft = {
  step: number;
  place: PlaceResult | null;
  area: boolean;
  title: string; tag: string; game: string; scale: string; story: string;
  shots: Blob[];
  world: File | null;
  own: boolean;
  savedAt: number;
};

// One draft per browser, in IndexedDB, because pictures and worlds are too large for other places.
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('atlas', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('draft');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function run<T>(mode: IDBTransactionMode, what: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, no) => {
      const t = db.transaction('draft', mode);
      const r = what(t.objectStore('draft'));
      t.oncomplete = () => ok(r.result as T);
      t.onerror = t.onabort = () => no(t.error);
    });
  } finally { db.close(); }
}

// Some browsers cannot keep files as they are, so the plain bytes are stored.
type Bytes = { bytes: ArrayBuffer; type: string; name?: string };
type Stored = Omit<Draft, 'shots' | 'world'> & { shots: Bytes[]; world: Bytes | null };

export async function saveDraft(d: Draft): Promise<boolean> {
  try {
    const shots = await Promise.all(d.shots.map(async (b) => ({ bytes: await b.arrayBuffer(), type: b.type })));
    const world = d.world && { bytes: await d.world.arrayBuffer(), type: d.world.type, name: d.world.name };
    await run('readwrite', (s) => s.put({ ...d, shots, world } satisfies Stored, 'now'));
    return true;
  } catch { return false; }
}
export async function loadDraft(): Promise<Draft | null> {
  try {
    const d = await run<Stored | undefined>('readonly', (s) => s.get('now'));
    if (!d) return null;
    return { ...d, shots: d.shots.map((b) => new Blob([b.bytes], { type: b.type })), world: d.world && new File([d.world.bytes], d.world.name ?? 'world.zip', { type: d.world.type }) };
  } catch { return null; }
}
export const clearDraft = () => run('readwrite', (s) => s.delete('now')).then(() => true, () => false);
