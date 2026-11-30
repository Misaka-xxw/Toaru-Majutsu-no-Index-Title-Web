import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,channel:'chromium'});
try{
 const page=await browser.newPage({locale:'ko-KR'}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:4173');
 await page.waitForFunction(()=>!document.querySelector('#download').disabled);
 assert.equal(await page.locator('html').getAttribute('lang'),'ko');
 const title=await page.locator('[name=text1]').inputValue();
 const svg=await page.locator('#preview').innerHTML();
 for(const [language,label]of [['en','Download image'],['ja','画像をダウンロード'],['zh-TW','下載圖片'],['ko','이미지 다운로드'],['zh-CN','下载图片']]){
  await page.locator('#language').selectOption(language);
  await page.waitForFunction(label=>document.querySelector('#download').textContent.includes(label),label);
  assert.equal(await page.locator('html').getAttribute('lang'),language);
  assert.equal(await page.locator('[name=text1]').inputValue(),title);
  assert.equal(await page.locator('#preview').innerHTML(),svg);
 }
 await page.locator('#language').selectOption('en');
 await page.locator('#format').selectOption('jpg');
 await page.waitForFunction(()=>document.querySelector('#export-note').textContent.includes('JPG fills'));
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#download').disabled);
 assert.equal(await page.locator('#language').inputValue(),'en');
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);
 console.log('i18n: five languages, browser detection, persistence, dynamic messages, unchanged title/SVG and mobile layout passed.');
}finally{await browser.close();}
