// One-time migration helper; reads the original project without changing it.
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
const source = process.argv[2];
if (!source) throw new Error('Usage: node scripts/import-fonts.mjs <original-project>');
await mkdir('public/fonts', { recursive: true });
await copyFile(join(source, 'fonts/index.ttf'), 'public/fonts/index.ttf');
await copyFile(join(source, 'icons/favicon.ico'), 'public/favicon.ico');
// Extract collection face 0 into a standalone sfnt, preserving every font table.
const ttc = await readFile(join(source, 'fonts/YuGothB.ttc'));
if (ttc.toString('ascii', 0, 4) !== 'ttcf') throw new Error('Expected TTC font');
const offset = ttc.readUInt32BE(12);
const count = ttc.readUInt16BE(offset + 4);
const headerSize = 12 + 16 * count;
let cursor = headerSize;
const tables = [];
for (let i = 0; i < count; i++) {
  const pos = offset + 12 + 16 * i;
  const length = ttc.readUInt32BE(pos + 12);
  tables.push({ record: Buffer.from(ttc.subarray(pos, pos + 16)), data: ttc.subarray(ttc.readUInt32BE(pos + 8), ttc.readUInt32BE(pos + 8) + length), dest: cursor });
  cursor += (length + 3) & ~3;
}
const font = Buffer.alloc(cursor);
ttc.copy(font, 0, offset, offset + 12);
let headOffset;
tables.forEach((table, i) => {
  table.record.writeUInt32BE(table.dest, 8);
  table.record.copy(font, 12 + 16 * i);
  table.data.copy(font, table.dest);
  if (table.record.toString('ascii', 0, 4) === 'head') headOffset = table.dest;
});
font.writeUInt32BE(0, headOffset + 8);
let checksum = 0;
for (let i = 0; i < font.length; i += 4) checksum = (checksum + font.readUInt32BE(i)) >>> 0;
font.writeUInt32BE((0xb1b0afba - checksum) >>> 0, headOffset + 8);
await writeFile('public/fonts/YuGothB.ttf', font);
console.log('Imported original fonts and icon.');
