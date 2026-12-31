import test from 'node:test';import assert from 'node:assert/strict';import {COMBO,LANDINGS,landingPath} from '../lib/offers.mjs';
test('landing pages have unique addresses, products and words',()=>{
  const paths=LANDINGS.map(l=>landingPath(l.slug));assert.equal(new Set(paths).size,LANDINGS.length);assert.ok(!paths.includes(COMBO.path));
  for(const l of LANDINGS){assert.match(l.slug,/^[a-z0-9-]+$/);assert.ok(l.products.length&&new Set(l.products).size===l.products.length);assert.ok(l.products.every(s=>/^[a-z0-9-]+$/.test(s)));assert.ok(l.title&&l.accent&&l.lead&&l.tag&&l.pick&&l.faq.length===2);assert.match(l.more,/^\/product-category\/[a-z0-9-]+\/$/)}
});
