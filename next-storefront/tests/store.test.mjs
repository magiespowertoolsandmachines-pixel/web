import test from 'node:test';import assert from 'node:assert/strict';import {toProduct,categoryTree,productsInCategory,homeTabs,whatsappLink,loadProducts,fallbackProducts} from '../lib/store.mjs';
const img='https://uqnwusplfgrziuhmvjwi.supabase.co/storage/v1/object/public/product-images/a.webp';
const row={slug:'edon-wet-dry-vacuum-30l',name:'EDON 30L',price:'10500',sale_price:null,stock:0,image_url:'',gallery:[img],published:true,is_demo:false,category:{name:'Vacuum Cleaners',slug:'vacuum-cleaners'},brand:{name:'EDON'}};
test('products: published, non-demo, approved images, valid sale only',()=>{const p=toProduct(row);assert.equal(p.image,img);assert.equal(p.price,10500);assert.equal(p.salePrice,null);assert.equal(toProduct({...row,is_demo:true}),null);assert.equal(toProduct({...row,published:false}),null);assert.equal(toProduct({...row,gallery:['https://evil.example/x.webp']}).image,null);assert.equal(toProduct({...row,sale_price:'8000'}).percent,24);assert.equal(toProduct({...row,sale_price:'20000'}).salePrice,null)});
test('category tree hides internal buckets and nests children',()=>{const cats=[{id:'1',name:'Drills',slug:'drills',parentId:null,nav:true},{id:'2',name:'Impact Drill',slug:'impact-drill',parentId:'1',nav:true},{id:'3',name:'Generic',slug:'generic',parentId:null,nav:true}];const t=categoryTree(cats);assert.deepEqual(t.map(c=>c.slug),['drills']);assert.equal(t[0].children.length,1);const prods=[{...toProduct(row),category:{name:'Impact Drill',slug:'impact-drill'}}];assert.equal(productsInCategory(prods,cats,'drills').length,1)});
test('home tabs fall back to all products',()=>{const p=[toProduct(row)];assert.equal(homeTabs(p)[0].rows.length,1)});
test('whatsapp link uses owner number',()=>{assert.match(whatsappLink('hi'),/^https:\/\/wa\.me\/254728901605\?text=hi$/)});
test('service failure falls back to known catalogue',async()=>{const rows=await loadProducts({},async()=>({ok:false}));assert.equal(rows.length,fallbackProducts().length)});

test('photo jobs run one at a time and a failure does not block the rest',async()=>{
  const {inTurn}=await import('../lib/watermark.mjs');let now=0,most=0;
  const job=i=>inTurn(async()=>{now++;most=Math.max(most,now);await new Promise(r=>setTimeout(r,5));now--;if(i===1)throw Error('bad photo');return i});
  const r=await Promise.allSettled([0,1,2,3,4,5].map(job));
  assert.equal(most,1);assert.equal(r.filter(x=>x.status==='fulfilled').length,5);assert.equal(await job(9),9);
});
