import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';
import {cardRows,heroProducts,loadProducts} from '../lib/store.mjs';import {ICON_FILE,iconNames} from '../lib/icon-list.mjs';
const {takeTurn,LIMIT,state}=createRequire(import.meta.url)('../page-queue.cjs');
const product=(n,image=null)=>({slug:'p'+n,name:'P'+n,price:1,image,images:['a','b'],features:['x'],shortDescription:'s',description:'d'});
test('pages opened together share one product download',async()=>{
  const real=globalThis.fetch;let calls=0;
  const fake=async()=>{calls++;await new Promise(r=>setTimeout(r,20));return {ok:true,json:async()=>[{slug:'drill',name:'Drill',price:100,published:true}]}};
  globalThis.fetch=fake;
  try{const lists=await Promise.all(Array.from({length:10},()=>loadProducts(process.env,fake)));assert.equal(calls,1);assert.ok(lists.every(l=>l===lists[0]&&l[0].slug==='drill'))}finally{globalThis.fetch=real}
});
test('home page rows send few and light products',()=>{
  const all=Array.from({length:50},(_,i)=>product(i,i===30?'photo':null));
  assert.equal(cardRows(all).length,16);assert.deepEqual(cardRows(all)[0].images,[]);assert.equal(all[0].images.length,2);
  assert.equal(heroProducts(all).length,5);assert.equal(heroProducts(all)[0].slug,'p30');assert.deepEqual(heroProducts(all)[0].features,['x']);
});
test('every icon is in the shared drawing file',()=>{const svg=readFileSync(new URL('../public'+ICON_FILE,import.meta.url),'utf8');for(const id of Object.keys(iconNames))assert.ok(svg.includes(`<symbol id="${id}"`),id)});
test('only a few pages are built at once and places are given back',()=>{
  const open=[],order=[];let leave;
  for(let i=0;i<LIMIT+2;i++)takeTurn(r=>{order.push(i);open.push(r)},f=>{if(i===LIMIT)leave=f});
  assert.deepEqual(state(),{busy:LIMIT,waiting:2});
  leave();assert.equal(state().waiting,1);
  open[0]();open[0]();assert.deepEqual(order.at(-1),LIMIT+1);assert.equal(state().busy,LIMIT);
  open.slice(1).forEach(r=>r());assert.deepEqual(state(),{busy:0,waiting:0});
});
