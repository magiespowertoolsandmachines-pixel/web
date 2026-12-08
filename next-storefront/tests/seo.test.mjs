import test from 'node:test';import assert from 'node:assert/strict';
import {abs,clip,robotsFor,breadcrumbLd,organizationLd,websiteLd,SITE} from '../lib/seo.mjs';
import {indexableProducts,indexableCategories,indexablePages} from '../lib/sitemaps.mjs';
const prod=(o)=>({slug:'a',name:'A',noindex:false,canonicalUrl:'',category:{slug:'drills',name:'Drills'},...o});
test('canonical host is www and absolute URLs are built from it',()=>{assert.equal(SITE,'https://www.magiespowertoolsandmachines.co.ke');assert.equal(abs('/shop/'),SITE+'/shop/')});
test('pages are indexable by default and noindex is respected',()=>{assert.equal(robotsFor().index,true);assert.equal(robotsFor(true).index,false)});
test('meta descriptions are clipped on a word boundary and stripped of markdown',()=>{const d=clip('## '+'word '.repeat(60));assert.ok(d.length<=160);assert.ok(!d.includes('#'));assert.ok(d.endsWith('…'))});
test('breadcrumb, organization and website structured data',()=>{const b=breadcrumbLd([['Home','/'],['Shop']]);assert.equal(b.itemListElement[0].item,SITE+'/');assert.equal(b.itemListElement[1].item,undefined);assert.equal(organizationLd()['@type'],'HardwareStore');assert.match(websiteLd().potentialAction.target.urlTemplate,/\/search\/\?q=/)});
test('sitemaps leave out noindex, non-canonical and empty listings',()=>{
  assert.deepEqual(indexableProducts([prod({slug:'a'}),prod({slug:'b',noindex:true}),prod({slug:'c',canonicalUrl:SITE+'/product/a/'})]).map(p=>p.slug),['a']);
  const cats=[{id:'1',slug:'drills',name:'Drills',parentId:null,noindex:false},{id:'2',slug:'empty',name:'Empty',parentId:null,noindex:false},{id:'3',slug:'generic',name:'Generic',parentId:null,noindex:false}];
  assert.deepEqual(indexableCategories(cats,[prod({}),prod({slug:'g',category:{slug:'generic',name:'Generic'}})]).map(c=>c.slug),['drills']);
  assert.deepEqual(indexablePages([{slug:'about',title:'About',body:'x',published:true,noindex:false},{slug:'privacy-policy',title:'P',body:'x',published:true,noindex:true}]).map(p=>p.slug),['about']);
});
