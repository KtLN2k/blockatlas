import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { BrowserContext } from '@playwright/test';

export const sql = (command: string) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', command], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();

/** Signs a browser in by writing a session into the local test database. The site itself has no such door. */
export async function signInAs(context: BrowserContext, role: 'builder' | 'moderator' | 'owner' = 'builder', name: string | null = `Test ${randomBytes(4).toString('hex')}`) {
  const id = randomUUID();
  const token = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(token).digest('base64url');
  const key = name && name.toLowerCase().replace(/[\s._-]+/g, '');
  sql(`INSERT INTO users (id, google_sub, name, name_key, role) VALUES ('${id}', '${id}', ${name ? `'${name}', '${key}'` : 'NULL, NULL'}, '${role}'); INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES ('${hash}', '${id}', ${Date.now()}, ${Date.now() + 3_600_000})`);
  await context.addCookies([{ name: '__Host-voxely', value: token, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }]);
  return { id, name };
}
