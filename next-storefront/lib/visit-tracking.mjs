// Server side of visitor journeys: checks each event, then hands it to the database function record_visit.
// No name, phone number, IP address or message text is accepted or stored.
import {storeEnv} from './store.mjs';
import {browserOf,systemOf} from './traffic-source.mjs';
export const KINDS=['page','whatsapp','call','email','directions','cart','checkout','order_whatsapp','paid'];
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT=/bot|crawl|spider|slurp|preview|facebookexternalhit|lighthouse|headless|monitor|curl|wget|python|axios|node-fetch/i;
const text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
// Long digit runs and email addresses are removed, in case one reaches a label or a campaign name.
const safe=(v,n)=>text(v,n).replace(/\S+@\S+/g,'').replace(/\+?\d[\d\s-]{7,}\d/g,'').trim();
export function isBot(userAgent){return !userAgent||BOT.test(userAgent)}
const campaign=v=>/^Google campaign \d{5,14}$/.test(v)?v:safe(v,80);
/** system, browser and county come from the server, not from the visitor's message. */
export function cleanEvent(raw,{userAgent='',county=''}={}){
  if(!raw||typeof raw!=='object'||!UUID.test(raw.sid)||!UUID.test(raw.vid)||!KINDS.includes(raw.kind))return null;
  const path=text(raw.path,200).split(/[?#]/)[0];if(!/^\/(?!\/)/.test(path)||/^\/(admin|account|api|maintenance)(\/|$)/.test(path))return null;
  const landing=text(raw.landing,200).split(/[?#]/)[0];
  return {sid:raw.sid.toLowerCase(),vid:raw.vid.toLowerCase(),kind:raw.kind,path,label:safe(raw.label,120),source:safe(raw.source,60)||'Direct or unknown',medium:safe(raw.medium,40),campaign:campaign(raw.campaign),ad:safe(raw.ad,80),keyword:safe(raw.keyword,80),county:text(county,40),system:systemOf(userAgent),browser:browserOf(userAgent),referrer:text(raw.referrer,120),landing:/^\/(?!\/)/.test(landing)?landing:path,device:['Phone','Tablet','Computer'].includes(raw.device)?raw.device:''};
}
export async function recordVisit(event,env=process.env,request=fetch){
  const cfg=storeEnv(env);if(!cfg||env.SEO_NOINDEX==='1')return false;
  const r=await request(new URL('/rest/v1/rpc/record_visit',cfg.url),{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify({p:event}),cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!r.ok)throw Error('record_visit '+r.status);return true;
}
