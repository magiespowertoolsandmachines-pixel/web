import test from 'node:test';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {checkoutReady,popupReady,popupOptions,checkPopupCredentials,checkPopupOrder,validSignature,verifyAndRecord} from '../lib/checkout.mjs';
const REF='MAG-261227-ABC123',order={reference:REF,amount:4000,email:null,phone:'254712345678',name:'Test',lines:[]};
const realFetch=globalThis.fetch,realError=console.error;
function keys({sk='sk_live_abc',pk='pk_live_abc',db='sb_secret_x'}={}){for(const [k,v] of [['PAYSTACK_SECRET_KEY',sk],['PAYSTACK_PUBLIC_KEY',pk],['SUPABASE_SERVICE_ROLE_KEY',db]]){if(v)process.env[k]=v;else delete process.env[k]}delete process.env.SUPABASE_SECRET_KEY}
const reply=(json,status=200)=>new Response(JSON.stringify(json),{status});
function network({tx={},total=4000,authorised=true,rpcStatus=200}={}){const calls=[];globalThis.fetch=async u=>{u=String(u);calls.push(u);
  if(u.includes('api.paystack.co'))return authorised?reply({status:true,data:{status:'success',currency:'KES',reference:REF,domain:'live',amount:400000,channel:'mobile_money',...tx}}):reply({status:false,message:'Invalid key'},401);
  if(u.includes('/rest/v1/orders'))return reply([{reference:REF,total,source:'website-checkout',delivery_method:'pickup'}]);
  if(u.includes('confirm_checkout_payment'))return reply({status:'paid'},rpcStatus);throw Error('unexpected '+u)};return calls}
test.beforeEach(()=>{keys();console.error=()=>{}});test.afterEach(()=>{globalThis.fetch=realFetch;console.error=realError});
const recorded=c=>c.some(u=>u.includes('confirm_checkout_payment'));
test('a missing or mismatched public key turns off the direct popup, not checkout',()=>{
  assert.equal(popupReady(),true);
  for(const pk of ['','pk_test_abc','sk_live_abc']){keys({pk});assert.equal(checkoutReady(),true);assert.equal(popupReady(),false)}
  keys({sk:''});assert.equal(checkoutReady(),false);
});
test('webhook signatures are checked with the secret key alone',()=>{keys({pk:''});const raw='{"a":1}';
  assert.equal(validSignature(raw,crypto.createHmac('sha512','sk_live_abc').update(raw).digest('hex')),true);assert.equal(validSignature(raw,'bad'),false)});
test('the popup gets the database amount in cents and never the secret key',()=>{const o=popupOptions(order);
  assert.equal(o.amount,400000);assert.equal(o.currency,'KES');assert.equal(o.reference,REF);assert.ok(!JSON.stringify(o).includes('sk_live'))});
test('a rejected Paystack key stops checkout with a clear message',async()=>{network({authorised:false});await assert.rejects(checkPopupCredentials(),/authentication failed/)});
test('an order total that differs from the database is refused',async()=>{network({total:9500});await assert.rejects(checkPopupOrder(order),/could not validate/)});
test('an exact live payment is recorded as paid',async()=>{const c=network();const r=await verifyAndRecord(REF);assert.equal(r.state,'paid');assert.equal(r.deliveryMethod,'pickup');assert.ok(recorded(c))});
test('a wrong amount is never marked paid and is flagged',async()=>{const c=network({tx:{amount:100}});const r=await verifyAndRecord(REF);assert.equal(r.state,'pending');assert.equal(r.mismatch,true);assert.ok(!recorded(c))});
test('test payments never mark an order paid',async()=>{keys({sk:'sk_test_abc',pk:'pk_test_abc'});const c=network({tx:{domain:'test'}});assert.equal((await verifyAndRecord(REF)).state,'pending');assert.ok(!recorded(c))});
test('a payment that could not be saved stays pending so the webhook retries',async()=>{network({rpcStatus:500});const r=await verifyAndRecord(REF);assert.equal(r.state,'pending');assert.ok(!r.mismatch)});
