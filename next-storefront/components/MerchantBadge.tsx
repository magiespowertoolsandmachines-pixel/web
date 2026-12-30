'use client';
import Script from 'next/script';import {usePathname} from 'next/navigation';import {useEffect} from 'react';
import {GCR_MERCHANT_ID} from '../lib/customer-reviews.mjs';
// Google Customer Reviews badge (https://support.google.com/merchants/answer/14632921).
// Bottom left so it never covers the WhatsApp and back-to-top buttons on the right; on phones it sits
// above the bottom menu bar. Hidden on checkout pages, where the sticky Pay bar lives.
type Widget={start:(o:Record<string,unknown>)=>void};
const settings={merchant_id:GCR_MERCHANT_ID,position:'LEFT_BOTTOM',region:'KE',sideMargin:24,bottomMargin:24,mobileSideMargin:12,mobileBottomMargin:84};
const widgetNodes=()=>Array.from(document.querySelectorAll<HTMLElement>('body > [id*="merchantwidget" i], body > [class*="merchantwidget" i], iframe[src*="merchantwidget"], iframe[id*="merchantwidget" i]')).filter(n=>n.tagName!=='SCRIPT');
let started=false;
function startWidget(){
  const w=(window as unknown as {merchantwidget?:Widget}).merchantwidget;
  if(!w||started||/^\/(checkout|offers)\//.test(window.location.pathname))return;
  started=true;w.start(settings);
}
export function MerchantBadge(){
  const path=usePathname()||'/';const hide=/^\/(checkout|offers)(\/|$)/.test(path);
  useEffect(()=>{if(!hide)startWidget();widgetNodes().forEach(n=>{n.style.display=hide?'none':''})},[hide]);
  if(!GCR_MERCHANT_ID)return null;
  return <Script id="merchantWidgetScript" src="https://www.gstatic.com/shopping/merchant/merchantwidget.js" strategy="lazyOnload" onLoad={startWidget}/>;
}
