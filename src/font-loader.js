import opentype from 'opentype.js';
import manifest from '../public/fonts/manifest.json' with { type: 'json' };

// Immutable tag: changing application code never invalidates the font cache.
export const CDN_BASE = 'https://cdn.jsdmirror.com/gh/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web@font-assets-v1/public/';
const cacheName = 'toaru-font-subsets-v1';
async function verify(bytes, expected) {
  const hash = await crypto.subtle.digest('SHA-256',bytes);
  const hex = [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
  if (hex !== expected) throw new Error('字体校验失败');
  return opentype.parse(bytes,{lowMemory:true});
}
export async function fetchFontAsset(asset, options = {}) {
  const baseURL = options.baseURL || document.baseURI;
  const fetcher = options.fetchImpl || fetch;
  const storage = options.cacheStorage === undefined ? globalThis.caches : options.cacheStorage;
  const localURL = new URL(asset.file,baseURL).href;
  let cache;
  try {
    cache = await storage?.open(cacheName);
    const cached = await cache?.match(localURL);
    if (cached) return await verify(await cached.arrayBuffer(),asset.sha256);
  } catch { try { await cache?.delete(localURL); } catch {} }
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(baseURL).hostname);
  const urls = local ? [localURL] : [CDN_BASE+asset.file,localURL];
  const controllers = urls.map(()=>new AbortController());
  const tasks = urls.map(async (url,i) => {
    if (i) await new Promise(resolve=>setTimeout(resolve,options.hedgeDelay ?? 1200));
    const controller = controllers[i];
    const timer = setTimeout(()=>controller.abort(),options.timeout ?? 15000);
    try {
      if (controller.signal.aborted) throw new DOMException('Aborted','AbortError');
      const response = await fetcher(url,{signal:controller.signal,mode:'cors',credentials:'omit'});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      const font = await verify(bytes,asset.sha256);
      return {font,bytes};
    } finally { clearTimeout(timer); }
  });
  try {
    const {font,bytes} = await Promise.any(tasks);
    controllers.forEach(controller=>controller.abort());
    // Cache only validated bytes; storage restrictions must not break rendering.
    try { await cache?.put(localURL,new Response(bytes,{headers:{'Content-Type':'font/woff'}})); } catch {}
    return font;
  } catch { throw new Error('字体加载失败，请检查网络后重试。'); }
  finally { controllers.forEach(controller=>controller.abort()); }
}

export async function createFont(key, options) {
  const entry = manifest.fonts[key];
  const core = await fetchFontAsset(entry.core, options);
  const blocks = new Map(), pending = new Map(), common = new Set(Array.from(entry.common));
  const blockId = char=>Math.floor(char.codePointAt(0)/manifest.blockSize);
  const source = char=>common.has(char) ? core : blocks.get(blockId(char)) || core;
  return {
    unitsPerEm: core.unitsPerEm, ascender: core.ascender, descender: core.descender,
    charToGlyphIndex: char=>source(char).charToGlyphIndex(char),
    charToGlyph: char=>source(char).charToGlyph(char),
    getPath: (char,...args)=>source(char).getPath(char,...args),
    async ensure(text) {
      const ids = new Set(Array.from(text).filter(char=>!common.has(char) && entry.blocks[blockId(char)]).map(blockId));
      await Promise.all([...ids].map(async id=>{
        if (blocks.has(id)) return;
        if (!pending.has(id)) {
          pending.set(id,fetchFontAsset(entry.blocks[id],options).then(font=>{blocks.set(id,font);}).finally(()=>pending.delete(id)));
        }
        await pending.get(id);
      }));
    },
  };
}
