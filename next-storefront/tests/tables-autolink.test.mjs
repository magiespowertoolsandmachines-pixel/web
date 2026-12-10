import test from 'node:test';
import assert from 'node:assert/strict';
import {autoLink} from '../lib/autolink.mjs';
import {plainText} from '../lib/merchant-feed.mjs';
import {clip} from '../lib/seo.mjs';

const targets=[{href:'/product-category/water-pumps/',phrases:['water pumps'],kind:'category'},{href:'/brands/ingco/',phrases:['Ingco'],kind:'brand',caseSensitive:true}];

test('autoLink links table body cells but never header cells', () => {
  const blocks=[{kind:'table',head:['Water pumps','Ingco'],rows:[['Our water pumps range','Ingco models']]}];
  const out=autoLink(blocks,targets,{max:5});
  assert.deepEqual(out[0].head,['Water pumps','Ingco']);
  assert.equal(out[0].rows[0][0],'Our [water pumps](/product-category/water-pumps/) range');
  // Short text: the one-link-per-150-words budget allows a single link.
  assert.equal(out[0].rows[0][1],'Ingco models');
});

test('autoLink counts a hand-made link inside a table as already used', () => {
  const blocks=[{kind:'table',head:['A'],rows:[['[pumps](/product-category/water-pumps/)']]},{kind:'p',text:'We sell water pumps.'}];
  const out=autoLink(blocks,targets,{max:5});
  assert.equal(out[1].text,'We sell water pumps.');
});

test('feed and meta text never show table pipes or delimiter rows', () => {
  const md='Intro\n\n| Feature | Total |\n| --- | --- |\n| Power | 750W |';
  assert.equal(plainText(md),'Intro\nFeature, Total\nPower, 750W');
  assert.equal(clip(md),'Intro Feature Total Power 750W');
});
