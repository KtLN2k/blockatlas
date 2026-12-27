import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { BrowserContext } from '@playwright/test';

/** Runs SQL on the local test database. Tries again when the running site is writing at that moment. */
export function sql(command: string): string {
  for (let attempt = 1; ; attempt++) {
    try {
      return execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', command], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
    } catch (err) {
      const text = String((err as { stdout?: Buffer }).stdout) + String((err as { stderr?: Buffer }).stderr);
      if (attempt === 5 || !/lock|busy/i.test(text)) throw new Error(`sql failed: ${text.slice(0, 500)}`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200 * attempt);
    }
  }
}

/** Signs a browser in by writing a session into the local test database. The site itself has no such door. */
export async function signInAs(context: BrowserContext, role: 'builder' | 'moderator' | 'owner' = 'builder', name: string | null = `Test ${randomBytes(4).toString('hex')}`) {
  const id = randomUUID();
  const token = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(token).digest('base64url');
  const key = name && name.toLowerCase().replace(/[\s._-]+/g, '');
  sql(`INSERT INTO users (id, google_sub, name, name_key, role) VALUES ('${id}', '${id}', ${name ? `'${name}', '${key}'` : 'NULL, NULL'}, '${role}'); INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES ('${hash}', '${id}', ${Date.now()}, ${Date.now() + 3_600_000})`);
  await context.addCookies([{ name: '__Host-session', value: token, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }]);
  return { id, name };
}
