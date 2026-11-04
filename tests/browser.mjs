import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
const browser = await chromium.launch({ headless: true, channel: 'chromium' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const base = process.env.TEST_URL || 'http://127.0.0.1:4173';
await mkdir('test-results', { recursive: true });
try {
  await page.goto(base);
  await page.locator('#download').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  assert.equal(await page.locator('#preview svg').getAttribute('viewBox'), '0 0 1937 1022');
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
  const movedGradientCheck=await page.evaluate(async data=>{
    const blob=await(await fetch('data:image/png;base64,'+data)).blob(),bitmap=await createImageBitmap(blob);
    const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
    const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;
    let count=0,error=0;
    for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]!==255)continue;
      const x=(i/4)%c.width,expected=Math.max(0,Math.min(1,((x+.5)/(c.width-1)-.3)/.4))*255;
      error+=Math.abs(pixels[i]-expected);count++;
    }
    return {count,error:error/Math.max(count,1)};
  },movedGradient);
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
  await page.waitForFunction(()=>document.querySelector('#title-position').transform.baseVal.consolidate().matrix.a===1);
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
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed: all exports, justified subtitles/shared gradient, full white outline pixels, dragging/zoom without rebuilding SVG, fixed canvas/long titles, CDN subsets, mobile and saved settings.');
} finally { await browser.close(); }
