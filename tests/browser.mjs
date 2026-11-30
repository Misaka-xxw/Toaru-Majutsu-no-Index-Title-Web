import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
const browser = await chromium.launch({ headless: true, channel: 'chromium' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const base = process.env.TEST_URL || 'http://127.0.0.1:4173';
await page.addInitScript(()=>{
  localStorage.setItem('toaru-language','zh-CN');
  if(!sessionStorage.getItem('outline-preference-seeded')){
    localStorage.setItem('toaru-workshop-v1',JSON.stringify({box:'outline',outlineWidth:12}));
    sessionStorage.setItem('outline-preference-seeded','1');
  }
});
await mkdir('test-results', { recursive: true });
try {
  await page.goto(base);
  await page.locator('#download').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  assert.equal(await page.locator('#preview svg').getAttribute('viewBox'), '0 0 1937 1022');
  assert.equal(await page.locator('#outline-width').inputValue(),'0');
  assert.equal(await page.locator('#title-composite').getAttribute('filter'),null);
  assert.ok(!(await page.locator('body').innerText()).includes('把灵感带走'));
  assert.equal(await page.locator('.intro, .about-strip, .export-heading, .stage-label').count(),0);
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true });
  const initialFonts = await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.woff')).map(r=>({name:r.name,size:r.decodedBodySize})));
  assert.equal(initialFonts.length,1);
  assert.ok(initialFonts[0].name.endsWith('/core.woff'));
  assert.ok(initialFonts[0].size<30000);
  for (const format of ['png','jpg','svg']) {
    await page.locator('#format').selectOption(format);
    await page.waitForTimeout(100);
    const downloaded = page.waitForEvent('download');
    await page.locator('#download').click();
    const download = await downloaded;
    assert.ok(download.suggestedFilename().endsWith(`.${format}`));
    const path = `test-results/export.${format}`;
    await download.saveAs(path);
    const bytes = await readFile(path);
    if (format === 'png') assert.equal(bytes.subarray(1,4).toString(), 'PNG');
    else if (format === 'jpg') assert.equal(bytes.readUInt16BE(0), 0xffd8);
    else assert.ok(bytes.toString().includes('<path'));
    if (format !== 'svg') {
      const sample = await page.evaluate(async ({ data, type }) => {
        const blob = await (await fetch(`data:${type};base64,${data}`)).blob();
        const image = await createImageBitmap(blob);
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image,0,0);
        return { width: image.width, height: image.height, pixel: [...ctx.getImageData(0,0,1,1).data] };
      }, { data: bytes.toString('base64'), type: format === 'jpg' ? 'image/jpeg' : 'image/png' });
      assert.equal(sample.width,1937); assert.equal(sample.height,1022);
      if (format === 'png') assert.equal(sample.pixel[3],0);
      else assert.deepEqual(sample.pixel,[255,255,255,255]);
    }
  }
  async function setValue(selector,value) {
    await page.locator(selector).evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
  }
  async function exportPNG(path) {
    await page.locator('#format').selectOption('png');
    await page.waitForFunction(()=>!document.querySelector('#download').disabled);
    const pending=page.waitForEvent('download');await page.locator('#download').click();
    await(await pending).saveAs(path);
    return (await readFile(path)).toString('base64');
  }
  // Raster verification: all glyphs sample one canvas gradient, rather than
  // restarting the gradient in the subtitle's scaled local coordinate system.
  await page.locator('#reset').click();
  await page.locator('[name=text1]').fill('');await page.locator('[name=text2]').fill('');
  await page.locator('[name=subtitle]').fill('IIII');
  await page.locator('[name=theme][value=custom]').check();
  await setValue('[name=color1]','#000000');await setValue('[name=color2]','#ffffff');await setValue('#angle','90');
  const gradientPNG=await exportPNG('test-results/shared-gradient.png');
  const gradientCheck=await page.evaluate(async data=>{
    const blob=await(await fetch('data:image/png;base64,'+data)).blob(),bitmap=await createImageBitmap(blob);
    const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
    const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;
    let count=0,error=0;
    for(let y=929;y<1022;y++)for(let x=622;x<1371;x++){
      const i=(y*c.width+x)*4;if(pixels[i+3]!==255)continue;
      const expected=Math.max(0,Math.min(1,((x+.5)/(c.width-1)-.3)/.4))*255;
      error+=Math.abs(pixels[i]-expected);count++;
    }
    return {count,error:error/Math.max(count,1)};
  },gradientPNG);
  assert.ok(gradientCheck.count>100&&gradientCheck.error<2,JSON.stringify(gradientCheck));
  await setValue('#offset-x','10');await setValue('#title-zoom','75');
  const movedGradient=await exportPNG('test-results/moved-gradient.png');
  const movedGradientCheck=await page.evaluate(async ({data,position})=>{
    const blob=await(await fetch('data:image/png;base64,'+data)).blob(),bitmap=await createImageBitmap(blob);
    const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
    const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;
    let count=0,error=0;
    for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]!==255)continue;
      const x=((i/4)%c.width+.5-position.x)/position.scale,expected=Math.max(0,Math.min(1,(x/(c.width-1)-.3)/.4))*255;
      error+=Math.abs(pixels[i]-expected);count++;
    }
    return {count,error:error/Math.max(count,1)};
  },{data:movedGradient,position:await page.locator('#title-position').evaluate(el=>{const m=el.transform.baseVal.consolidate().matrix;return {x:m.e,scale:m.a};})});
  assert.ok(movedGradientCheck.count>100&&movedGradientCheck.error<2,JSON.stringify(movedGradientCheck));
  await page.locator('#reset').click();await page.locator('[name=subtitle]').fill('TEST');
  const plain=await exportPNG('test-results/plain-title.png');
  await setValue('#outline-width','8');
  const outlined=await exportPNG('test-results/white-outline.png');
  const outlineCheck=await page.evaluate(async images=>{
    const arrays=[];let width,height;
    for(const data of images){
      const blob=await(await fetch('data:image/png;base64,'+data)).blob(),bitmap=await createImageBitmap(blob);
      const c=document.createElement('canvas');c.width=width=bitmap.width;c.height=height=bitmap.height;
      const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);arrays.push(ctx.getImageData(0,0,width,height).data);
    }
    let extra=0,subtitle=0,nonWhite=0;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=(y*width+x)*4;
      if(arrays[0][i+3]===0&&arrays[1][i+3]>250){
        extra++;if(x>=610&&x<=1380&&y>=925)subtitle++;
        if(arrays[1][i]<250||arrays[1][i+1]<250||arrays[1][i+2]<250)nonWhite++;
      }
    }
    return {extra,subtitle,nonWhite};
  },[plain,outlined]);
  assert.ok(outlineCheck.extra>1000&&outlineCheck.subtitle>100&&outlineCheck.nonWhite===0,JSON.stringify(outlineCheck));
  await page.screenshot({path:'test-results/outline-preview.png',fullPage:true});
  // Knockout must be applied after the complete title outline; otherwise
  // dilation paints the transparent character white again.
  let knockoutReference;
  for(const direction of ['horizontal','vertical']) {
    await page.locator('#direction').selectOption(direction);
    await setValue('#offset-x','8');await setValue('#offset-y','-3');await setValue('#title-zoom','75');
    await page.locator('#box').selectOption('white');await setValue('#outline-width','0');
    const reference=await exportPNG(`test-results/cutout-reference-${direction}.png`);
    knockoutReference=reference;
    await page.locator('#box').selectOption('alpha');
    const cutout=await exportPNG(`test-results/cutout-${direction}.png`);
    await setValue('#outline-width','8');
    const withOutline=await exportPNG(`test-results/cutout-outline-${direction}.png`);
    const check=await page.evaluate(async images=>{
      const arrays=[];
      for(const data of images){
        const blob=await(await fetch('data:image/png;base64,'+data)).blob(),bitmap=await createImageBitmap(blob);
        const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
        const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);arrays.push(ctx.getImageData(0,0,c.width,c.height).data);
      }
      let samples=0,leaks=0,outlinedLeaks=0;
      for(let i=0;i<arrays[0].length;i+=4){
        if(arrays[0][i]!==255||arrays[0][i+1]!==255||arrays[0][i+2]!==255||arrays[0][i+3]!==255)continue;
        samples++;if(arrays[1][i+3]>2)leaks++;if(arrays[2][i+3]>2)outlinedLeaks++;
      }
      return {samples,leaks,outlinedLeaks};
    },[reference,cutout,withOutline]);
    assert.ok(check.samples>1000&&check.leaks===0&&check.outlinedLeaks===0,JSON.stringify({direction,...check}));
  }
  await page.locator('[name=background][value=solid]').check();
  await setValue('[name=bgColor]','#35a1e2');
  const solidKnockout=await exportPNG('test-results/cutout-solid.png');
  const backgroundData=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=822;c.height=1860;
    const ctx=c.getContext('2d');ctx.fillStyle='#35a1e2';ctx.fillRect(0,0,c.width,c.height);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#background-file').setInputFiles({name:'test-background.png',mimeType:'image/png',buffer:Buffer.from(backgroundData,'base64')});
  await page.waitForFunction(()=>!!document.querySelector('#preview image')&&!document.querySelector('#download').disabled);
  const imageKnockout=await exportPNG('test-results/cutout-image.png');
  const backgroundCheck=await page.evaluate(async images=>{
    const arrays=[];
    for(const data of images){
      const blob=await(await fetch('data:image/png;base64,'+data)).blob(),bitmap=await createImageBitmap(blob);
      const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
      const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);arrays.push(ctx.getImageData(0,0,c.width,c.height).data);
    }
    let samples=0,mismatches=0;
    for(let i=0;i<arrays[0].length;i+=4){
      if(arrays[0][i]!==255||arrays[0][i+1]!==255||arrays[0][i+2]!==255||arrays[0][i+3]!==255)continue;
      samples++;
      for(const a of arrays.slice(1))if(a[i]!==53||a[i+1]!==161||a[i+2]!==226||a[i+3]!==255)mismatches++;
    }
    return {samples,mismatches};
  },[knockoutReference,solidKnockout,imageKnockout]);
  assert.ok(backgroundCheck.samples>1000&&backgroundCheck.mismatches===0,JSON.stringify(backgroundCheck));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('toaru-workshop-v1')).outlineWidth),0);
  await page.reload();await page.waitForFunction(()=>!document.querySelector('#download').disabled);
  assert.equal(await page.locator('#outline-width').inputValue(),'0');
  assert.equal(await page.locator('#title-composite').getAttribute('filter'),null);
  await page.locator('#reset').click();
  await page.locator('[data-example=science]').click();
  assert.equal(await page.locator('[name=text2]').inputValue(),'超電磁砲');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'science');
  await page.locator('[name=subtitle]').fill('railgun');
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  await page.locator('#direction').selectOption('vertical');
  await page.locator('#scale').selectOption('2');
  await page.waitForFunction(() => document.querySelector('#dimensions').textContent === '1644 × 3720');
  assert.equal(await page.locator('#angle').inputValue(),'135');
  await page.screenshot({ path: 'test-results/vertical.png', fullPage: true });
  async function checkSubtitle() {
    const inside = await page.evaluate(()=>{
      const small=document.querySelector('#subtitle').getBoundingClientRect();
      const art=document.querySelector('#preview svg').getBoundingClientRect();
      return small.width>0 && small.height>0 && small.left>=art.left-1 && small.right<=art.right+1 && small.top>=art.top-1 && small.bottom<=art.bottom+1;
    });
    assert.ok(inside,'Subtitle must stay inside the exported art');
  }
  await checkSubtitle();
  await page.locator('[name=subtitle]').fill('学'.repeat(24));
  await page.waitForFunction(()=>!document.querySelector('#download').disabled);
  await checkSubtitle();
  await page.screenshot({path:'test-results/subtitle-vertical-long.png',fullPage:true});
  await page.locator('#direction').selectOption('horizontal');
  await page.waitForFunction(()=>!document.querySelector('#download').disabled);
  await checkSubtitle();
  await page.screenshot({path:'test-results/subtitle-horizontal-long.png',fullPage:true});
  await page.locator('[name=text1]').fill('你好');
  await page.locator('[name=text2]').fill('世界和平');
  await page.waitForFunction(()=>!document.querySelector('#download').disabled);
  assert.ok(!(await page.locator('#notice').textContent()).includes('不含'));
  assert.ok((await page.locator('#preview path').count())>10);
  await page.locator('[name=background][value=image]').check();
  await page.locator('#background-file').setInputFiles('test-results/export.png');
  await page.waitForFunction(() => !!document.querySelector('#preview image'));
  assert.ok(await page.locator('[name=dragEnabled]').isChecked());
  const dimensionsBefore=await page.locator('#dimensions').textContent();
  await page.evaluate(()=>{window.testSVG=document.querySelector('#preview svg');window.testImage=document.querySelector('#preview image');window.testImageHref=window.testImage.getAttribute('href');});
  const rect=await page.locator('#preview svg').boundingBox();
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.mouse.down();await page.mouse.move(rect.x+rect.width/2+60,rect.y+rect.height/2+25,{steps:8});await page.mouse.up();
  assert.ok(Math.abs(Number(await page.locator('#offset-x').inputValue()))>1);
  assert.ok(await page.evaluate(()=>window.testSVG===document.querySelector('#preview svg')&&window.testImage===document.querySelector('#preview image')&&window.testImageHref===window.testImage.getAttribute('href')));
  assert.equal(await page.locator('#dimensions').textContent(),dimensionsBefore);
  await setValue('#title-zoom','70');
  await page.screenshot({path:'test-results/background-position.png',fullPage:true});
  await page.locator('#format').selectOption('png');
  await page.waitForTimeout(100);
  const imageDownload = page.waitForEvent('download');
  await page.locator('#download').click();
  await (await imageDownload).saveAs('test-results/background.png');
  await page.locator('#reset-position').click();
  assert.equal(await page.locator('#offset-x').inputValue(),'0');assert.equal(await page.locator('#title-zoom').inputValue(),'100');
  await page.locator('[name=text2]').fill('禁書目録標題工房');
  await page.waitForFunction(()=>!document.querySelector('#download').disabled);
  assert.equal(await page.locator('[name=text2]').inputValue(),'禁書目録標題工房');
  assert.equal(await page.locator('#preview svg').getAttribute('viewBox'),'0 0 1937 1022');
  assert.ok(await page.locator('#title-position').evaluate(el=>el.transform.baseVal.consolidate().matrix.a<1));
  await page.screenshot({path:'test-results/extended-title.png',fullPage:true});
  await page.locator('[name=fitExtended]').uncheck();
  await checkSubtitle();
  await page.locator('#reset').click();
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  await page.locator('[name=text1]').fill('');
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  assert.ok(!(await page.locator('#preview').innerHTML()).includes('NaN'));
  await page.locator('[name=text1]').fill('😀');
  await page.waitForFunction(() => document.querySelector('#notice').textContent.includes('😀'));
  assert.ok(await page.locator('#download').isDisabled());
  await page.locator('#reset').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
  await page.reload();
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  assert.equal(await page.locator('[name=text1]').inputValue(),'魔術');
  // A portrait image must retain its original pixel dimensions and all four corners.
  const portrait=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=640;c.height=960;
    const ctx=c.getContext('2d');ctx.fillStyle='#eeeeee';ctx.fillRect(0,0,640,960);
    for(const [x,y,color] of [[0,0,'#ff0000'],[624,0,'#00ff00'],[0,944,'#0000ff'],[624,944,'#ffff00']]){
      ctx.fillStyle=color;ctx.fillRect(x,y,16,16);
    }
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#background-file').setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:Buffer.from(portrait,'base64')});
  await page.waitForFunction(()=>document.querySelector('#preview svg')?.getAttribute('viewBox')==='0 0 640 960'&&!document.querySelector('#download').disabled);
  await setValue('#title-zoom','30');
  const portraitPNG=await exportPNG('test-results/portrait-original.png');
  const corners=await page.evaluate(async data=>{
    const bitmap=await createImageBitmap(await(await fetch('data:image/png;base64,'+data)).blob());
    const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
    const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);
    return {width:c.width,height:c.height,colors:[[4,4],[635,4],[4,955],[635,955]].map(([x,y])=>[...ctx.getImageData(x,y,1,1).data])};
  },portraitPNG);
  assert.deepEqual(corners,{width:640,height:960,colors:[[255,0,0,255],[0,255,0,255],[0,0,255,255],[255,255,0,255]]});
  await page.locator('[name=background][value=transparent]').check();
  await setValue('#outline-width','12');await setValue('#title-zoom','75');
  for(const [x,y] of [[100,100],[-100,-100],[100,-100],[-100,100]]){
    await setValue('#offset-x',String(x));await setValue('#offset-y',String(y));
    await page.waitForTimeout(40);
    assert.ok(await page.locator('#title-position').evaluate(el=>{
      const b=el.getBBox(),m=el.transform.baseVal.consolidate().matrix,v=el.ownerSVGElement.viewBox.baseVal;
      return b.x*m.a+m.e>=12-0.01&&b.y*m.d+m.f>=12-0.01&&(b.x+b.width)*m.a+m.e<=v.width-12+0.01&&(b.y+b.height)*m.d+m.f<=v.height-12+0.01;
    }),'Moved horizontal title and outline must remain entirely inside the canvas');
  }
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed: default-off outline, transparent knockout with/without outline and backgrounds, all exports, shared gradient, drag/zoom, fixed canvas, compact desktop/mobile and cached settings.');
} finally { await browser.close(); }
