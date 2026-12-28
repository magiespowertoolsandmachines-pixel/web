'use client';
import {useEffect,useRef} from 'react';import {usePathname} from 'next/navigation';
import {deviceKind,hasCampaign,trafficSource} from '../lib/traffic-source.mjs';
// Visitor journeys: which source a visit came from, the pages opened and the contact buttons tapped.
// Uses a random number kept in this browser. Never sends names, phone numbers or the text of a WhatsApp message.
type Visit={sid:string;vid:string;last:number;source:string;medium:string;campaign:string;ad:string;keyword:string;referrer:string;landing:string};
type Win=Window&{gtag?:(...a:unknown[])=>void;dataLayer?:unknown[];fbq?:(...a:unknown[])=>void};
const VISIT='magies-visit',VISITOR='magies-visitor',GAP=30*60*1000;
const id=()=>{const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};
let memory:Visit|null=null,memoryId='',arrival=true;
const optedOut=()=>{const n=navigator as Navigator&{globalPrivacyControl?:boolean};return n.globalPrivacyControl===true||n.doNotTrack==='1'||n.webdriver===true};
function visit():Visit{
  const now=Date.now();let v=memory;
  if(!v)try{v=JSON.parse(localStorage.getItem(VISIT)||'null')}catch{}
  // A new ad or tagged link starts a new visit, but only when the page is first opened, not on every click after it.
  if(!v||typeof v.sid!=='string'||now-v.last>GAP||(arrival&&hasCampaign(location.href)&&performance.getEntriesByType('navigation').every(n=>(n as PerformanceNavigationTiming).type==='navigate'))){
    let vid=memoryId;if(!vid)try{vid=localStorage.getItem(VISITOR)||''}catch{}
    if(!/^[0-9a-f-]{36}$/.test(vid))vid=id();memoryId=vid;try{localStorage.setItem(VISITOR,vid)}catch{}
    v={sid:id(),vid,last:now,landing:location.pathname,...trafficSource({url:location.href,referrer:document.referrer,userAgent:navigator.userAgent})};
  }
  arrival=false;v={...v,last:now};memory=v;try{localStorage.setItem(VISIT,JSON.stringify(v))}catch{}return v;
}
export function track(kind:string,label=''){
  try{
    if(optedOut())return;const {last:_l,...v}=visit();void _l;
    const body=JSON.stringify({...v,kind,label,path:location.pathname,device:deviceKind(navigator.userAgent,screen.width)});
    if(!navigator.sendBeacon?.('/api/visit/',new Blob([body],{type:'text/plain'})))void fetch('/api/visit/',{method:'POST',body,keepalive:true}).catch(()=>{});
  }catch{}
}
// Tell Google Analytics and Meta about contact taps, so WhatsApp and call leads can count as conversions in ads.
function tellAds(name:string,label:string){
  try{const w=window as Win,layer=w.dataLayer=w.dataLayer||[];
    // Google loads through Tag Manager, which reads Google tag commands from this list. They must be pushed as "arguments".
    const send=w.gtag??function(..._a:unknown[]){void _a;layer.push(arguments)};
    send('event',name,{send_to:'G-1KF8FKYV4N',page_path:location.pathname,item_name:label});
    w.fbq?.('track','Contact',{content_name:label})}catch{}
}
function productOf(a:Element){
  const card=a.closest('article,.hero-slide,.shop-card')?.querySelector('a[href*="/product/"]')?.getAttribute('href');
  const slug=(/\/product\/([a-z0-9-]+)/.exec(card||'')||/\/product\/([a-z0-9-]+)/.exec(location.pathname)||[])[1];
  return slug?slug.replace(/-/g,' '):'';
}
/** Placed on the order page once a payment is confirmed. */
export function TrackPaid(){useEffect(()=>{track('paid')},[]);return null}
export function VisitorTracking(){
  const path=usePathname(),seen=useRef('');
  useEffect(()=>{if(!path||seen.current===path)return;seen.current=path;
    track('page');if(path==='/checkout/'||path==='/checkout')track('checkout');
    if(/^\/checkout\/sent\/?$/.test(path))track('order_whatsapp');
  },[path]);
  useEffect(()=>{
    const click=(e:Event)=>{const a=(e.target as Element|null)?.closest?.('a[href]');if(!a)return;const h=a.getAttribute('href')||'';
      const kind=/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h)?'whatsapp':h.startsWith('tel:')?'call':h.startsWith('mailto:')?'email':/^https:\/\/(maps\.app\.goo\.gl|(www\.)?google\.[a-z.]+\/maps)/.test(h)?'directions':'';
      if(!kind)return;const label=productOf(a);track(kind,label);
      if(kind==='whatsapp')tellAds('whatsapp_click',label);if(kind==='call')tellAds('call_click',label)};
    const cart=(e:Event)=>track('cart',String((e as CustomEvent).detail||''));
    document.addEventListener('click',click,true);window.addEventListener('magies-cart-added',cart);
    return()=>{document.removeEventListener('click',click,true);window.removeEventListener('magies-cart-added',cart)}
  },[]);
  return null;
}
