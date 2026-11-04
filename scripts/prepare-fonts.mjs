import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import opentype from 'opentype.js';
import { subsetFont } from './subset-font.mjs';
import { toWoff } from './woff.mjs';
const common = [...new Set(Array.from(' とあるの魔術禁書目録科学超電磁砲學都標題工房学标题书录' + Array.from({length:95},(_,i)=>String.fromCharCode(32+i)).join('')))];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = { version: 1, blockSize: 512, fonts: {} };
for (const [key,name] of [['main','index'],['small','YuGothB']]) {
  const source = await readFile(`public/fonts/${name}.ttf`);
  const font = opentype.parse(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength));
  const directory = `fonts/subsets/${key}-${digest(source).slice(0,12)}`;
  await mkdir(`public/${directory}`,{recursive:true});
  async function save(name,chars) {
    const mapping = chars.map(char=>[char.codePointAt(0),font.charToGlyphIndex(char)]);
    const bytes = toWoff(subsetFont(source,mapping.map(([,id])=>id),mapping));
    const file = `${directory}/${name}.woff`;
    await writeFile(`public/${file}`,bytes);
    return { file, sha256: digest(bytes), bytes: bytes.length };
  }
  const entry = { core: await save('core',common), common: common.join(''), blocks: {} };
  const blocks = new Map();
  for (const [codepoint,glyphId] of Object.entries(font.tables.cmap.glyphIndexMap)) {
    if (!glyphId || common.includes(String.fromCodePoint(Number(codepoint)))) continue;
    const block = Math.floor(Number(codepoint)/manifest.blockSize);
    if (!blocks.has(block)) blocks.set(block,[]);
    blocks.get(block).push(String.fromCodePoint(Number(codepoint)));
  }
  for (const [block,chars] of blocks) entry.blocks[block] = await save(String(block),chars);
  manifest.fonts[key] = entry;
  console.log(`${key}: core ${(entry.core.bytes/1024).toFixed(1)} KB; ${blocks.size} on-demand blocks`);
}
await writeFile('public/fonts/manifest.json',JSON.stringify(manifest,null,2)+'\n');
