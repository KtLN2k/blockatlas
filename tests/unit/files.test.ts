import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanJpeg, readLimited, safeFileName, worldProblem } from '../../server/files';
import { zip } from './zip';

const photo = new Uint8Array(readFileSync('tests/unit/with-gps.jpg'));
const has = (b: Uint8Array, text: string) => Buffer.from(b).includes(text);

describe('pictures', () => {
  it('lose every hidden detail and keep the picture', () => {
    expect(has(photo, 'SECRET')).toBe(true);
    const out = cleanJpeg(photo)!;
    expect(out).toMatchObject({ width: 640, height: 480 });
    for (const s of ['SECRET', 'Exif']) expect(has(out.data, s)).toBe(false);
    expect([...out.data.slice(0, 2), ...out.data.slice(-2)]).toEqual([0xff, 0xd8, 0xff, 0xd9]);
    expect(cleanJpeg(out.data)!.data).toEqual(out.data);
  });
  it('lose anything glued on after the end', () => {
    expect(has(cleanJpeg(new Uint8Array(Buffer.concat([photo, Buffer.from('<script>alert(1)</script>')])))!.data, '<script>')).toBe(false);
  });
  it.each([
    ['a web page', Buffer.from('<html><script>alert(1)</script></html>'.repeat(9))], ['a cut-off picture', Buffer.from(photo.slice(0, 300))],
    ['only the first bytes of a picture', Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(200)])], ['nothing', Buffer.alloc(0)],
  ])('refuse %s', (_, b) => { expect(cleanJpeg(new Uint8Array(b))).toBeNull(); });
});

describe('world files', () => {
  it('accept real shapes', () => {
    expect(worldProblem('w.zip', zip(['My World/level.dat', 'My World/region/r.0.0.mca']))).toBeNull();
    expect(worldProblem('w.mcworld', zip(['level.dat', 'db/000005.ldb']))).toBeNull();
    expect(worldProblem('w.zip', zip(['world/map.sqlite']))).toBeNull();
    expect(worldProblem('b.schem', new Uint8Array([0x1f, 0x8b, 8, 0]))).toBeNull();
  });
  it.each([
    ['a program inside', 'w.zip', zip(['level.dat', 'mods/run.EXE']), 'do not allow'], ['a mod inside', 'w.zip', zip(['level.dat', 'x.jar']), 'do not allow'],
    ['a path that climbs out', 'w.zip', zip(['level.dat', '../../etc/passwd']), 'unsafe'], ['an absolute path', 'w.zip', zip(['level.dat', '/etc/passwd']), 'unsafe'],
    ['a Windows path', 'w.zip', zip(['level.dat', 'C:\\x.txt']), 'unsafe'], ['no world', 'w.zip', zip(['photo.png']), 'no world'],
    ['a zip bomb', 'w.zip', zip(['level.dat', 'a'], 0x7fffffff), '2 GB'], ['a renamed program', 'w.zip', new Uint8Array(Buffer.from('MZ' + 'x'.repeat(99))), 'zip'],
    ['a renamed schematic', 'w.schem', zip(['level.dat']), 'schematic'], ['another type', 'w.exe', zip(['level.dat']), 'can be'], ['a damaged zip', 'w.zip', zip(['level.dat']).slice(0, 50), 'damaged'],
  ])('refuse %s', (_, name, bytes, words) => { expect(worldProblem(name, bytes)).toContain(words); });
  it('get a harmless name', () => {
    expect(safeFileName('My "World"\r\nX-Evil: 1.zip')).toMatch(/^[\w.-]+\.zip$/);
    expect(safeFileName('../../a.zip')).toBe('a.zip');
    expect(safeFileName('ירושלים.zip')).toMatch(/^[\w.-]+$/);
  });
});

it('a body larger than allowed is cut off, even when it lies about its size', async () => {
  const body = () => new Request('https://x.test', { method: 'POST', body: new Uint8Array(2000) });
  expect(await readLimited(body(), 1000)).toBeNull();
  expect((await readLimited(body(), 2000))!.length).toBe(2000);
});
