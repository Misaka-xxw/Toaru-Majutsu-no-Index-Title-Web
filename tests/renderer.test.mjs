import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { defaults, normalize, layouts, gradientVector, makeSVG } from '../src/renderer.js';
import { toWoff } from '../scripts/woff.mjs';
function font(path) {
  const b = readFileSync(path);
  return opentype.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
}
const fonts = { main: font('public/fonts/index.ttf'), small: font('public/fonts/YuGothB.ttf') };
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
