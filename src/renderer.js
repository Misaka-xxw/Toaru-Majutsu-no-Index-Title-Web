// Main-title geometry ported from titleGenerator.py (GPL-3.0).
export const layouts = {
  horizontal: {
    width: 1937, height: 1022, angle: 155,
    xy: [[-.4189,-.2725],[-.2630,-.2079],[-.1631,-.2920],[.0100,-.2607],[.2235,-.2162],[.4091,-.2118],[-.3170,.2392],[-.0836,.1898],[.1153,.1815],[.3273,.2255]],
    size: [.4471,.3023,.2084,.4784,.3757,.3297,.5000,.3992,.4099,.5430], rect: [.258,.48],
  },
  vertical: {
    width: 822, height: 1860, angle: 135,
    xy: [[.2537,-.4113],[.3571,-.2560],[.1655,-.1974],[.2695,-.04839],[.2713,.1401],[.2707,.3025],[-.2257,-.1608],[-.1429,.03468],[-.1758,.1928],[-.2215,.3863]],
    size: [.22,.13,.12,.2,.19,.175,.22,.17,.18,.24], rect: [.5267,.2333],
  },
};
export const defaults = {
  text1: '魔術', text2: '禁書目録', subtitle: '', subtitleAlign: 'justify',
  direction: 'horizontal', theme: 'magic', color1: '#07098a', color2: '#3faed4', angle: 155,
  box: 'white', outlineWidth: 0, background: 'transparent', bgColor: '#ffffff',
  offsetX: 0, offsetY: 0, titleZoom: 100, fitExtended: true, dragEnabled: false,
  scale: 1, format: 'png',
};
const clamp = (value, min, max, fallback=0) => Number.isFinite(Number(value)) ? Math.max(min,Math.min(max,Number(value))) : fallback;
export function normalize(input) {
  const value = {...defaults,...input};
  value.direction = value.direction === 'vertical' ? 'vertical' : 'horizontal';
  if (!['magic','science','custom'].includes(value.theme)) value.theme = 'magic';
  value.text1 = Array.from(String(value.text1)).slice(0,2).join('');
  value.text2 = Array.from(String(value.text2)).slice(0,16).join('');
  value.subtitle = Array.from(String(value.subtitle)).slice(0,64).join('');
  value.subtitleAlign = value.subtitleAlign === 'center' ? 'center' : 'justify';
  value.angle = clamp(value.angle,0,360);
  value.scale = [1,2,3].includes(Number(value.scale)) ? Number(value.scale) : 1;
  value.offsetX = clamp(value.offsetX,-100,100);
  value.offsetY = clamp(value.offsetY,-100,100);
  value.titleZoom = clamp(value.titleZoom,10,150,100);
  value.outlineWidth = clamp(value.outlineWidth,0,30);
  value.fitExtended = value.fitExtended === true || value.fitExtended === 'on';
  value.dragEnabled = value.dragEnabled === true || value.dragEnabled === 'on';
  for (const key of ['color1','color2','bgColor']) if (!/^#[0-9a-f]{6}$/i.test(value[key])) value[key] = defaults[key];
  // Old box-only outline preferences must never enable the new title outline.
  if (value.box === 'outline') value.box = 'white';
  if (!['white','alpha'].includes(value.box)) value.box = 'white';
  if (!['transparent','solid','image'].includes(value.background)) value.background = 'transparent';
  if (!['png','jpg','svg'].includes(value.format)) value.format = 'png';
  return value;
}
export function gradientVector(width,height,angle) {
  const dx = Math.sin(angle*Math.PI/180), dy = Math.cos(angle*Math.PI/180);
  const offsets = [0,(width-1)*dx,(height-1)*dy,(width-1)*dx+(height-1)*dy];
  const min = Math.min(...offsets), max = Math.max(...offsets);
  return {x1:dx*min,y1:dy*min,x2:dx*max,y2:dy*max};
}
export function palette(state) {
  return state.theme === 'science' ? ['#e60020','#f29038'] : state.theme === 'magic' ? ['#07098a','#3faed4'] : [state.color1,state.color2];
}
function union(bounds,box) {
  bounds.x1=Math.min(bounds.x1,box.x1); bounds.y1=Math.min(bounds.y1,box.y1);
  bounds.x2=Math.max(bounds.x2,box.x2); bounds.y2=Math.max(bounds.y2,box.y2);
}
const emptyBounds = () => ({x1:Infinity,y1:Infinity,x2:-Infinity,y2:-Infinity});

export function layoutSubtitle(text,font,direction,options={}) {
  const {width:w,height:h} = layouts[direction], horizontal=direction==='horizontal';
  const extra = options.extra || 0;
  const baseSize=horizontal?92:68;
  const region=horizontal
    ? {x:622,y:929,width:726+extra,height:92}
    : {x:w*.005,y:878,width:w*.0777,height:555+extra};
  const ratio=baseSize/font.unitsPerEm, glyphs=[], bounds=emptyBounds();
  let cursor=0;
  // Trim only exterior whitespace so the first/last visible glyph meet the ends.
  for (const char of Array.from(text.trim())) {
    const glyph=font.charToGlyph(char), m=glyph.getMetrics();
    const x=horizontal?cursor:-(m.xMin+m.xMax)/2*ratio;
    const y=horizontal?0:cursor+(m.yMin+m.yMax)/2*ratio;
    glyphs.push({char,x,y,m});
    if(char.trim()) union(bounds,{x1:x+m.xMin*ratio,x2:x+m.xMax*ratio,y1:y-m.yMax*ratio,y2:y-m.yMin*ratio});
    cursor+=horizontal?glyph.advanceWidth*ratio+baseSize*.12:baseSize*1.2;
  }
  if(!Number.isFinite(bounds.x1)) return null;
  const width=bounds.x2-bounds.x1,height=bounds.y2-bounds.y1;
  const scale=Math.min(1,region.width/Math.max(width,1),region.height/Math.max(height,1));
  const justify=options.align!=='center' && glyphs.length>1;
  const spare=horizontal?region.width-width*scale:region.height-height*scale;
  const gap=justify?Math.max(0,spare)/(glyphs.length-1):0;
  const tx=region.x-bounds.x1*scale+(horizontal&&justify?0:(region.width-width*scale)/2);
  const ty=region.y-bounds.y1*scale+(!horizontal&&justify?0:(region.height-height*scale)/2);
  const final=emptyBounds();
  glyphs.forEach((g,i)=>{
    g.x=g.x*scale+tx+(horizontal?i*gap:0);
    g.y=g.y*scale+ty+(horizontal?0:i*gap);
    if(g.char.trim()) union(final,{x1:g.x+g.m.xMin*ratio*scale,x2:g.x+g.m.xMax*ratio*scale,y1:g.y-g.m.yMax*ratio*scale,y2:g.y-g.m.yMin*ratio*scale});
    delete g.m;
  });
  // Paths use final canvas coordinates, never a local SVG scale/translation.
  // This is essential for a single shared gradient across both title sizes.
  return {glyphs,size:baseSize*scale,baseSize,scale,region,bounds:{x:final.x1,y:final.y1,width:final.x2-final.x1,height:final.y2-final.y1}};
}

// Cache the expensive font-to-path work. Position, gradient and outline changes
// reuse geometry; the bounded cache cannot grow with every slider/drag event.
const geometryCaches = new WeakMap();
function geometry(state,fonts) {
  let cache=geometryCaches.get(fonts.main);
  if(!cache){cache=new Map();geometryCaches.set(fonts.main,cache);}
  const key=JSON.stringify([state.text1,state.text2,state.subtitle,state.subtitleAlign,state.direction]);
  if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit;}
  const l=layouts[state.direction],{width:w,height:h}=l;
  const chars=[...Array.from('とある'),...Array.from(state.text1),...Array(2-Array.from(state.text1).length).fill(' '),'の',...Array.from(state.text2)];
  const bounds=emptyBounds(),missing=new Set();
  let body='',boxed='',rectangle='';
  const check=(font,char)=>{if(char.trim()&&!font.charToGlyphIndex(char))missing.add(char);};
  const extensionStep=h*l.size[9]*1.04;
  chars.forEach((char,i)=>{
    const slot=Math.min(i,9),size=Math.trunc(h*l.size[slot]);
    const [rx,ry]=l.xy[slot];
    const shift=Math.max(0,i-9)*extensionStep;
    const cx=w/2+rx*w+(state.direction==='horizontal'?shift:0);
    const cy=h/2+ry*h+(state.direction==='vertical'?shift:0);
    check(fonts.main,char);
    const glyph=fonts.main.charToGlyph(char),metrics=glyph.getMetrics(),ratio=size/fonts.main.unitsPerEm;
    const left=Math.min(0,Math.floor(metrics.xMin*ratio));
    const right=Math.max(Math.round(glyph.advanceWidth*ratio),Math.ceil(metrics.xMax*ratio));
    const x=Math.trunc(cx-(right-left)/2),y=Math.trunc(cy-size/2);
    const baseline=y+Math.ceil(fonts.main.ascender*size/fonts.main.unitsPerEm);
    const path=fonts.main.getPath(char,x,baseline,size,{kerning:false});
    const markup=`<path d="${path.toPathData(3)}"/>`;
    if(char.trim())union(bounds,path.getBoundingBox());
    if(i===6){
      const ax=Math.trunc(cx),ay=Math.trunc(cy),rw=l.rect[0]*w,rh=l.rect[1]*h;
      rectangle=`<rect x="${ax-rw/2}" y="${ay-rh/2}" width="${rw}" height="${rh}"/>`;
      union(bounds,{x1:ax-rw/2,y1:ay-rh/2,x2:ax+rw/2,y2:ay+rh/2});
      boxed=markup;
    } else body+=markup;
  });
  if(state.subtitle.trim()){
    Array.from(state.subtitle).forEach(char=>check(fonts.small,char));
    const small=layoutSubtitle(state.subtitle,fonts.small,state.direction,{align:state.subtitleAlign,extra:Math.max(0,Array.from(state.text2).length-4)*extensionStep});
    if(small){
      body+=`<g id="subtitle">${small.glyphs.map(({char,x,y})=>`<path d="${fonts.small.getPath(char,x,y,small.size,{kerning:false}).toPathData(3)}"/>`).join('')}</g>`;
      union(bounds,{x1:small.bounds.x,y1:small.bounds.y,x2:small.bounds.x+small.bounds.width,y2:small.bounds.y+small.bounds.height});
    }
  }
  const result={body,boxed,rectangle,bounds,missing:[...missing]};
  cache.set(key,result);if(cache.size>12)cache.delete(cache.keys().next().value);
  return result;
}
export function canvasSize(state,imageSize) {
  return state.background==='image' && imageSize?.width>0 && imageSize?.height>0
    ? imageSize : layouts[state.direction];
}
export function placement(raw,bounds,imageSize) {
  const state=normalize(raw),original=layouts[state.direction];
  const {width:w,height:h}=canvasSize(state,imageSize);
  let fit=1,bx=0,by=0;
  if(state.fitExtended&&Array.from(state.text2).length>4){
    const margin=24+state.outlineWidth;
    fit=Math.min(1,(w-2*margin)/Math.max(bounds.x2-bounds.x1,1),(h-2*margin)/Math.max(bounds.y2-bounds.y1,1));
    bx=w/2-(bounds.x1+bounds.x2)/2*fit;
    by=h/2-(bounds.y1+bounds.y2)/2*fit;
  }
  if(state.background==='image'&&imageSize){
    fit=Math.min(fit,w/original.width,h/original.height);
    bx=(w-original.width*fit)/2;by=(h-original.height*fit)/2;
  }
  const zoom=state.titleZoom/100,margin=Math.min(state.outlineWidth+1,w/4,h/4);
  const scale=Math.min(fit*zoom,(w-2*margin)/Math.max(bounds.x2-bounds.x1,1),(h-2*margin)/Math.max(bounds.y2-bounds.y1,1));
  const x=w/2*(1-zoom)+bx*zoom+w*state.offsetX/100;
  const y=h/2*(1-zoom)+by*zoom+h*state.offsetY/100;
  return {scale,x:clamp(x,margin-bounds.x1*scale,w-margin-bounds.x2*scale),y:clamp(y,margin-bounds.y1*scale,h-margin-bounds.y2*scale)};
}
export function gradientTransform() {
  // Share title coordinates: moving or scaling the title preserves each glyph's color.
  return 'matrix(1 0 0 1 0 0)';
}
export function makeSVG(raw,fonts,backgroundImage='',imageSize) {
  const state=normalize(raw),{width:w,height:h}=canvasSize(state,imageSize);
  const art=geometry(state,fonts),position=placement(state,art.bounds,imageSize);
  const original=layouts[state.direction];
  const vector=gradientVector(original.width,original.height,state.angle),[color1,color2]=palette(state);
  let bg=state.background==='solid'?`<rect id="canvas-background" width="${w}" height="${h}" fill="${state.bgColor}"/>`:'';
  if(state.background==='image'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(backgroundImage))bg=`<image href="${backgroundImage}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*state.scale}" height="${h*state.scale}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="gradient" gradientUnits="userSpaceOnUse" gradientTransform="${gradientTransform(position)}" ${Object.entries(vector).map(([k,v])=>`${k}="${v}"`).join(' ')}><stop offset="0" stop-color="${color1}"/><stop offset=".3" stop-color="${color1}"/><stop offset=".7" stop-color="${color2}"/><stop offset="1" stop-color="${color2}"/></linearGradient><mask id="cutout" mask-type="luminance" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="0" y="0" width="${w}" height="${h}" fill="white"/><g id="cutout-position" fill="black" transform="translate(${position.x} ${position.y}) scale(${position.scale})">${art.boxed}</g></mask><filter id="white-outline" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="${state.outlineWidth}" result="expanded"/><feFlood flood-color="white"/><feComposite in2="expanded" operator="in"/><feComposite in="SourceGraphic" operator="over"/></filter></defs>${bg}<g id="title-composite"${state.box==='alpha'?' mask="url(#cutout)"':''}${state.outlineWidth?` filter="url(#white-outline)"`:''}><g id="title-position" transform="translate(${position.x} ${position.y}) scale(${position.scale})"><g fill="url(#gradient)">${art.body}${art.rectangle}</g>${state.box!=='alpha'?`<g fill="white">${art.boxed}</g>`:''}</g></g></svg>`;
  return {svg,width:w*state.scale,height:h*state.scale,missing:art.missing,geometryBounds:art.bounds};
}
