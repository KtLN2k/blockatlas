// Runs every night: saves a copy of the database and clears what has expired.
// Copies are kept for 30 days in the same storage as the files, under backup/.
const TABLES = ['users', 'projects', 'images', 'worlds', 'likes', 'reports', 'review_log', 'page_counts', 'page_errors'];
const PAGE = 1000;

export async function backup(env, now = new Date()) {
  const data = {};
  for (const table of TABLES) {
    data[table] = [];
    for (let last = 0; ;) {
      const { results } = await env.DB.prepare(`SELECT rowid AS _row, * FROM ${table} WHERE rowid > ? ORDER BY rowid LIMIT ${PAGE}`).bind(last).all();
      for (const { _row, ...row } of results) { data[table].push(row); last = _row; }
      if (results.length < PAGE) break;
    }
  }
  const zipped = new Blob([JSON.stringify({ made: now.toISOString(), data })]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = await new Response(zipped).arrayBuffer();
  const key = `backup/${now.toISOString().slice(0, 10)}.json.gz`;
  await env.FILES_KV.put(key, bytes, { expirationTtl: 30 * 86_400 });
  return { key, bytes: bytes.byteLength, rows: Object.fromEntries(Object.entries(data).map(([t, r]) => [t, r.length])) };
}

export async function tidy(env, now = Date.now()) {
  const stale = "p.status = 'draft' AND p.created_at < datetime('now', '-2 days')";
  const { results } = await env.DB.prepare(`SELECT 'image/' || i.id AS k FROM images i JOIN projects p ON p.id = i.project_id WHERE ${stale}
    UNION ALL SELECT 'world/' || w.id FROM worlds w JOIN projects p ON p.id = w.project_id WHERE ${stale}`).all();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(now - 86_400_000),
    env.DB.prepare("DELETE FROM daily_salts WHERE day < date('now', '-1 day')"),
    env.DB.prepare("DELETE FROM geocode_cache WHERE created_at < datetime('now', '-30 days')"),
    env.DB.prepare("DELETE FROM page_errors WHERE day < date('now', '-30 days')"),
    env.DB.prepare("DELETE FROM projects AS p WHERE p.status = 'draft' AND p.created_at < datetime('now', '-2 days')"),
  ]);
  for (const { k } of results) await env.FILES_KV.delete(k);
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil((async () => {
      console.log('backup', JSON.stringify(await backup(env)));
      await tidy(env);
    })());
  },
};
