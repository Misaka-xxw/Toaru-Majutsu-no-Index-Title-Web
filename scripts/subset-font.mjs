// Retain original TrueType glyph IDs, metrics, hinting and outline bytes.
// Only unused glyf data is removed; composite glyph dependencies are kept.
export function subsetFont(source, glyphIds, mapping) {
  const tables = new Map();
  for (let i = 0; i < source.readUInt16BE(4); i++) {
    const p = 12 + i * 16;
    const tag = source.toString('ascii', p, p + 4);
    tables.set(tag, Buffer.from(source.subarray(source.readUInt32BE(p + 8), source.readUInt32BE(p + 8) + source.readUInt32BE(p + 12))));
  }
  const count = tables.get('maxp').readUInt16BE(4);
  const shortLoca = tables.get('head').readInt16BE(50) === 0;
  const loca = tables.get('loca'), glyf = tables.get('glyf');
  const offset = id => shortLoca ? loca.readUInt16BE(id * 2) * 2 : loca.readUInt32BE(id * 4);
  const kept = new Set();
  function keep(id) {
    if (kept.has(id)) return;
    kept.add(id);
    const start = offset(id), end = offset(id + 1);
    if (start === end || glyf.readInt16BE(start) >= 0) return;
    let p = start + 10, flags;
    do {
      flags = glyf.readUInt16BE(p);
      keep(glyf.readUInt16BE(p + 2));
      p += 4 + (flags & 1 ? 4 : 2);
      if (flags & 8) p += 2;
      else if (flags & 64) p += 4;
      else if (flags & 128) p += 8;
    } while (flags & 32);
  }
  keep(0);
  for (const id of glyphIds) keep(id);
  const newLoca = Buffer.alloc((count + 1) * 4), chunks = [];
  let cursor = 0;
  for (let id = 0; id < count; id++) {
    newLoca.writeUInt32BE(cursor, id * 4);
    if (!kept.has(id)) continue;
    const data = glyf.subarray(offset(id), offset(id + 1));
    const padded = Buffer.alloc((data.length + 3) & ~3);
    data.copy(padded); chunks.push(padded); cursor += padded.length;
  }
  newLoca.writeUInt32BE(cursor, count * 4);
  tables.set('glyf', Buffer.concat(chunks)); tables.set('loca', newLoca);
  const metrics = tables.get('hmtx'), metricCount = tables.get('hhea').readUInt16BE(34);
  const newMetrics = Buffer.alloc(count*4);
  for (const id of kept) {
    const advance = metrics.readUInt16BE(Math.min(id,metricCount-1)*4);
    const bearing = metrics.readInt16BE(id<metricCount ? id*4+2 : metricCount*4+(id-metricCount)*2);
    newMetrics.writeUInt16BE(advance,id*4); newMetrics.writeInt16BE(bearing,id*4+2);
  }
  tables.set('hmtx',newMetrics); tables.get('hhea').writeUInt16BE(count,34);
  if (mapping) {
    const entries = [...mapping].filter(([,id])=>id>0).sort(([a],[b])=>a-b);
    const cmap = Buffer.alloc(28+entries.length*12);
    cmap.writeUInt16BE(1,2); cmap.writeUInt16BE(3,4); cmap.writeUInt16BE(10,6); cmap.writeUInt32BE(12,8);
    cmap.writeUInt16BE(12,12); cmap.writeUInt32BE(cmap.length-12,16); cmap.writeUInt32BE(entries.length,24);
    entries.forEach(([codepoint,id],i)=>{
      const p = 28+i*12;
      cmap.writeUInt32BE(codepoint,p); cmap.writeUInt32BE(codepoint,p+4); cmap.writeUInt32BE(id,p+8);
    });
    tables.set('cmap',cmap);
  }
  tables.get('head').writeInt16BE(1, 50);
  tables.get('head').writeUInt32BE(0, 8);
  // Single-character path rendering does not use shaping or vertical tables.
  for (const tag of ['DSIG','GSUB','GPOS','GDEF','BASE','vhea','vmtx']) tables.delete(tag);
  const post = Buffer.from(tables.get('post').subarray(0, 32));
  post.writeUInt32BE(0x00030000, 0); tables.set('post', post);
  const records = [...tables].sort(([a],[b]) => a.localeCompare(b, 'en'));
  const num = records.length, power = 2 ** Math.floor(Math.log2(num));
  cursor = 12 + num * 16;
  const size = cursor + records.reduce((n,[,data]) => n + ((data.length + 3) & ~3), 0);
  const output = Buffer.alloc(size);
  source.copy(output,0,0,4);
  output.writeUInt16BE(num,4); output.writeUInt16BE(power*16,6);
  output.writeUInt16BE(Math.log2(power),8); output.writeUInt16BE(num*16-power*16,10);
  let head;
  function checksum(bytes) {
    let sum = 0;
    for (let i=0; i<bytes.length; i+=4) {
      let word = 0;
      for (let j=0; j<4; j++) word = (word * 256 + (bytes[i+j] || 0)) >>> 0;
      sum = (sum + word) >>> 0;
    }
    return sum;
  }
  records.forEach(([tag,data],i) => {
    const p = 12 + i*16;
    output.write(tag,p,4,'ascii'); output.writeUInt32BE(checksum(data),p+4);
    output.writeUInt32BE(cursor,p+8); output.writeUInt32BE(data.length,p+12);
    data.copy(output,cursor);
    if (tag === 'head') head = cursor;
    cursor += (data.length+3)&~3;
  });
  output.writeUInt32BE((0xb1b0afba-checksum(output))>>>0,head+8);
  return output;
}
