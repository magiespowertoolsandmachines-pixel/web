'use client';
import {useEffect} from 'react';
// Tells Google Analytics and Meta about WhatsApp and call taps, so these leads can count as conversions in ads.
// Visitor statistics are handled by Kiti (see app/layout.tsx).
type Win=Window&{gtag?:(...a:unknown[])=>void;dataLayer?:unknown[];fbq?:(...a:unknown[])=>void};
function tellAds(name:string,label:string){
  try{const w=window as Win,layer=w.dataLayer=w.dataLayer||[];
    // Google loads through Tag Manager, which reads Google tag commands from this list. They must be pushed as "arguments".
    const send=w.gtag??function(..._a:unknown[]){void _a;layer.push(arguments)};
    send('event',name,{send_to:'G-1KF8FKYV4N',page_path:location.pathname,item_name:label});
    if(name==='whatsapp_click')send('event','conversion',{send_to:ADS_WHATSAPP_TAP});
    w.fbq?.('track','Contact',{content_name:label})}catch{}
}
// Google Ads goal "WhatsApp tap" (Goals > Contact). Kept apart from Purchase, which counts only completed payments.
const ADS_WHATSAPP_TAP='AW-18650282980/Yyu7CNKuzdcdEOT3kr1F';
function productOf(a:Element){
  const card=a.closest('article,.hero-slide,.shop-card')?.querySelector('a[href*="/product/"]')?.getAttribute('href');
  const slug=(/\/product\/([a-z0-9-]+)/.exec(card||'')||/\/product\/([a-z0-9-]+)/.exec(location.pathname)||[])[1];
  return slug?slug.replace(/-/g,' '):'';
}
export function ContactConversions(){
  useEffect(()=>{
    const click=(e:Event)=>{const a=(e.target as Element|null)?.closest?.('a[href]');if(!a)return;const h=a.getAttribute('href')||'';
      if(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h))tellAds('whatsapp_click',productOf(a));else if(h.startsWith('tel:'))tellAds('call_click',productOf(a))};
    document.addEventListener('click',click,true);
    return()=>document.removeEventListener('click',click,true);
  },[]);
  return null;
}
