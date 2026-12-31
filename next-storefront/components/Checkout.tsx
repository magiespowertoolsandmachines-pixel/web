'use client';import {brandedPhoto} from '../lib/photo.mjs';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {useCart,clearCart,setCartQty,removeFromCart} from './Cart';
import {StoreIcon} from './StoreIcon';
// One-page checkout built for speed on a phone: three required fields, the order summary always in view,
// upsells chosen in the admin, and payment with M-Pesa or card through Paystack.
// Persuasion stays honest: real savings only, real policies, no fake timers or fake stock counts.
export type Offer={id:string;slug:string;name:string;image:string|null;price:number;was:number|null;discount:number;pitch:string;trigger:'always'|'category'|'product';triggerSlug:string|null;stock:number};
type Details={name:string;phone:string;email:string;delivery_method:'delivery'|'pickup';area:string;address:string;notes:string};
type PopupCallbacks={onSuccess:()=>void;onCancel:()=>void;onError:()=>void;onLoad:(response:{accessCode?:string})=>void};
type PopupOptions={key:string;email:string;amount:number;currency:string;reference:string;phone:string;channels:string[];metadata?:Record<string,unknown>};
type PopupConstructor=new()=>{newTransaction:(options:PopupOptions&PopupCallbacks)=>unknown;resumeTransaction:(accessCode:string,callbacks:PopupCallbacks)=>unknown};
type Attempt={payload:string;reference:string;popup?:PopupOptions;accessCode?:string};
const codeOk=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]+$/.test(v);
const popupOk=(p:PopupOptions|undefined,reference:string)=>!!p&&/^pk_(live|test)_[A-Za-z0-9]+$/.test(p.key)&&p.reference===reference&&p.currency==='KES'&&Number.isSafeInteger(p.amount)&&p.amount>0;
let popupLoader:Promise<PopupConstructor>|null=null;
function loadPaystackPopup():Promise<PopupConstructor>{
  const browser=window as Window&{PaystackPop?:PopupConstructor};
  if(browser.PaystackPop)return Promise.resolve(browser.PaystackPop);
  if(!popupLoader)popupLoader=new Promise<PopupConstructor>((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://js.paystack.co/v2/inline.js';script.async=true;
    const fail=()=>{window.clearTimeout(timer);script.remove();reject(new Error('Paystack could not load'))};
    const timer=window.setTimeout(fail,10000);
    script.onload=()=>{window.clearTimeout(timer);if(browser.PaystackPop)resolve(browser.PaystackPop);else fail()};
    script.onerror=fail;document.head.appendChild(script);
  }).catch(e=>{popupLoader=null;throw e});
  return popupLoader;
}
const KEY='magies-checkout-details';const WA='254728901605';
const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
const blank:Details={name:'',phone:'',email:'',delivery_method:'delivery',area:'',address:'',notes:''};
const phoneOk=(v:string)=>/^(?:254|0)?[17]\d{8}$/.test(v.replace(/[^0-9]/g,''));

export function ClearCart(){useEffect(()=>{clearCart()},[]);return null}

/** Shown after "Checkout via WhatsApp": the order is saved; the chat opens with the order written out. */
export function WhatsappSent(){
  const [o,setO]=useState<{reference:string;url:string}|null>(null);
  useEffect(()=>{try{const v=JSON.parse(sessionStorage.getItem('magies-wa-order')||'null');if(v?.reference&&String(v.url).startsWith('https://wa.me/'))setO(v)}catch{}clearCart()},[]);
  return <main className="co-done"><div className="co-done-card">
    <span className="co-done-icon is-ok"><StoreIcon name="chat" size={34}/></span>
    <h1>Your order is saved. Finish it on WhatsApp</h1>
    {o?<p className="co-done-ref">Order <strong>{o.reference}</strong></p>:null}
    <p>WhatsApp opened with your order already written. Just press <strong>Send</strong>. If it did not open, use the button below.</p>
    <ol className="co-next"><li><strong>Send the message</strong> so we have your order in the chat.</li><li><strong>We confirm</strong> stock, the delivery cost and how to pay (M-Pesa, card or cash on pickup).</li><li><strong>We dispatch</strong>: Nairobi usually the same or next day, upcountry in 1-3 working days.</li></ol>
    <div className="co-done-actions">{o&&<a className="co-btn-wa" href={o.url} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/>Open WhatsApp with my order</a>}<Link className="co-btn-ghost" href="/shop/">Continue shopping</Link></div>
  </div></main>;
}

