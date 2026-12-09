import test from 'node:test';import assert from 'node:assert/strict';
import {buildMerchantFeed,plainText,esc,feedSkipReason,clip} from '../lib/merchant-feed.mjs';
const base={id:'0b6c1f3e-1111-4222-8333-944455556666',slug:'bosch-drill',name:'Bosch GSB 13 RE Impact Drill & Driver',price:8500,salePrice:7900,stock:5,image:'https://x/storage/a.jpg',images:['https://x/storage/a.jpg','https://x/storage/b.jpg'],shortDescription:'Short',description:'Intro line.\n\n## Key features\n- 650 W motor\n- \n',brand:'Bosch',mpn:'GSB13RE',gtin:'',category:{name:'Drills',slug:'drills'},noindex:false,canonicalUrl:'',bestSeller:true,newArrival:false};
const cats=[{id:'1',name:'Power Tools',slug:'power-tools',parentId:null},{id:'2',name:'Drills',slug:'drills',parentId:'1'}];
test('feed has required Google fields',()=>{
  const {xml,count}=buildMerchantFeed([base],{site:'https://shop.test',title:'Shop',categories:cats});
  assert.equal(count,1);
  for(const tag of ['<g:id>0b6c1f3e-1111-4222-8333-944455556666</g:id>','<g:link>https://shop.test/product/bosch-drill/</g:link>','<g:price>8500.00 KES</g:price>','<g:sale_price>7900.00 KES</g:sale_price>','<g:availability>in_stock</g:availability>','<g:condition>new</g:condition>','<g:brand>Bosch</g:brand>','<g:mpn>GSB13RE</g:mpn>','<g:identifier_exists>yes</g:identifier_exists>','<g:product_type>Power Tools &gt; Drills</g:product_type>','<g:additional_image_link>https://x/storage/b.jpg</g:additional_image_link>','Impact Drill &amp; Driver','<g:country>KE</g:country>','<g:price>1000.00 KES</g:price>'])assert.ok(xml.includes(tag),tag);
  assert.ok(xml.startsWith('<?xml')&&xml.includes('xmlns:g="http://base.google.com/ns/1.0"'));
});
test('no brand or mpn means identifier_exists no',()=>{
  const {xml}=buildMerchantFeed([{...base,brand:'',salePrice:null}],{site:'https://s',title:'S'});
  assert.ok(xml.includes('<g:identifier_exists>no</g:identifier_exists>'));assert.ok(!xml.includes('g:brand'));assert.ok(!xml.includes('g:sale_price'));
});
test('products Google would reject are skipped',()=>{
  assert.equal(feedSkipReason({...base,price:0}),'no price');
  assert.equal(feedSkipReason({...base,image:null}),'no image');
  assert.equal(feedSkipReason({...base,noindex:true}),'hidden from search');
  assert.equal(buildMerchantFeed([base,{...base,image:null}],{site:'s',title:'t'}).skipped,1);
});
test('description is plain text and escaped',()=>{
  assert.equal(plainText(base.description),'Intro line.\nKey features:\n• 650 W motor');
  assert.equal(esc('<a&"\u0001'),'&lt;a&amp;&quot;');
  assert.ok(clip('word '.repeat(100),50).length<=50);
});
test('feed text drops phone numbers and orphaned headings',()=>{
  const t=plainText('Good drill.\n## How do I buy it?\nOrder on WhatsApp at +254 728 901605.\n## Specs\n- 650 W');
  assert.equal(t,'Good drill.\nSpecs:\n• 650 W');
});
