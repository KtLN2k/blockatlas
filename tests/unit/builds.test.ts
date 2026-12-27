import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GAMES, seedProjects, TAGS } from '../../src/data/projects';
import { worldProblem } from '../../src/lib/worldfile';

// The opening builds must pass the same rules as everybody else's.
it.each(seedProjects.map((p) => [p.id, p] as const))('%s is complete: screenshots, a world that opens, credit and licence', async (_, p) => {
  expect(p.images!.length).toBeGreaterThan(0);
  for (const src of p.images!) for (const file of [src, src.replace('-1600.', '-640.')]) expect(existsSync(`public${file}`), file).toBe(true);
  const file = readFileSync(`public${p.world!.url}`);
  expect(file.length).toBe(p.world!.bytes);
  expect(createHash('sha256').update(file).digest('hex')).toBe(p.world!.sha256);
  expect(file.length).toBeLessThan(25 * 1024 * 1024); // the largest file Cloudflare Pages serves
  expect(await worldProblem(p.world!.name, new Uint8Array(file))).toBeNull();
  expect(readFileSync(`public${p.credit!.licenceFile}`, 'utf8')).toMatch(/MIT License|GNU GENERAL PUBLIC LICENSE|Apache License/);
  expect(p.credit!.source).toMatch(/^https:\/\/github\.com\//);
  expect(GAMES).toContain(p.game);
  expect(TAGS).toContain(p.tag);
  expect(statSync(`public/builds/${p.id}.jpg`).size).toBeGreaterThan(20_000);
});

it('downloads hold no player data, and carry their licence', () => {
  for (const f of readdirSync('public/worlds').filter((n) => n.endsWith('.zip'))) {
    const names = readFileSync(`public/worlds/${f}`).toString('latin1');
    expect(names, f).not.toMatch(/playerdata\/|advancements\/|stats\/[0-9a-f-]{36}/);
    expect(names, f).toContain('LICENSE.txt');
  }
});
