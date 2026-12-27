export type Me = { id: string; name: string | null; bio: string; location: string; color: string; role: 'builder' | 'moderator' | 'owner'; status: 'active' | 'suspended'; created_at: string };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

/** How long to wait for an answer before telling the visitor, in milliseconds. */
export const PATIENCE = 20_000;

/** Calls our own server. Every failure becomes a sentence that can be shown as it is. */
export async function api<T>(path: string, init: { method?: string; json?: unknown; body?: BodyInit; type?: string; patience?: number } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method: init.method ?? 'GET',
      headers: init.json !== undefined ? { 'content-type': 'application/json' } : init.type ? { 'content-type': init.type } : {},
      body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
      // Files may take their time; everything else says so when no answer comes.
      signal: init.body === undefined ? AbortSignal.timeout(init.patience ?? PATIENCE) : undefined,
    });
  } catch { throw new ApiError('No answer. Check your internet and try again.', 0); }
  const data = res.headers.get('content-type')?.includes('json') ? ((await res.json()) as T & { error?: string }) : null;
  if (!res.ok || !data) throw new ApiError(data?.error ?? 'Something went wrong on our side. Please try again.', res.status);
  return data;
}
export const messageOf = (err: unknown): string => (err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
