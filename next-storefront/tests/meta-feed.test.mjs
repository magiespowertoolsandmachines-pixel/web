import test from 'node:test';import assert from 'node:assert/strict';
import {buildMetaFeed,metaPhoto} from '../lib/meta-feed.mjs';
const site='https://shop.test';
const base={id:'uuid-1',sku:'GSB13',slug:'drill',name:'Drill',price:8500,salePrice:7900,stock:5,image:'https://x/a.webp',images:['https://x/a.webp','https://x/b.jpg'],shortDescription:'Short',description:'Text.',brand:'',mpn:'',gtin:'',category:null,noindex:false,canonicalUrl:''};
const xml=ps=>buildMetaFeed(ps,{site,title:'Shop'});
test('meta feed uses SKU, JPEG photos, a brand and no delivery fee',()=>{
  const r=xml([base]);assert.equal(r.count,1);
  for(const t of ['<g:id>GSB13</g:id>','<g:brand>Magies</g:brand>','<g:availability>in stock</g:availability>','<g:sale_price>7900.00 KES</g:sale_price>','<g:image_link>https://shop.test/_next/image/?url=https%3A%2F%2Fx%2Fa.webp&amp;w=1080&amp;q=75</g:image_link>','<g:additional_image_link>https://x/b.jpg</g:additional_image_link>'])assert.ok(r.xml.includes(t),t);
  assert.ok(!r.xml.includes('g:shipping'));assert.equal((r.xml.match(/additional_image_link>/g)||[]).length,2);
});
test('unusable SKU falls back to the id; duplicates and excluded brands are left out',()=>{
  assert.ok(xml([{...base,sku:'has space'}]).xml.includes('<g:id>uuid-1</g:id>'));
  assert.equal(xml([base,{...base,id:'uuid-2'}]).count,1);
  assert.equal(xml([{...base,brand:'Makita'}]).count,0);
  assert.ok(xml([{...base,stock:0}]).xml.includes('>out of stock<'));
  assert.equal(metaPhoto('https://x/b.png',site),'https://x/b.png');
});
