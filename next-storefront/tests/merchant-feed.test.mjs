import {existsSync} from 'node:fs';import {googlePhoto,LARGER} from '../lib/google-photos.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {buildMerchantFeed,plainText,productFacts,esc,feedSkipReason,clip} from '../lib/merchant-feed.mjs';
const base={id:'0b6c1f3e-1111-4222-8333-944455556666',slug:'bosch-drill',name:'Bosch GSB 13 RE Impact Drill & Driver',price:8500,salePrice:7900,stock:5,image:'https://x/storage/a.jpg',images:['https://x/storage/a.jpg','https://x/storage/b.jpg'],shortDescription:'Short',description:'Intro line.\n\n## Key features\n- 650 W motor\n- \n',brand:'Bosch',mpn:'GSB13RE',gtin:'',category:{name:'Drills',slug:'drills'},noindex:false,canonicalUrl:'',bestSeller:true,newArrival:false};
const cats=[{id:'1',name:'Power Tools',slug:'power-tools',parentId:null},{id:'2',name:'Drills',slug:'drills',parentId:'1'}];
test('feed has required Google fields',()=>{
  const {xml,count}=buildMerchantFeed([base],{site:'https://shop.test',title:'Shop',categories:cats});
  assert.equal(count,1);
  for(const tag of ['<g:id>0b6c1f3e-1111-4222-8333-944455556666</g:id>','<g:link>https://shop.test/product/bosch-drill/</g:link>','<g:price>8500.00 KES</g:price>','<g:sale_price>7900.00 KES</g:sale_price>','<g:availability>in_stock</g:availability>','<g:condition>new</g:condition>','<g:brand>Bosch</g:brand>','<g:mpn>GSB13RE</g:mpn>','<g:product_type>Power Tools &gt; Drills</g:product_type>','<g:additional_image_link>https://x/storage/b.jpg</g:additional_image_link>','Impact Drill &amp; Driver','<g:country>KE</g:country>','<g:price>1000.00 KES</g:price>'])assert.ok(xml.includes(tag),tag);
  assert.ok(xml.startsWith('<?xml')&&xml.includes('xmlns:g="http://base.google.com/ns/1.0"'));
});
test('no brand or mpn: identifier_exists is never declared',()=>{
  const {xml}=buildMerchantFeed([{...base,brand:'',salePrice:null}],{site:'https://s',title:'S'});
  assert.ok(!xml.includes('identifier_exists'));assert.ok(!xml.includes('g:brand'));assert.ok(!xml.includes('g:sale_price'));
});
test('products Google would reject are skipped',()=>{
  assert.equal(feedSkipReason({...base,price:0}),'no price');
  assert.equal(feedSkipReason({...base,image:null}),'no image');
  assert.equal(feedSkipReason({...base,noindex:true}),'hidden from search');
  assert.equal(feedSkipReason({...base,brand:'Makita'}),'brand paperwork needed');
  assert.equal(feedSkipReason({...base,brand:'DeWalt'}),'brand paperwork needed');
  assert.equal(feedSkipReason({...base,brand:'Meakida'}),null);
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

test('specifications enrich the feed without guessing size or changing product copy',()=>{
  const product={...base,specs:[['Chuck','SDS Plus'],['Voltage','220–240 V'],['Weight','N/A'],['Brand','Bosch'],['Material','Steel & brass'],['Contact','WhatsApp 0712345678']]};
  const {xml}=buildMerchantFeed([product],{site:'https://example.org',title:'Tools'});
  const description=xml.match(/<g:description>([\s\S]*?)<\/g:description>/)[1];
  assert.match(description,/Intro line/);
  assert.match(description,/Voltage: 220–240 V · Chuck: SDS Plus/);
  assert.match(description,/Material: Steel &amp; brass/);
  assert.doesNotMatch(description,/Chuck size|Weight|Contact|Brand:/);
  assert.equal(product.description,base.description);
});
test('length limit keeps measured values and avoids repeated labelled details',()=>{
  const product={...base,description:'Weight: 4 kg. '+'Long text. '.repeat(600),specs:[['Weight','4 kg'],['Chuck size','13 mm'],['Voltage','20 V']]};
  const {xml}=buildMerchantFeed([product],{site:'https://example.org',title:'Tools'});
  const description=xml.match(/<g:description>([\s\S]*?)<\/g:description>/)[1];
  assert.ok(description.length<=5000);
  assert.equal(description.match(/Weight: 4 kg/g).length,1);
  assert.match(description,/Voltage: 20 V · Chuck size: 13 mm/);
});
test('combined mains ratings are readable without duplicate labelled values',()=>{
  const product={...base,description:'Voltage: 220-240V~50/60Hz',specs:[['Voltage','220-240V~50/60Hz']]};
  const {xml}=buildMerchantFeed([product],{site:'https://example.org',title:'Tools'});
  assert.match(xml,/<g:description>Voltage: 220-240 V, 50\/60 Hz<\/g:description>/);
});

test('feed text covers the product, not the shop',()=>{
  const t=productFacts('The pump lifts water 60 m. It suits farms, and you can see it and buy it at our River Road shop in Nairobi.\n\n## Key features\n- Delivery head: 60 m\n- **Voltage:** 240 V. Ask us about cables.\n\n## Compare\nCompare it with other models in our [Pumps](/x/) range.\n\n## Why buy it from Magies\nMagies sells genuine tools. Pay by M-Pesa. Delivery is free within Nairobi CBD.');
  assert.equal(t,'The pump lifts water 60 m. It suits farms.\nKey features:\n• Delivery head: 60 m\n• Voltage: 240 V.');
});
test('photos under 500 pixels are swapped for a larger copy in the Google feed only',()=>{
  const small='https://uqnwusplfgrziuhmvjwi.supabase.co/storage/v1/object/public/product-images/maggies/total-battery-charger-12-24v-tbc1601-1.jpg';
  const {xml}=buildMerchantFeed([{...base,image:small,images:[small]}],{site:'https://shop.test',title:'t'});
  assert.ok(xml.includes('<g:image_link>https://shop.test/google-photos/total-battery-charger-12-24v-tbc1601-1.jpg</g:image_link>'));
  assert.equal(googlePhoto('https://x/a.jpg','s'),'https://x/a.jpg');
  for(const to of Object.values(LARGER))if(to.startsWith('/'))assert.ok(existsSync('public'+to),to);
});
