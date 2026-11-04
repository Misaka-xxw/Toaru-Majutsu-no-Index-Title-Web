import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import opentype from 'opentype.js';
import manifest from '../public/fonts/manifest.json' with { type: 'json' };
import { fetchFontAsset, createFont, CDN_BASE } from '../src/font-loader.js';
const asset = manifest.fonts.main.core;
const bytes = await readFile(`public/${asset.file}`);
const options = {baseURL:'https://workshop.example/project/',cacheStorage:null,hedgeDelay:5,timeout:100};

test('CDN is preferred, validated and persisted; subsequent loads use the local cache',async()=>{
  const entries = new Map(), requests = [];
  const cache = {match:async key=>entries.get(key)?.clone(),put:async(key,value)=>entries.set(key,value),delete:async key=>entries.delete(key)};
  const settings = {...options,hedgeDelay:1000,cacheStorage:{open:async()=>cache},fetchImpl:async url=>{requests.push(url);return new Response(bytes);}};
  const font = await fetchFontAsset(asset,settings);
  assert.ok(font.charToGlyphIndex('術')>0);
  assert.equal(requests.length,1);
  assert.equal(requests[0],CDN_BASE+asset.file);
  await fetchFontAsset(asset,{...settings,fetchImpl:()=>{throw new Error('Cache should prevent a network request');}});
  assert.equal(entries.size,1);
});
test('invalid CDN data and stalled requests fall back to the same-origin font',async()=>{
  for (const failure of ['invalid','http','timeout']) {
    const requests=[];
    const font=await fetchFontAsset(asset,{...options,fetchImpl:async(url,{signal})=>{
      requests.push(url);
      if (!url.startsWith(CDN_BASE)) return new Response(bytes);
      if (failure==='http') return new Response('unavailable',{status:503});
      if (failure==='invalid') return new Response('not a font');
      return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}));
    }});
    assert.ok(font.charToGlyphIndex('魔')>0);
    assert.equal(requests.length,2);
    assert.ok(requests[1].startsWith(options.baseURL));
  }
});
test('corrupt cache and disabled persistent storage do not prevent font loading',async()=>{
  let removed=false,requests=0;
  const cache={match:async()=>new Response('broken'),delete:async()=>{removed=true;},put:async()=>{throw new Error('Quota exceeded');}};
  await fetchFontAsset(asset,{...options,hedgeDelay:1000,cacheStorage:{open:async()=>cache},fetchImpl:async()=>{requests++;return new Response(bytes);}});
  assert.equal(removed,true); assert.equal(requests,1);
  await assert.rejects(()=>fetchFontAsset(asset,{...options,fetchImpl:async()=>new Response('offline',{status:503})}),/字体加载失败/);
});
test('dynamic Unicode subsets are deduplicated and reproduce the original full font',async()=>{
  const requests=[];
  const subset=await createFont('main',{...options,baseURL:'http://localhost:4173/',fetchImpl:async url=>{
    requests.push(url);
    return new Response(await readFile(`public/${new URL(url).pathname.slice(1)}`));
  }});
  const b=await readFile('public/fonts/index.ttf');
  const original=opentype.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
  const text='学校你好éÅとある魔術';
  await Promise.all([subset.ensure(text),subset.ensure(text)]);
  const count=requests.length;
  await subset.ensure(text);
  assert.equal(requests.length,count);
  assert.equal(new Set(requests).size,count);
  assert.ok(count>1 && count<8);
  for (const char of Array.from(text)) {
    assert.equal(subset.getPath(char,0,0,400).toPathData(),original.getPath(char,0,0,400).toPathData());
    const a=subset.charToGlyph(char),b=original.charToGlyph(char);
    assert.equal(a.advanceWidth,b.advanceWidth);
    for (const key of ['xMin','xMax','yMin','yMax']) assert.equal(a.getMetrics()[key],b.getMetrics()[key]);
  }
});
