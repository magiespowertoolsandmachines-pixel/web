import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync} from 'node:fs';
import {priceLists,totalList,pdfInfo,pdfUrl,listGroups,priceRange} from '../lib/price-lists.mjs';
import {STATIC_PAGES} from '../lib/sitemaps.mjs';
test('every price list has its own page, a PDF on disk with details, and a sitemap entry',()=>{
  assert.equal(new Set(priceLists.map(l=>l.slug)).size,priceLists.length);
  for(const l of [totalList,...priceLists]){const i=pdfInfo(l.slug);assert.ok(existsSync('public'+l.pdf),l.pdf);assert.equal(readFileSync('public'+l.pdf).subarray(0,5).toString(),'%PDF-');assert.ok(i.products>0&&i.pages>0&&i.size&&i.date,l.slug);assert.match(pdfUrl(l),/\?v=\d{4}-\d\d-\d\d$/);assert.ok(STATIC_PAGES.includes(l.path),l.path)}
});
test('a list shows each product once, includes child categories and skips hidden products',()=>{
  const cats=[{id:'1',slug:'drills',parentId:null},{id:'2',slug:'cordless-drills',parentId:'1'}],p=(slug,cat,price,noindex=false)=>({slug,name:slug,price,salePrice:null,noindex,category:{slug:cat,name:cat}});
  const g=listGroups({categories:['drills','cordless-drills']},[p('a','drills',500),p('b','cordless-drills',0),p('c','drills',900,true)],cats);
  assert.deepEqual(g.flatMap(x=>x.items.map(i=>i.slug)).sort(),['a','b']);assert.deepEqual(priceRange(g.flatMap(x=>x.items)),[500,500]);assert.equal(priceRange([]),null);
});
