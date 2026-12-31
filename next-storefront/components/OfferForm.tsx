'use client';
import {useEffect,useRef,useState} from 'react';import {StoreIcon} from './StoreIcon';
// Short order form for ad landing pages. The order is saved in the admin (price set by the database)
// and staff get the usual order email. WhatsApp is offered afterwards, never forced.
type Win=Window&{gtag?:(...a:unknown[])=>void;fbq?:(...a:unknown[])=>void};
const phoneOk=(v:string)=>/^(?:254|0)?[17]\d{8}$/.test(v.replace(/[^0-9]/g,''));
export type OfferOption={slug:string;name:string;price:number;wa:string};
export function OfferForm({options,pick,note}:{options:OfferOption[];pick?:string;note?:string}){
  const [chosen,setChosen]=useState(options[0].slug);const {slug,name,price,wa}=options.find(o=>o.slug===chosen)??options[0];
  // An "Order this one" button beside a product also chooses it here.
  useEffect(()=>{const click=(e:Event)=>{const s=(e.target as Element|null)?.closest?.('[data-pick]')?.getAttribute('data-pick');if(s){setChosen(s);setDone(null)}};document.addEventListener('click',click);return()=>document.removeEventListener('click',click)},[]);
  const [d,setD]=useState({name:'',phone:'',area:''});const [pickup,setPickup]=useState(false);
  const [touched,setTouched]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const [done,setDone]=useState<{reference:string;url:string}|null>(null);
  const form=useRef<HTMLFormElement>(null);const ok=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(done){ok.current?.focus({preventScroll:true});ok.current?.scrollIntoView({block:'center'})}},[done]);
  const bad={name:d.name.trim().length<2?'Enter your name':'',phone:!phoneOk(d.phone)?'Enter a Kenyan number, for example 0712 345 678':'',area:!pickup&&d.area.trim().length<2?'Enter your town or area':''};
  async function submit(e:React.FormEvent){e.preventDefault();if(busy)return;setTouched(true);setError('');
    const first=(['name','phone','area'] as const).find(k=>bad[k]);
    if(first){(form.current?.elements.namedItem(first) as HTMLInputElement|null)?.focus();return}
    setBusy(true);
    try{const r=await fetch('/api/checkout/whatsapp/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:[{slug,qty:1}],customer:{...d,area:pickup?'':d.area,delivery_method:pickup?'pickup':'delivery',notes:'Ordered on the offer landing page'}})});
      const j=await r.json().catch(()=>({}));
      if(!r.ok||!j.reference){setError(j.error||'We could not save your order. Please try again or use WhatsApp below.');return}
      try{const w=window as Win;w.gtag?.('event','generate_lead',{send_to:'G-1KF8FKYV4N',currency:'KES',value:price,item_name:name,transaction_id:j.reference});w.fbq?.('track','Lead',{content_name:name,currency:'KES',value:price})}catch{}
      setDone({reference:j.reference,url:String(j.url||wa)});
    }catch{setError('No connection. Check your internet and try again.')}finally{setBusy(false)}}
  if(done)return <div className="lp-done" ref={ok} tabIndex={-1} role="status"><span><StoreIcon name="check" size={30}/></span><h2>Order received</h2><p>Your order number is <strong>{done.reference}</strong>.</p><p>We will call you on <strong>{d.phone}</strong> to confirm {pickup?'your pickup':'delivery'} and payment. The shop is open Monday to Saturday, 8am to 5pm.</p><a className="lp-btn lp-wa" href={done.url} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={22}/>Confirm faster on WhatsApp</a></div>;
  const field=(k:'name'|'phone'|'area',label:string,props:React.InputHTMLAttributes<HTMLInputElement>)=>{const err=touched?bad[k]:'';return <label className={'lp-field'+(err?' is-bad':'')}><span>{label}</span><input name={k} value={d[k]} onChange={e=>setD(x=>({...x,[k]:e.target.value}))} aria-invalid={!!err} aria-describedby={err?'lp-e-'+k:undefined} {...props}/>{err&&<small id={'lp-e-'+k}>{err}</small>}</label>};
  return <form ref={form} className="lp-form" onSubmit={submit} noValidate>
    <h2>Order yours now</h2><p className="lp-form-sub">No payment on this page. We call you to confirm first.</p>
    {options.length>1&&<label className="lp-field"><span>{pick}</span><select name="product" value={slug} onChange={e=>setChosen(e.target.value)}>{options.map(o=><option key={o.slug} value={o.slug}>{o.name} - KSh {o.price.toLocaleString('en-KE')}</option>)}</select></label>}
    {field('name','Your name',{autoComplete:'name',placeholder:'John Kamau'})}
    {field('phone','Phone number',{type:'tel',inputMode:'tel',autoComplete:'tel',placeholder:'0712 345 678'})}
    <div className="lp-choice" role="radiogroup" aria-label="Delivery or pickup"><label className={pickup?'':'is-on'}><input type="radio" name="how" checked={!pickup} onChange={()=>setPickup(false)}/>Deliver to me</label><label className={pickup?'is-on':''}><input type="radio" name="how" checked={pickup} onChange={()=>setPickup(true)}/>I will pick up</label></div>
    {pickup?<p className="lp-form-note">Pick up free at Shop 1, Spiral Heights Towers Guest House, River Road, Nairobi.</p>:field('area','Town or area',{autoComplete:'address-level2',placeholder:'Ruiru, Kisumu, Eldoret...'})}
    <div className="lp-total"><span>{name}{note&&<small>{note}</small>}</span><strong>KSh {price.toLocaleString('en-KE')}</strong></div>
    {error&&<p className="lp-error" role="alert">{error}</p>}
    <button className="lp-btn lp-red" disabled={busy}>{busy?'Sending your order...':'Place my order'}</button>
    <a className="lp-btn lp-wa" href={wa} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={22}/>Order on WhatsApp</a>
  </form>}
