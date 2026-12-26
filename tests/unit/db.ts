import { readdirSync, readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';

/** A real local D1 with every migration applied. */
export async function testDb() {
  const local = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
  const db = local.env.DB;
  for (const file of readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8').replace(/^\s*--.*$/gm, '');
    for (const stmt of sql.split(/;\s*$/m).map((s) => s.trim()).filter(Boolean)) await db.prepare(stmt).run();
  }
  return { db, close: () => local.dispose() };
}
