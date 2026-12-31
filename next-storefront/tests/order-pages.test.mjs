import test from 'node:test';import assert from 'node:assert/strict';import {readFile,access} from 'node:fs/promises';import {ORDER_PAGES,fillPrices} from '../lib/order-pages.mjs';
const dir=new URL('../public/brand/order/',import.meta.url);
test('every Facebook ad page has its file, photo, form and prices',async()=>{
  assert.equal(Object.keys(ORDER_PAGES).length,13);
  for(const page of Object.keys(ORDER_PAGES)){
    const html=await readFile(new URL(`p/${page}.html`,dir),'utf8');await access(new URL(`i/${page}.webp`,dir));
    for(const id of ['name','phone','place','go'])assert.ok(html.includes(`id="${id}"`),page+' '+id);
    assert.ok(html.includes('<!--TRACK-->'));const keys=new Set([...html.matchAll(/ZP([a-z0-9]+)Z/g)].map(m=>m[1]));
    assert.deepEqual([...keys].sort(),Object.keys(ORDER_PAGES[page]).sort());assert.ok(!/ZP[a-z0-9]+Z/.test(fillPrices(html,page,null)));
  }
});
test('live prices are used and bad ones are not',()=>{
  assert.equal(fillPrices('KSh ZPmainZ','water-pump',{main:7250}),'KSh 7,250');
  for(const bad of [null,{},{main:0},{main:'x'},{main:-5}])assert.equal(fillPrices('KSh ZPmainZ','water-pump',bad),'KSh 6,000');
});
