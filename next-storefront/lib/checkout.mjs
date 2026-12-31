// Server-only checkout helpers: create the order in Supabase (prices set by the database),
// start a Paystack payment, verify it, and record it as paid.
// Keys live in the hosting environment, never in the repository:
//   PAYSTACK_SECRET_KEY            Paystack secret key (sk_live_... or sk_test_...)
//   PAYSTACK_PUBLIC_KEY            Paystack public key from the same account and mode (optional: enables the direct popup)
//   SUPABASE_SERVICE_ROLE_KEY      Supabase secret / service-role key, used only to mark orders paid
import crypto from 'node:crypto';
import {projectUrl,projectPublishableKey} from './browser-config.mjs';
import {SITE} from './seo.mjs';

const PAYSTACK='https://api.paystack.co';
export class CheckoutError extends Error{}
const env=()=>process.env;
const secretKey=()=>String(env().PAYSTACK_SECRET_KEY||'').trim();
const publicKey=()=>String(env().PAYSTACK_PUBLIC_KEY||'').trim();
const serviceKey=()=>env().SUPABASE_SERVICE_ROLE_KEY||env().SUPABASE_SECRET_KEY||'';
export function checkoutReady(){return /^sk_(live|test)_[A-Za-z0-9]+$/.test(secretKey())}
/** The direct popup also needs a public key in the same mode and the key that reads orders. Without them checkout uses startPayment. */
export function popupReady(){return checkoutReady()&&/^pk_(live|test)_[A-Za-z0-9]+$/.test(publicKey())&&secretKey().split('_')[1]===publicKey().split('_')[1]&&!!serviceKey()}
export function siteOrigin(){return (env().SITE_URL||SITE).replace(/\/$/,'')}

