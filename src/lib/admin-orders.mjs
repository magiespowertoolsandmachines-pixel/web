export const orderStatuses=Object.freeze([['pending','Pending'],['confirmed','Confirmed'],['shipped','Shipped'],['completed','Completed'],['cancelled','Cancelled']]);
export const paymentStatuses=Object.freeze([['unpaid','Not paid yet'],['paid','Paid'],['failed','Payment failed'],['refunded','Refunded']]);
/** Total of the order lines. Unfinished numbers count as nothing. */
export function orderTotal(lines){return lines.reduce((n,x)=>{const v=Number(x.quantity)*Number(x.unit_price);return n+(Number.isFinite(v)&&v>0?v:0)},0)}
/** 254712345678 is shown as 0712345678. */
export function phoneLocal(v){const t=String(v??'').trim();return /^\+?254\d{9}$/.test(t)?'0'+t.replace(/^\+?254/,''):t}
/** Filter for the order search box: reference, customer name or phone. Characters with a meaning in the filter are removed. */
export function orderSearch(q){const t=String(q).replace(/[%_,()"\\*:]/g,' ').replace(/\s+/g,' ').trim();if(!t)return '';const d=t.replace(/[^\d]/g,'').replace(/^(?:254|0)/,'');
  return ['reference','customer_name'].map(c=>c+'.ilike.%'+t+'%').concat(d.length>=3&&/^[\d+ -]+$/.test(t)?['phone.ilike.%'+d+'%']:[]).join(',')}
/** Plain words for the result of a bulk delete. */
export function deletedText(r){const n=Number(r?.deleted)||0,kept=Array.isArray(r?.kept)?r.kept:[];const a=n+' order'+(n===1?'':'s')+' deleted.';if(!kept.length)return a;return a+' Kept: '+kept.map(k=>k.reference+' ('+k.why+')').join(', ')+'.'}
/** Where an order came from. */
export function sourceLabel(v){const t=String(v??'');if(t.startsWith('landing-'))return 'Order page: '+t.slice(8).replaceAll('-',' ');return ({'whatsapp-checkout':'WhatsApp checkout','website-checkout':'Website checkout',checkout:'Website checkout',admin:'Added by staff'})[t]??t}
