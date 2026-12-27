/** Builds a small uncompressed zip, enough for the checks to read. */
export function zip(names: string[], unpacked = 5, trick: 'locked' | 'link' | 'two names' | null = null): Uint8Array<ArrayBuffer> {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let at = 0;
  for (const name of names) {
    const n = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt32LE(5, 18); local.writeUInt32LE(unpacked, 22); local.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt32LE(5, 20); c.writeUInt32LE(unpacked, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    if (trick === 'locked') c.writeUInt16LE(1, 8);
    if (trick === 'link') c.writeUInt16LE(0xa1ff, 40);
    parts.push(local, trick === 'two names' ? Buffer.from(name.replace(/.$/, 'X')) : n, Buffer.from('hello'));
    central.push(c, n);
    at += 30 + n.length + 5;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(names.length, 8); end.writeUInt16LE(names.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...parts, dir, end]));
}