async function rpc(name,args,key){
  const headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
  const r=await fetch(projectUrl+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store'});
  const text=await r.text();let json=null;try{json=JSON.parse(text)}catch{}
  if(!r.ok){
    console.error('[checkout] Supabase request failed',{operation:name,httpStatus:r.status});
    if(r.status===401||r.status===403||/invalid (?:api )?key/i.test(String(json?.message||'')))throw new CheckoutError('Order service authentication failed (Supabase). Please contact the store.');
    throw new CheckoutError(json?.message&&!/permission|function|schema/i.test(json.message)?json.message:'We could not create your order. Please try again or WhatsApp us on +254 728 901605.');
  }
  return json;
}

/** Create a pending order. items: [{slug,qty}], customer: {name,phone,email,delivery_method,area,address,notes}, upsells: [id],
 * channel: 'paystack' (pay online) or 'whatsapp' (order saved, finished in a WhatsApp chat). */
export async function createOrder({items,customer,upsells,channel='paystack'}){
  const clean=(Array.isArray(items)?items:[]).slice(0,30).map(x=>({slug:String(x?.slug||'').slice(0,120),qty:Math.max(1,Math.min(99,Math.floor(Number(x?.qty)||1)))})).filter(x=>/^[a-z0-9-]+$/.test(x.slug));
  const c=customer&&typeof customer==='object'?customer:{};
  const pick=(k,n)=>String(c[k]??'').slice(0,n);
  return rpc('create_checkout_order',{p_items:clean,p_customer:{name:pick('name',80),phone:pick('phone',20),email:pick('email',120),delivery_method:pick('delivery_method',12),area:pick('area',120),address:pick('address',300),notes:pick('notes',500)},p_upsells:(Array.isArray(upsells)?upsells:[]).slice(0,6).map(String).filter(x=>/^[0-9a-f-]{36}$/.test(x)),p_channel:channel==='whatsapp'?'whatsapp':'paystack'},projectPublishableKey);
}

/** Keep what a visitor typed at checkout, so staff can call if the order is not finished. The database checks and trims everything. */
export async function saveLead({key,...lead}){if(!/^[0-9a-f-]{36}$/i.test(String(key||'')))return;await rpc('save_checkout_lead',{p_key:key,p:lead},projectPublishableKey)}

export const WHATSAPP_NUMBER='254728901605';
/** The WhatsApp message for an order saved with channel 'whatsapp': reference, items, total and delivery details. */
export function whatsappOrderMessage(o){
  const ksh=n=>'KSh '+Math.round(Number(n)).toLocaleString('en-KE');
  const lines=(o.lines||[]).map((l,i)=>`${i+1}. ${l.name} x ${l.qty}: ${ksh(l.unit*l.qty)}${l.upsell?' (checkout offer)':''}`);
  const where=o.delivery_method==='pickup'?'Pickup at your River Road shop':`Deliver to: ${o.area}${o.address?', '+o.address:''}`;
  return ['Hello Magies, I would like to place this order.','',`Order: ${o.reference}`,...lines,`Total: ${ksh(o.amount)}`,'',`Name: ${o.name}`,`Phone: +${o.phone}`,where,o.notes?`Note: ${o.notes}`:'','','Please confirm availability and how to pay.'].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n').trim();
}
export function whatsappOrderUrl(o){return 'https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(whatsappOrderMessage(o))}


async function paystack(path,init={}){
  const r=await fetch(PAYSTACK+path,{...init,headers:{Authorization:'Bearer '+secretKey(),'Content-Type':'application/json',...(init.headers||{})},cache:'no-store'});
  const json=await r.json().catch(()=>null);
  if(!r.ok||!json?.status){
    console.error('[checkout] Paystack request failed',{operation:path.startsWith('/transaction/verify/')?'verify':path.startsWith('/transaction?')?'credential-check':'initialize',httpStatus:r.status});
    if(r.status===401||r.status===403||/invalid key/i.test(String(json?.message||'')))throw new CheckoutError('Payment service authentication failed (Paystack). Please contact the store.');
    throw new CheckoutError(json?.message||'Payment service unavailable');
  }
  return json.data;
}

/** Read-only credential check before making a customer payment possible. */
export async function checkPopupCredentials(){
  if(!checkoutReady())throw new CheckoutError('Online payment is not configured.');
  await paystack('/transaction?perPage=1');
}
export function popupOptions(order){
  return {key:publicKey(),email:order.email||order.phone+'@customers.magiespowertoolsandmachines.co.ke',amount:Math.round(Number(order.amount)*100),currency:'KES',reference:order.reference,phone:order.phone,channels:['mobile_money','card'],metadata:{order_reference:order.reference,custom_fields:[{display_name:'Order',variable_name:'order',value:order.reference},{display_name:'Phone',variable_name:'phone',value:order.phone}]}};
}
async function findPaymentOrder(reference){
  const key=serviceKey();if(!key)throw new CheckoutError('Order verification is unavailable.');
  const url=new URL('/rest/v1/orders',projectUrl);
  url.searchParams.set('reference','eq.'+reference);url.searchParams.set('select','reference,total,source,delivery_method');url.searchParams.set('limit','1');
  const headers={apikey:key,Accept:'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
  const r=await fetch(url,{headers,cache:'no-store'});
  if(!r.ok)throw new CheckoutError('Order verification is unavailable.');
  const rows=await r.json();return rows?.[0]||null;
}
export async function checkPopupOrder(order){
  const stored=await findPaymentOrder(order.reference);
  if(!stored||stored.source!=='website-checkout'||Math.round(Number(stored.total)*100)!==Math.round(Number(order.amount)*100))throw new CheckoutError('We could not validate this order.');
}

/** Start a Paystack payment for an order created by createOrder. Returns {authorization_url, access_code, reference}. */
export async function startPayment(order){
  const email=order.email||order.phone+'@customers.magiespowertoolsandmachines.co.ke';
  return paystack('/transaction/initialize',{method:'POST',body:JSON.stringify({
    email,amount:Math.round(Number(order.amount)*100),currency:'KES',reference:order.reference,
    callback_url:siteOrigin()+'/checkout/complete/',channels:['mobile_money','card'],
    metadata:{order_reference:order.reference,phone:order.phone,name:order.name,delivery_method:order.delivery_method||'delivery',cancel_action:siteOrigin()+'/checkout/',
      custom_fields:[{display_name:'Order',variable_name:'order',value:order.reference},{display_name:'Phone',variable_name:'phone',value:order.phone}]}
  })});
}

/** Ask Paystack for the true status of a payment, and record it in Supabase when it succeeded. */
export async function verifyAndRecord(reference){
  if(!/^MAG-\d{6}-[A-F0-9]{6}$/.test(String(reference||'')))return {state:'invalid'};
  const tx=await paystack('/transaction/verify/'+encodeURIComponent(reference));
  const paid=tx?.status==='success'&&tx.currency==='KES'&&tx.reference===reference&&tx.domain===secretKey().split('_')[1];
  if(!paid)return {state:tx?.status==='abandoned'||tx?.status==='failed'?'failed':'pending',reference};
  const stored=await findPaymentOrder(reference);
  if(!stored||stored.source!=='website-checkout'||!Number.isSafeInteger(tx.amount)||tx.amount!==Math.round(Number(stored.total)*100)){
    // Retrying cannot fix this, so it is logged for staff to check against the Paystack dashboard.
    console.error('[checkout] payment does not match its order, check it in Paystack',{reference,paid:tx.amount/100,expected:stored?Number(stored.total):null});
    return {state:'pending',reference,mismatch:true};
  }
  // Test transactions must never mark production orders as paid.
  if(tx.domain!=='live')return {state:'pending',reference};
  let recorded=false;
  if(serviceKey()){
    try{await rpc('confirm_checkout_payment',{p_reference:reference,p_amount:tx.amount/100,p_channel:tx.channel||'',p_paid_at:tx.paid_at||null,
      p_gateway:{id:tx.id,channel:tx.channel,currency:tx.currency,amount:tx.amount,paid_at:tx.paid_at,gateway_response:tx.gateway_response,
        card:tx.authorization?.card_type?{type:tx.authorization.card_type,last4:tx.authorization.last4,bank:tx.authorization.bank}:undefined}},serviceKey());recorded=true}
    catch(e){console.error('[checkout] could not record payment',reference,e?.message)}
  }else console.error('[checkout] SUPABASE_SERVICE_ROLE_KEY is not set: payment',reference,'was verified but not recorded');
  if(!recorded)return {state:'pending',reference};
  return {state:'paid',reference,amount:tx.amount/100,channel:tx.channel,recorded,
    email:String(tx.customer?.email||''),paidAt:tx.paid_at||null,deliveryMethod:stored.delivery_method==='pickup'?'pickup':'delivery'};
}

/** Check the x-paystack-signature header of a webhook. */
export function validSignature(raw,signature){
  if(!checkoutReady()||!signature)return false;
  const expected=crypto.createHmac('sha512',secretKey()).update(raw).digest('hex');
  const a=Buffer.from(expected),b=Buffer.from(String(signature));
  return a.length===b.length&&crypto.timingSafeEqual(a,b);
}

/** Active checkout upsells chosen in the admin (public data). */
export async function loadUpsells(){
  try{
    const u=new URL('/rest/v1/checkout_upsells',projectUrl);
    u.searchParams.set('select','id,trigger_type,pitch,discount_percent,sort,product:products!checkout_upsells_product_id_fkey(slug),trigger_product:products!checkout_upsells_trigger_product_id_fkey(slug),trigger_category:categories(slug)');
    u.searchParams.set('active','eq.true');u.searchParams.set('order','sort.asc,created_at.asc');u.searchParams.set('limit','200');
    const r=await fetch(u,{headers:{apikey:projectPublishableKey,Accept:'application/json'},next:{revalidate:60}});
    if(!r.ok)return [];const rows=await r.json();
    return Array.isArray(rows)?rows.filter(x=>x?.product?.slug).map(x=>({id:x.id,slug:x.product.slug,trigger:x.trigger_type,
      triggerSlug:x.trigger_type==='product'?x.trigger_product?.slug||null:x.trigger_type==='category'?x.trigger_category?.slug||null:null,
      pitch:String(x.pitch||''),discount:Math.max(0,Math.min(50,Number(x.discount_percent)||0))})).filter(x=>x.trigger==='always'||x.triggerSlug):[];
  }catch{return []}
}
