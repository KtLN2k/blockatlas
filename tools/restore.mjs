// Turns a backup into SQL that fills an empty database with the same tables.
//   npx wrangler kv key get --remote --namespace-id 114cbbb851a048178de2e26e724b989a backup/2026-12-27.json.gz > backup.json.gz
//   node tools/restore.mjs backup.json.gz > restore.sql
//   npx wrangler d1 create voxely-restored, apply the migrations, then:
//   npx wrangler d1 execute voxely-restored --remote --file=restore.sql
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const value = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replaceAll("'", "''")}'`);
export function toSql(gz) {
  const { data } = JSON.parse(gunzipSync(gz).toString('utf8'));
  return Object.entries(data)
    .flatMap(([table, rows]) => rows.map((r) => `INSERT INTO ${table} (${Object.keys(r).join(', ')}) VALUES (${Object.values(r).map(value).join(', ')});`)).join('\n');
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) console.log(toSql(readFileSync(process.argv[2])));
