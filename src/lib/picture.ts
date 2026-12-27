/** Cameras and phones write their maker into a photo. Screenshots of a game never have one. */
export function fromCamera(b: Uint8Array): boolean {
  if (b[0] !== 0xff || b[1] !== 0xd8) return false;
  for (let i = 2; i + 10 < b.length && b[i] === 0xff && b[i + 1] !== 0xda; i += 2 + ((b[i + 2] << 8) | b[i + 3])) {
    if (b[i + 1] !== 0xe1 || String.fromCharCode(...b.subarray(i + 4, i + 8)) !== 'Exif') continue;
    const v = new DataView(b.buffer, b.byteOffset + i + 10, b.length - i - 10);
    try {
      const small = v.getUint16(0) === 0x4949;
      const at = v.getUint32(4, small);
      for (let n = 0; n < v.getUint16(at, small); n++) if (v.getUint16(at + 2 + n * 12, small) === 0x010f) return v.getUint32(at + 6 + n * 12, small) > 1;
    } catch { return false; }
  }
  return false;
}
