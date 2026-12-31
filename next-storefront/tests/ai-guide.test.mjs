import test from 'node:test';import assert from 'node:assert/strict';
import {mainProductLines,categoryPrices,shopAnswers,fullCatalogueLines,productLine,mainProducts} from '../lib/ai-guide.mjs';
const site='https://example.test';
const product=(slug,price,extra={})=>({slug,name:slug,price,salePrice:null,stock:5,category:{name:'Pumps',slug:'pumps'},...extra});
test('main products show the live price and skip missing or unpriced products',()=>{
  const out=mainProductLines([product('gm22-hammer-mill-7-5hp',90000),product('jg210-bone-saw',0)],site).join('\n');
  assert.match(out,/gm22-hammer-mill-7-5hp\/\): KSh 90,000/);assert.doesNotMatch(out,/bone-saw|undefined|NaN/);
  const slugs=mainProducts.flatMap(g=>g[1]);assert.equal(new Set(slugs).size,slugs.length);
});
test('a sale price is the price shown, and no price says call',()=>{
  assert.match(productLine(product('a',900,{salePrice:700}),site),/KSh 700$/);assert.match(productLine(product('a',0),site),/Call for price/);
});
test('category prices give a count and a range, including child categories',()=>{
  const cats=[{id:'1',slug:'water',parentId:null},{id:'2',slug:'pumps',parentId:'1'}];
  assert.equal(categoryPrices([product('a',500),product('b',1500)],cats,'water'),'2 products, KSh 500 to KSh 1,500');
  assert.equal(categoryPrices([product('a',500)],cats,'pumps'),'1 product, KSh 500');assert.equal(categoryPrices([],cats,'pumps'),'');
});
test('the full list holds every product, and nothing uses an em dash',()=>{
  const out=fullCatalogueLines([product('a',500),product('b',1500,{category:null})],site).join('\n');
  assert.match(out,/## Pumps/);assert.match(out,/## Other products/);assert.equal(out.match(/^- /gm).length,2);
  assert.doesNotMatch(out+shopAnswers(site).join('\n'),/\u2014/);
});
