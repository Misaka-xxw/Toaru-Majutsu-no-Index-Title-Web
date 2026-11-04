import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { defaults, normalize, layouts, gradientVector, makeSVG, layoutSubtitle } from '../src/renderer.js';
import { toWoff } from '../scripts/woff.mjs';
import { subsetFont } from '../scripts/subset-font.mjs';
function font(path) {
  const b = readFileSync(path);
  return opentype.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
}
const fonts = { main: font('public/fonts/index.ttf'), small: font('public/fonts/YuGothB.ttf') };
test('font subsets preserve exact outlines and metrics, including composite glyphs', () => {
  for (const [key,name] of [['main','index'],['small','YuGothB']]) {
    const text = 'とある魔術禁書目録科学超電磁砲學都標題工房éÅ学校测试𠮷';
    const source = fonts[key];
    const bytes = toWoff(subsetFont(readFileSync(`public/fonts/${name}.ttf`),Array.from(text).map(c=>source.charToGlyphIndex(c))));
    const subset = opentype.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
    assert.equal(subset.ascender,source.ascender);
    for (const char of Array.from(text)) {
      assert.equal(subset.getPath(char,0,0,400).toPathData(),source.getPath(char,0,0,400).toPathData());
      const a=subset.charToGlyph(char),b=source.charToGlyph(char);
      assert.equal(a.advanceWidth,b.advanceWidth);
      for (const key of ['xMin','xMax','yMin','yMax']) assert.equal(a.getMetrics()[key],b.getMetrics()[key]);
    }
    assert.ok(bytes.length < 400000);
  }
});
test('subtitles retain normal horizontal size and fit long mixed text in both directions', () => {
  const short = layoutSubtitle('Railgun',fonts.small,'horizontal');
  assert.equal(short.size,92); assert.equal(short.scale,1);
  assert.deepEqual(short.region,{x:622,y:929,width:748,height:92});
  const vertical = layoutSubtitle('超電磁砲',fonts.small,'vertical');
  assert.equal(vertical.size,68); assert.ok(vertical.size*vertical.scale<=68);
  for (const direction of ['horizontal','vertical']) {
    for (const text of ['A','i','超電磁砲','Title 工房','W'.repeat(24),'学'.repeat(24),'  title  ']) {
      const result = layoutSubtitle(text,fonts.small,direction);
      const {bounds:b,region:r}=result;
      assert.ok(b.x>=r.x-1e-6 && b.y>=r.y-1e-6);
      assert.ok(b.x+b.width<=r.x+r.width+1e-6 && b.y+b.height<=r.y+r.height+1e-6);
      // Independently measure the paths, rather than only trusting returned bounds.
      for (const {char,x,y} of result.glyphs.filter(g=>g.char.trim())) {
        const box = fonts.small.getPath(char,x,y,result.size).getBoundingBox();
        assert.ok(box.x1*result.scale+result.tx>=r.x-1e-6);
        assert.ok(box.x2*result.scale+result.tx<=r.x+r.width+1e-6);
        assert.ok(box.y1*result.scale+result.ty>=r.y-1e-6);
        assert.ok(box.y2*result.scale+result.ty<=r.y+r.height+1e-6);
      }
    }
  }
  assert.equal(layoutSubtitle('   ',fonts.small,'vertical'),null);
});
test('compressed WOFF preserves original font metrics and outlines', () => {
  for (const [key,path] of [['main','public/fonts/index.ttf'],['small','public/fonts/YuGothB.ttf']]) {
    const bytes = toWoff(readFileSync(path));
    const restored = opentype.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
    assert.equal(restored.ascender,fonts[key].ascender);
    assert.equal(restored.unitsPerEm,fonts[key].unitsPerEm);
    assert.equal(restored.getPath('魔術學都Railgun',0,0,400).toPathData(),fonts[key].getPath('魔術學都Railgun',0,0,400).toPathData());
  }
});
test('original reference dimensions, positions and glyph outlines are preserved', () => {
  assert.deepEqual([layouts.horizontal.width,layouts.horizontal.height], [1937,1022]);
  assert.deepEqual([layouts.vertical.width,layouts.vertical.height], [822,1860]);
  assert.deepEqual(layouts.horizontal.xy[6], [-.3170,.2392]);
  assert.deepEqual(layouts.vertical.rect, [.5267,.2333]);
  const horizontal = makeSVG(defaults, fonts);
  assert.equal(horizontal.width,1937);
  assert.equal(horizontal.height,1022);
  assert.deepEqual(horizontal.missing,[]);
  assert.match(horizontal.svg, /<path d="M/);
  assert.doesNotMatch(horizontal.svg, /<text|NaN|undefined/);
  assert.ok(horizontal.svg.includes('y="509.72"'));
  const vertical = makeSVG({ ...defaults, direction: 'vertical', angle: 135, scale: 3 },fonts);
  assert.equal(vertical.width,2466);
  assert.equal(vertical.height,5580);
  assert.match(vertical.svg, /viewBox="0 0 822 1860"/);
});
test('gradient projection agrees with original pixel offset normalization', () => {
  for (const angle of [0,90,135,155,180,270,360]) {
    const {x1,y1,x2,y2} = gradientVector(1937,1022,angle);
    const dx = x2-x1, dy = y2-y1;
    const factors = [[0,0],[1936,0],[0,1021],[1936,1021]].map(([x,y]) => ((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy));
    assert.ok(Math.abs(Math.min(...factors)) < 1e-10);
    assert.ok(Math.abs(Math.max(...factors)-1) < 1e-10);
  }
});
test('empty, short and supplementary Unicode text cannot overflow the layout', () => {
  for (const text1 of ['', '術','𠮷','魔術']) {
    const result = makeSVG({ ...defaults,text1,subtitle:'Title 工房' },fonts);
    assert.doesNotMatch(result.svg,/NaN|undefined/);
  }
  const value = normalize({text1:'一二三',text2:'一二三四五六',subtitle:'x'.repeat(100),scale:100,angle:-99});
  assert.equal(value.text1,'一二'); assert.equal(value.text2,'一二三四');
  assert.equal(value.subtitle.length,24); assert.equal(value.scale,1); assert.equal(value.angle,0);
});
test('SVG is self-contained and rejects injected colors and image markup', () => {
  const result = makeSVG({ ...defaults,text1:'<"',text2:'>&',theme:'custom',color1:'"/><script>alert(1)</script>',background:'image' },fonts,'"/><script/>');
  assert.doesNotMatch(result.svg, /<script|<image|<text|font-family/);
  const transparent = makeSVG({ ...defaults, box:'alpha' },fonts);
  assert.doesNotMatch(transparent.svg, /<g fill="white"/);
  assert.match(transparent.svg,/mask="url\(#cutout\)"/);
  const solid = makeSVG({ ...defaults,background:'solid',bgColor:'#123456' },fonts);
  assert.match(solid.svg,/fill="#123456"/);
  assert.ok(makeSVG({ ...defaults, text1:'😀' },fonts).missing.includes('😀'));
});
