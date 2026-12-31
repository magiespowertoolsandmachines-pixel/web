import {readFile} from 'node:fs/promises';import {join} from 'node:path';
import {ORDER_PAGES,fillPrices} from '../../../lib/order-pages.mjs';import {storeEnv} from '../../../lib/store.mjs';
// Facebook ad pages: one product, one short order form. Orders are saved by the landing-order function and show in the admin.
export const revalidate=60;
export const dynamic='force-static';
export function generateStaticParams(){return []}
// Google Ads goals: "Submit lead form" (an order form was sent) and "WhatsApp tap". The pages report the events; this passes them on.
const ADS_FORM_SENT='AW-18650282980/_X7QCPemqtkdEOT3kr1F',ADS_WHATSAPP_TAP='AW-18650282980/Yyu7CNKuzdcdEOT3kr1F';
const TRACK=`<script defer data-site="kd6f71f328629" src="https://www.kiti.co.ke/k.js"></script><script async src="https://www.googletagmanager.com/gtag/js?id=G-1KF8FKYV4N"></script><script>window.dataLayer=window.dataLayer||[];function gtag(t,n,d){dataLayer.push(arguments);if(t==='event'&&n==='generate_lead')gtag('event','conversion',{send_to:'${ADS_FORM_SENT}',value:d.value,currency:'KES',transaction_id:d.transaction_id});if(t==='event'&&n==='whatsapp_click')gtag('event','conversion',{send_to:'${ADS_WHATSAPP_TAP}'})}gtag('js',new Date());gtag('config','G-1KF8FKYV4N');gtag('config','AW-18650282980');!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','228014485909424');fbq('track','PageView');</script>`;
// Keeps the details once a valid phone number is typed, so the shop can call people who do not press the button.
const LEAD=`<script>addEventListener('DOMContentLoaded',()=>{const f=document.getElementById('f');if(!f||!crypto.randomUUID)return;const key=crypto.randomUUID(),v=n=>(f.elements[n]&&f.elements[n].value||'').trim(),q=new URLSearchParams(location.search);let t,last='';const send=()=>{clearTimeout(t);if(!/^(?:254|0)?[17]\\d{8}$/.test(v('phone').replace(/\\D/g,''))||v('website'))return;const o=f.querySelector('[name=option]:checked');const b=JSON.stringify({key,page:location.pathname.split('/')[2],option:o?o.value:'main',name:v('name'),phone:v('phone'),area:v('place'),from:q.get('utm_source')||(q.has('fbclid')?'facebook':'')});if(b===last)return;last=b;fetch('/api/checkout/lead/',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:b}).catch(()=>{})};const soon=()=>{clearTimeout(t);t=setTimeout(send,1200)};f.addEventListener('input',soon);f.addEventListener('change',soon);f.addEventListener('click',e=>{if(e.target.closest('.chips'))soon()});f.addEventListener('submit',()=>clearTimeout(t));addEventListener('pagehide',()=>{if(!f.hidden&&last!=='')send()})})</script>`;
async function livePrices(page:string){
  const cfg=storeEnv();if(!cfg)return null;
  try{const r=await fetch(`${cfg.url}/rest/v1/rpc/landing_prices?p_page=${page}`,{headers:{apikey:cfg.key,Accept:'application/json'},next:{revalidate:60},signal:AbortSignal.timeout(6000)});return r.ok?await r.json():null}catch{return null}
}
export async function GET(_:Request,{params}:{params:Promise<{page:string}>}){
  const {page}=await params;
  if(!Object.hasOwn(ORDER_PAGES,page))return new Response('<!DOCTYPE html><meta name="viewport" content="width=device-width"><title>Page not found</title><p>This page is not available. <a href="/">Go to Magies Power Tools</a></p>',{status:404,headers:{'Content-Type':'text/html; charset=utf-8'}});
  const [html,live]=await Promise.all([readFile(join(process.cwd(),'public/brand/order/p',page+'.html'),'utf8'),livePrices(page)]);
  return new Response(fillPrices(html,page,live).replace('<!--TRACK-->',()=>TRACK+LEAD),{headers:{'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex'}});
}
