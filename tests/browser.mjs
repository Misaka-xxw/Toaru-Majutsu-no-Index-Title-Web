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
  await page.locator('[data-example=science]').click();
  assert.equal(await page.locator('[name=text2]').inputValue(),'超電磁砲');
  await page.locator('[name=subtitle]').fill('railgun');
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  await page.locator('#direction').selectOption('vertical');
  await page.locator('#scale').selectOption('2');
  await page.waitForFunction(() => document.querySelector('#dimensions').textContent === '1644 × 3720');
  assert.equal(await page.locator('#angle').inputValue(),'135');
  await page.screenshot({ path: 'test-results/vertical.png', fullPage: true });
  await page.locator('[name=background][value=image]').check();
  await page.locator('#background-file').setInputFiles('test-results/export.png');
  await page.waitForFunction(() => !!document.querySelector('#preview image'));
  await page.locator('#format').selectOption('png');
  await page.waitForTimeout(100);
  const imageDownload = page.waitForEvent('download');
  await page.locator('#download').click();
  await (await imageDownload).saveAs('test-results/background.png');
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
  console.log('Browser checks passed: desktop/mobile, all exports, subtitle, vertical/2×, local image, reset, empty text, missing glyphs, saved settings.');
} finally { await browser.close(); }
