import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BRAND } from '../../src/lib/brand';

it('the product name is written in one place, so it can be changed in one place', () => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n')
    .filter((f) => /\.(tsx?|mjs|py|html|css|json|txt|yml|svg)$/.test(f) && !/^public\/licences|^src\/lib\/brand\.ts$/.test(f));
  expect(files.length).toBeGreaterThan(80);
  // Lower case is allowed: it is the name of the databases and an old storage key.
  expect(files.filter((f) => readFileSync(f, 'utf8').includes(BRAND.name))).toEqual([]);
});