export function Checkout({offers,catOf,ready}:{offers:Offer[];catOf:Record<string,string>;ready:boolean}){
  const items=useCart();
  const [d,setD]=useState<Details>(blank);const [loaded,setLoaded]=useState(false);
  const attemptRef=useRef<Attempt|null>(null);const payingRef=useRef(false);const [paymentAttempt,setPaymentAttempt]=useState<Attempt|null>(null);
  const [picked,setPicked]=useState<string[]>([]);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [touched,setTouched]=useState(false);
  useEffect(()=>{try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object')setD({...blank,...s,notes:''})}catch{}setLoaded(true)},[]);
  useEffect(()=>{if(!loaded)return;try{const {notes:_n,...keep}=d;void _n;localStorage.setItem(KEY,JSON.stringify(keep))}catch{}},[d,loaded]);
  const typed=useRef(false);const leadKey=useRef('');
  const set=<K extends keyof Details>(k:K,v:Details[K])=>{typed.current=true;setD(x=>({...x,[k]:v}))};
  // Once the visitor has typed a valid phone number, the shop keeps the details and can call if the order is not finished.
  const leadItems=items.map(x=>x.slug+':'+x.qty).join();
  useEffect(()=>{if(!typed.current||!phoneOk(d.phone)||!items.length)return;const t=window.setTimeout(()=>{leadKey.current||=crypto.randomUUID?.()??'';if(leadKey.current)void fetch('/api/checkout/lead/',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({key:leadKey.current,...d,items:items.map(x=>({slug:x.slug,qty:x.qty}))})}).catch(()=>{})},1200);return()=>window.clearTimeout(t)},[d,leadItems]);// eslint-disable-line react-hooks/exhaustive-deps

  const slugs=new Set(items.map(x=>x.slug));const cats=new Set(items.map(x=>catOf[x.slug]).filter(Boolean));
  const shown=useMemo(()=>offers.filter(o=>!slugs.has(o.slug)&&(o.trigger==='always'||(o.trigger==='product'&&o.triggerSlug&&slugs.has(o.triggerSlug))||(o.trigger==='category'&&o.triggerSlug&&cats.has(o.triggerSlug)))).filter((o,i,a)=>a.findIndex(x=>x.slug===o.slug)===i).slice(0,3),[offers,items]);// eslint-disable-line react-hooks/exhaustive-deps
  const chosen=shown.filter(o=>picked.includes(o.id));
  const priced=items.filter(x=>x.price>0),unpriced=items.filter(x=>!(x.price>0));
  const subtotal=priced.reduce((n,x)=>n+x.price*x.qty,0);const extras=chosen.reduce((n,o)=>n+o.price,0);
  const saved=chosen.reduce((n,o)=>n+(o.was?o.was-o.price:0),0);const total=subtotal+extras;
  const count=items.reduce((n,x)=>n+x.qty,0);

  const errors={name:d.name.trim().length<2?'Enter your full name':'',phone:!phoneOk(d.phone)?'Enter a Kenyan number, for example 0712 345 678':'',area:d.delivery_method==='delivery'&&d.area.trim().length<2?'Enter your town or area':'',email:d.email&&!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(d.email)?'Check your email address':''};
  const valid=!Object.values(errors).some(Boolean);
  const waText='Hello Magies, I would like to order:\n'+items.map((x,i)=>`${i+1}. ${x.name} x ${x.qty}${x.price>0?': '+ksh(x.price*x.qty):''}`).join('\n')+chosen.map(o=>`\n+ ${o.name}: ${ksh(o.price)}`).join('')+(total?`\nTotal: ${ksh(total)}`:'')+(d.name?`\nName: ${d.name}`:'')+(d.delivery_method==='pickup'?'\nI will pick up at River Road.':d.area?`\nDeliver to: ${d.area}${d.address?', '+d.address:''}`:'');

  // Checkout via WhatsApp: save the order, then open the chat with it written out.
  async function viaWhatsapp(){setTouched(true);setError('');
    if(!valid){const first=document.querySelector('.co-field.has-error input') as HTMLInputElement|null;first?.focus();return}
    if(!priced.length){window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(waText),'_blank','noopener');return}
    const w=window.open('about:blank','_blank');setBusy(true);
    try{const r=await fetch('/api/checkout/whatsapp/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:priced.map(x=>({slug:x.slug,qty:x.qty})),customer:d,upsells:chosen.map(o=>o.id)})});
      const j=await r.json().catch(()=>({}));
      if(!r.ok||!j.url){w?.close();setError(j.error||'We could not save your order. Please try again.');setBusy(false);return}
      try{sessionStorage.setItem('magies-wa-order',JSON.stringify({reference:j.reference,url:j.url}))}catch{}
      if(w&&!w.closed){w.location.href=j.url;window.location.assign('/checkout/sent/')}else window.location.assign(j.url);
    }catch{w?.close();setError('No connection. Check your internet and try again.');setBusy(false)}}

  async function pay(e:React.FormEvent){e.preventDefault();if(payingRef.current||busy)return;setTouched(true);setError('');
    if(!valid){const first=document.querySelector('.co-field.has-error input') as HTMLInputElement|null;first?.focus();return}
    if(!priced.length){setError('Your cart has no items with an online price. Please order on WhatsApp.');return}
    payingRef.current=true;setBusy(true);
    const release=()=>{payingRef.current=false;setBusy(false)};
    const payload=JSON.stringify({items:priced.map(x=>({slug:x.slug,qty:x.qty})),customer:d,upsells:chosen.map(o=>o.id)});
    let attempt=attemptRef.current;
    try{
      if(!attempt||attempt.payload!==payload){
        attemptRef.current=null;setPaymentAttempt(null);
        const r=await fetch('/api/checkout/',{method:'POST',headers:{'Content-Type':'application/json'},body:payload});
        const j=await r.json().catch(()=>({}));
        if(!r.ok||typeof j.reference!=='string'||!(codeOk(j.accessCode)||popupOk(j.popup,j.reference))){setError(j.error||'We could not start the payment. Please try again.');release();return}
        attempt={payload,reference:j.reference,popup:j.popup,accessCode:codeOk(j.accessCode)?j.accessCode:undefined};
        attemptRef.current=attempt;setPaymentAttempt(attempt);
        try{sessionStorage.setItem('magies-last-order',attempt.reference)}catch{}
      }
      const current=attempt;
      try{
        const Popup=await loadPaystackPopup();
        const popup=new Popup();
        const callbacks:PopupCallbacks={
          onLoad:response=>{if(codeOk(response?.accessCode)){current.accessCode=response.accessCode;setPaymentAttempt({...current})}},
          onSuccess:()=>{window.location.assign('/checkout/complete/?reference='+encodeURIComponent(current.reference))},
          onCancel:()=>{setError('Payment window closed. Your order is saved. Check payment status before trying again.');release()},
          // A reference can be used once: if Paystack never opened it, the next try must start a fresh order.
          onError:()=>{if(!current.accessCode)attemptRef.current=null;setError('Paystack could not open the payment window. Please try again, or order on WhatsApp.');release()}
        };
        if(current.accessCode)popup.resumeTransaction(current.accessCode,callbacks);
        else if(current.popup)popup.newTransaction({...current.popup,...callbacks});
      }catch{setError('Paystack could not open the payment window. Check payment status or try again.');release()}
    }catch{setError('No connection. Check your internet and try again.');release()}}

  if(!items.length)return <main className="co-page"><div className="co-empty"><StoreIcon name="cart" size={56}/><h1>Your cart is empty</h1><p>Add a tool or machine to your cart, then come back here to pay with M-Pesa or card.</p><Link className="co-btn-pay" href="/shop/">Shop all products</Link></div></main>;

  return <main className="co-page">
    <ol className="co-steps" aria-label="Checkout progress"><li className="is-done"><StoreIcon name="check" size={18}/>Cart</li><li className="is-on">Your details</li><li>Pay</li></ol>
    <form className="co-grid" onSubmit={pay} noValidate>
      <section className="co-main">
        <h1>Checkout</h1>
        <p className="co-lead">Takes about a minute. Pay with <strong>M-Pesa</strong> or card. We call you to confirm before dispatch.</p>
        <div className="co-card">
          <h2><span className="co-num">1</span>Your contact</h2>
          <Field label="Full name" error={touched?errors.name:''}><input name="name" autoComplete="name" value={d.name} onChange={e=>set('name',e.target.value)} placeholder="e.g. John Kamau" required/></Field>
          <Field label="Phone number (M-Pesa)" hint="We send your M-Pesa payment prompt and delivery updates here." error={touched?errors.phone:''}><input name="phone" type="tel" inputMode="tel" autoComplete="tel" value={d.phone} onChange={e=>set('phone',e.target.value)} placeholder="0712 345 678" required/></Field>
          <Field label="Email (optional)" hint="For your receipt." error={touched?errors.email:''}><input name="email" type="email" inputMode="email" autoComplete="email" value={d.email} onChange={e=>set('email',e.target.value)} placeholder="you@example.com"/></Field>
          <p className="co-note"><StoreIcon name="info" size={16}/>We save what you type here, so we can call and help if you do not finish.</p>
        </div>
        <div className="co-card">
          <h2><span className="co-num">2</span>Delivery or pickup</h2>
          <div className="co-choice" role="radiogroup" aria-label="Delivery or pickup">
            <label className={d.delivery_method==='delivery'?'is-on':''}><input type="radio" name="dm" checked={d.delivery_method==='delivery'} onChange={()=>set('delivery_method','delivery')}/><StoreIcon name="truck" size={22}/><span><strong>Deliver to me</strong><small>Any county. Nairobi same or next day.</small></span></label>
            <label className={d.delivery_method==='pickup'?'is-on':''}><input type="radio" name="dm" checked={d.delivery_method==='pickup'} onChange={()=>set('delivery_method','pickup')}/><StoreIcon name="pin" size={22}/><span><strong>Pick up, free</strong><small>Shop 1, Spiral Heights Towers Guest House, River Road, Nairobi.</small></span></label>
          </div>
          {d.delivery_method==='delivery'?<>
            <Field label="Town or area" error={touched?errors.area:''}><input name="area" autoComplete="address-level2" value={d.area} onChange={e=>set('area',e.target.value)} placeholder="e.g. Ruiru, Kisumu CBD, Eldoret" required/></Field>
            <Field label="Building, street or landmark (optional)"><input name="address" autoComplete="street-address" value={d.address} onChange={e=>set('address',e.target.value)} placeholder="e.g. Opposite Total petrol station"/></Field>
            <p className="co-note"><StoreIcon name="info" size={16}/>Free delivery within Nairobi CBD. Elsewhere in Nairobi we send it by Bolt or Uber, and upcountry by G4S courier; that fee is from KSh 1,000, and we confirm it before dispatch.</p>
          </>:<p className="co-note"><StoreIcon name="pin" size={16}/>We call you when your order is ready. Bring your order number.</p>}
          <details className="co-more"><summary>Add a note to your order</summary><textarea name="notes" rows={2} value={d.notes} onChange={e=>set('notes',e.target.value)} placeholder="Anything we should know"/></details>
        </div>
        {shown.length>0&&<div className="co-card co-ups">
          <h2><StoreIcon name="discount" size={20}/>Complete your setup</h2>
          <p className="co-ups-lead">Often bought together with what is in your cart. Tick to add it to this order.</p>
          {shown.map(o=>{const on=picked.includes(o.id);return <label key={o.id} className={'co-up'+(on?' is-on':'')}>
            <input type="checkbox" checked={on} onChange={()=>setPicked(p=>on?p.filter(x=>x!==o.id):[...p,o.id])}/>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {o.image?<img src={brandedPhoto(o.image)} alt={o.name} width={64} height={64} loading="lazy"/>:<span className="co-noimg"><StoreIcon name="box" size={24}/></span>}
            <span className="co-up-txt"><strong>{o.name}</strong>{o.pitch&&<small>{o.pitch}</small>}{o.discount>0&&<em>{o.discount}% off when added to this order</em>}{o.stock>0&&o.stock<=5&&<small className="co-low">Only {o.stock} left in stock</small>}</span>
            <span className="co-up-price">{o.was&&<del>{ksh(o.was)}</del>}<strong>{ksh(o.price)}</strong><span className="co-up-add">{on?'Added':'Add'}</span></span>
          </label>})}
        </div>}
      </section>

      <aside className="co-side" aria-label="Order summary">
        <div className="co-card co-sum">
          <h2>Order summary <span>({count} item{count===1?'':'s'})</span></h2>
          <ul className="co-lines">{items.map(x=><li key={x.slug}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.image?<img src={brandedPhoto(x.image)} alt={x.name} width={56} height={56}/>:<span className="co-noimg"><StoreIcon name="box" size={22}/></span>}
            <div><Link href={'/product/'+x.slug+'/'}>{x.name}</Link><span className="co-qty"><button type="button" onClick={()=>setCartQty(x.slug,x.qty-1)} aria-label={'Reduce '+x.name}>-</button><b aria-live="polite">{x.qty}</b><button type="button" onClick={()=>setCartQty(x.slug,x.qty+1)} aria-label={'Increase '+x.name}>+</button><button type="button" className="co-rm" onClick={()=>removeFromCart(x.slug)}>Remove</button></span></div>
            <strong>{x.price>0?ksh(x.price*x.qty):'Price on request'}</strong></li>)}
            {chosen.map(o=><li key={o.id} className="co-line-up"><span className="co-noimg"><StoreIcon name="check" size={20}/></span><div><span>{o.name}</span><small>Added offer</small></div><strong>{ksh(o.price)}</strong></li>)}
          </ul>
          {unpriced.length>0&&<p className="co-note">Items marked "price on request" are not charged here. We confirm their price with you on WhatsApp.</p>}
          <dl className="co-totals"><div><dt>Subtotal</dt><dd>{ksh(subtotal+extras)}</dd></div>{saved>0&&<div className="co-save"><dt>You save today</dt><dd>{ksh(saved)}</dd></div>}<div><dt>{d.delivery_method==='pickup'?'Pickup at River Road':'Delivery'}</dt><dd>{d.delivery_method==='pickup'?'Free':'Confirmed by phone'}</dd></div><div className="co-total"><dt>Pay now</dt><dd>{ksh(total)}</dd></div></dl>
          {error&&<p className="co-error" role="alert">{error}</p>}
          {paymentAttempt&&error&&!busy&&<p className="co-note"><Link href={'/checkout/complete/?reference='+encodeURIComponent(paymentAttempt.reference)}>Check payment status</Link>{paymentAttempt.accessCode&&paymentAttempt.payload===JSON.stringify({items:priced.map(x=>({slug:x.slug,qty:x.qty})),customer:d,upsells:chosen.map(o=>o.id)})&&<> · <a href={'https://checkout.paystack.com/'+paymentAttempt.accessCode}>Open secure Paystack checkout</a></>}</p>}
          <button type="submit" className="co-btn-pay" disabled={busy||!ready||total<=0}>{busy?'Please wait...':<><StoreIcon name="secure" size={20}/>Pay now · {ksh(total)}</>}</button>
          {!ready&&<p className="co-note" role="status">Online payment is temporarily unavailable. Please check back or order via WhatsApp.</p>}
          {ready&&<p className="co-paywith">M-Pesa · Visa · Mastercard, processed by Paystack. We never see your PIN or card number.</p>}
          {ready&&<div className="co-or"><span>or</span></div>}
          <button type="button" className="co-btn-wa co-wa-checkout" disabled={busy} onClick={()=>void viaWhatsapp()}><StoreIcon name="chat" size={20}/>{busy&&!ready?'Please wait...':'Checkout via WhatsApp'}</button>
          <p className="co-paywith">{ready?'Prefer to chat first? We save your order and open WhatsApp with it written out. Pay when we confirm.':'We save your order and open WhatsApp with it written out. Pay by M-Pesa when we confirm.'}</p>
          <ul className="co-trust"><li><StoreIcon name="shield" size={18}/>Warranty where the brand provides one</li><li><StoreIcon name="returns" size={18}/>Wrong or faulty item? Report it within 7 days</li><li><StoreIcon name="pin" size={18}/>Real shop on River Road, Nairobi</li><li><StoreIcon name="call" size={18}/>Questions? Call <a href="tel:+254728901605">0728 901 605</a></li></ul>
        </div>
      </aside>
      <div className="co-sticky" aria-hidden={busy}><span><small>Pay now</small><strong>{ksh(total)}</strong></span><><button type="submit" className="co-btn-pay" disabled={busy||!ready||total<=0}>{busy?'Please wait...':'Pay now'}</button><button type="button" className="co-btn-wa co-wa-checkout" disabled={busy} onClick={()=>void viaWhatsapp()}><StoreIcon name="chat" size={20}/>Checkout via WhatsApp</button></></div>
    </form>
  </main>;
}

function Field({label,hint,error,children}:{label:string;hint?:string;error?:string;children:React.ReactNode}){
  return <label className={'co-field'+(error?' has-error':'')}><span className="co-label">{label}</span>{children}{error?<span className="co-err">{error}</span>:hint?<span className="co-hint">{hint}</span>:null}</label>}
