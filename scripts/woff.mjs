import { deflateSync } from 'node:zlib';
// WOFF 1.0 wraps the original sfnt tables with lossless DEFLATE compression.
export function toWoff(sfnt) {
  const count = sfnt.readUInt16BE(4);
  let cursor = 44 + count * 20;
  const tables = [];
  for (let i = 0; i < count; i++) {
    const p = 12 + i * 16;
    const offset = sfnt.readUInt32BE(p + 8), length = sfnt.readUInt32BE(p + 12);
    const original = sfnt.subarray(offset,offset+length), compressed = deflateSync(original, { level: 9 });
    const bytes = compressed.length < length ? compressed : original;
    tables.push({ tag: sfnt.readUInt32BE(p), checksum: sfnt.readUInt32BE(p+4), length, bytes, offset: cursor });
    cursor += (bytes.length + 3) & ~3;
  }
  const output = Buffer.alloc(cursor);
  output.write('wOFF',0); output.writeUInt32BE(sfnt.readUInt32BE(0),4);
  output.writeUInt32BE(cursor,8); output.writeUInt16BE(count,12);
  output.writeUInt32BE(12+16*count+tables.reduce((sum,t)=>sum+((t.length+3)&~3),0),16);
  output.writeUInt16BE(1,20);
  tables.forEach((t,i) => {
    const p = 44 + i*20;
    output.writeUInt32BE(t.tag,p); output.writeUInt32BE(t.offset,p+4);
    output.writeUInt32BE(t.bytes.length,p+8); output.writeUInt32BE(t.length,p+12);
    output.writeUInt32BE(t.checksum,p+16); t.bytes.copy(output,t.offset);
  });
  return output;
}
