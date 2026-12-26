import type { User } from './session';

export type Env = {
  DB?: D1Database;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** File storage: R2 when it is turned on, otherwise Workers KV. */
  FILES?: R2Bucket;
  FILES_KV?: KVNamespace;
  /** Google accounts that become owners when they sign in, separated by commas. */
  OWNER_EMAILS?: string;
};
/** Filled in by functions/api/_middleware.ts for every request. */
export type Data = { user: User | null };
export type Api = PagesFunction<Env, string, Data>;

export const SECURITY_HEADERS: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
};

/** JSON response. Nothing is cached unless the caller says so. */
export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}
export const fail = (error: string, status: number, headers?: Record<string, string>) => json({ error }, status, headers);

export async function readJson(request: Request, maxBytes = 20_000): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return null;
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch { return null; }
}

/** Trimmed text without control characters, cut to a maximum length. */
export const clean = (v: unknown, max: number, multiline = false): string =>
  typeof v !== 'string' ? '' : v.normalize('NFC')
    .replace(multiline ? /(?![\n\u200d])[\p{Cc}\p{Cf}]/gu : /(?!\u200d)[\p{Cc}\p{Cf}]/gu, multiline ? '' : ' ')
    .replace(multiline ? /\n{3,}/g : /\s+/g, multiline ? '\n\n' : ' ').trim().slice(0, max);

/**
 * Browsers always send Origin with a request that changes something. Anything
 * from another site is refused, so a foreign page cannot act for a visitor.
 */
export const fromOwnSite = (request: Request): boolean => {
  if (request.method === 'GET' || request.method === 'HEAD') return true;
  return request.headers.get('origin') === new URL(request.url).origin;
};
