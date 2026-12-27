// Is this file really a Minecraft world or schematic? Asked in the upload form
// and again on the server, by looking inside the file.
const MB = 1024 * 1024;
export const WORLD_ACCEPT = '.zip,.mcworld,.schem,.schematic,.litematic';
const WORLD_TYPES = /\.(zip|mcworld|schem|schematic|litematic)$/i;
const SCHEMATIC = /\.(schem|schematic|litematic)$/i;
const RISKY = /\.(exe|dll|bat|cmd|com|scr|msi|ps1|vbs|js|jse|wsf|hta|jar|class|sh|app|dmg|pkg|deb|apk|lnk|url|html?|svg|py|php|docm|xlsm|pptm|cpl|pif|vbe|wsh|psm1|reg|scf|inf|xll|appx|msix|iso|img|cab|rar|7z)$/i;

/** Returns what is wrong in one sentence, or null when the file is fine. */
export async function worldProblem(name: string, b: Uint8Array<ArrayBuffer>): Promise<string | null> {
  if (!WORLD_TYPES.test(name)) return 'World files can be .zip, .mcworld, .schem, .schematic or .litematic.';
  if (SCHEMATIC.test(name)) return (await isSchematic(b)) ? null : 'This does not look like a Minecraft schematic.';
  if (b[0] !== 0x50 || b[1] !== 0x4b || b[2] !== 3 || b[3] !== 4) return 'This does not look like a zip file.';
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let end = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65_557); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) return 'This zip file is damaged.';
  const count = v.getUint16(end + 10, true);
  let at = v.getUint32(end + 16, true);
  if (!count || count > 20_000) return 'This zip file is empty or has too many files.';
  let unpacked = 0;
  let level = false;
  let blocks = false;
  let schematic = false;
  const text = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (at + 46 > b.length || v.getUint32(at, true) !== 0x02014b50) return 'This zip file is damaged.';
    if (v.getUint16(at + 8, true) & 1) return 'This zip file is locked with a password, so we cannot look inside.';
    // On Unix a zip can hold links that point outside its own folder.
    if ((v.getUint16(at + 40, true) & 0xf000) === 0xa000) return 'This zip file has links inside. Zip the plain world folder.';
    unpacked += v.getUint32(at + 24, true);
    const len = v.getUint16(at + 28, true);
    const file = text.decode(b.subarray(at + 46, at + 46 + len));
    // The name in the list and at the file itself must agree, or programs could see different files than we do.
    const start = v.getUint32(at + 42, true);
    if (start + 30 + len > b.length || v.getUint32(start, true) !== 0x04034b50 || v.getUint16(start + 26, true) !== len || text.decode(b.subarray(start + 30, start + 30 + len)) !== file) return 'This zip file is damaged.';
    if (/(^|[\\/])\.\.([\\/]|$)|^[\\/]|^[a-z]:/i.test(file)) return 'This zip file has unsafe paths inside.';
    if (RISKY.test(file)) return `This zip has a file we do not allow: ${file.split(/[\\/]/).pop()!.slice(0, 60)}`;
    if (/(^|\/)level\.dat$/i.test(file)) level = true;
    // Java keeps its blocks in region files, Bedrock in a folder called db.
    if (/\.(mca|mcr)$|(^|\/)db\/[^/]+$/i.test(file)) blocks = true;
    if (SCHEMATIC.test(file)) schematic = true;
    at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  if (unpacked > 2_000 * MB) return 'This zip file unpacks to more than 2 GB.';
  return schematic || (level && blocks) ? null : 'We found no Minecraft world inside. Zip the whole world folder, with level.dat and the region or db folder in it.';
}

/** Schematics are compressed game data: a list of named values that starts with a compound tag. */
async function isSchematic(b: Uint8Array<ArrayBuffer>): Promise<boolean> {
  if (b[0] !== 0x1f || b[1] !== 0x8b) return false;
  try {
    const reader = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    let head = '';
    let first = -1;
    for (let read = 0; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      if (first < 0) first = value[0];
      if (first !== 10) break;
      read += value.length;
      head = head.slice(-20) + new TextDecoder('latin1').decode(value);
      // The names we look for can stand after a long block list. Past the limit the first tag has to do.
      if (/\0\x05Width|\0\x07Regions/.test(head) || read > 4 * MB) { await reader.cancel(); return true; }
    }
    await reader.cancel();
  } catch { /* not a gzip file after all */ }
  return false;
}

/** Which edition a file that passed the check belongs to, or null when it cannot be told. */
export function editionOf(name: string, b: Uint8Array): 'Minecraft Java' | 'Minecraft Bedrock' | null {
  if (/\.mcworld$/i.test(name)) return 'Minecraft Bedrock';
  if (SCHEMATIC.test(name)) return 'Minecraft Java';
  // The list of names stands at the end of a zip. Java keeps region files, Bedrock a folder called db.
  const names = new TextDecoder('latin1').decode(b.subarray(Math.max(0, b.length - 4 * MB)));
  return /\.mca|\.mcr/i.test(names) ? 'Minecraft Java' : /(^|[^a-z])db\/[\w-]+/i.test(names) ? 'Minecraft Bedrock' : null;
}
