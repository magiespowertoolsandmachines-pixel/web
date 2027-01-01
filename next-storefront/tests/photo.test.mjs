import test from 'node:test';import assert from 'node:assert/strict';import sharp from 'sharp';
import {PHOTO_WIDTHS,brandedPhoto,canSize,originalPhoto,photoLoader,photoRequest} from '../lib/photo.mjs';import {PIXEL_START,lateScripts} from '../lib/late-scripts.mjs';import {addWatermark} from '../lib/watermark.mjs';import {feedItem} from '../lib/merchant-feed.mjs';
const base='https://uqnwusplfgrziuhmvjwi.supabase.co/storage/v1/object/public/product-images/';
test('product photos get a shop address that leads back to the same original',()=>{
  for(const p of ['maggies/saw-1.jpg','total/drill.webp','a1.PNG']){const b=brandedPhoto(base+p);assert.ok(b.startsWith('/photos/'));assert.equal(originalPhoto(b.split('/').slice(2)),base+p)}
  assert.equal(brandedPhoto('/brand/magies-logo.webp'),'/brand/magies-logo.webp');assert.equal(brandedPhoto(null),null);
});
test('the photo address only opens files from the product photo folder',()=>{
  for(const s of [['v2','..','secret.jpg.webp'],['v2','x.svg.webp'],['v2','a','','b.jpg.webp'],['v0','a.jpg.webp'],['v2'],[]])assert.equal(originalPhoto(s),null);
});
test('the logo is added at every photo shape without breaking',async()=>{
  for(const [width,height] of [[1000,1000],[500,500],[1280,300],[200,900],[60,40],[3000,2000]]){
    const src=await sharp({create:{width,height,channels:3,background:'#406080'}}).jpeg().toBuffer();const out=await addWatermark(src);const m=await sharp(out).metadata();
    assert.equal(m.format,'webp');assert.ok(m.width<=1200);const s=await sharp(out).stats();assert.ok(s.channels[0].max>130,'logo visible at '+width+'x'+height);
  }
});
test('the Google feed keeps the clean photo',()=>{
  const image=base+'maggies/saw-1.jpg';const xml=feedItem({id:'1',slug:'saw',name:'Saw',price:100,salePrice:null,stock:1,image,images:[image,base+'maggies/saw-2.jpg'],specs:[],description:'',shortDescription:'',brand:'Total',gtin:'',mpn:'',category:null},{site:'https://x.test'});
  assert.ok(xml.includes(image));assert.ok(!xml.includes('/photos/'));
});
test('each photo size has its own address and only known sizes open',()=>{
  const src=brandedPhoto(base+'maggies/saw-1.jpg');const at=(s,w)=>photoRequest(photoLoader({src:s,width:w}).split('/').slice(2));
  for(const w of PHOTO_WIDTHS){assert.deepEqual(at(src,w),{width:w,remote:base+'maggies/saw-1.jpg'});assert.deepEqual(at('/brand/magies-logo.webp',w),{width:w,file:'brand/magies-logo.webp'})}
  assert.deepEqual(photoRequest(['v2','maggies','saw-1.jpg.webp']),{width:0,remote:base+'maggies/saw-1.jpg'});
  for(const s of [['v2-641','a.jpg.webp'],['f','brand','a.webp.webp'],['f-640','..','server.js.webp'],['f-640','brand','..','..','x.png.webp'],['f-640','admin-static','a.png.webp'],['v1-640','a.jpg.webp'],[]])assert.equal(photoRequest(s),null);
  assert.ok(canSize(src)&&!canSize('https://x.test/a.webp')&&!canSize('/brand/icons-v1.svg'));
});
test('Google and Facebook scripts wait until the page is open',()=>{
  const js=lateScripts(['https://a.test/1.js']);const added=[],on={};let n=0;
  const w={addEventListener:(e,f)=>on[e]=f},d={readyState:'loading',createElement:()=>({}),head:{appendChild:s=>added.push(s.src)}};
  new Function('window','document','setTimeout',js)(w,d,f=>{n++;if(n>1)f()});
  assert.equal(added.length,0);on.load();on.pointerdown();assert.deepEqual(added,['https://a.test/1.js']);
  const win={};new Function('window',PIXEL_START.replaceAll('fbq(\'','window.fbq(\''))(win);assert.equal(win.fbq.queue.length,2);
});
