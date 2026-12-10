// Google Customer Reviews opt-in (https://support.google.com/merchants/answer/14629205).
// Shown only on the paid order confirmation page, and only when the customer gave a real email.

export const GCR_MERCHANT_ID=Number(process.env.GOOGLE_MERCHANT_ID||5929159144);
const placeholderDomain='@customers.magiespowertoolsandmachines.co.ke';

/** Add working days (the shop is closed on Sunday) and return YYYY-MM-DD in Nairobi time. */
export function estimatedDeliveryDate(from,workingDays){
  const nairobi=new Date(new Date(from).getTime()+3*3600e3);
  const d=new Date(Date.UTC(nairobi.getUTCFullYear(),nairobi.getUTCMonth(),nairobi.getUTCDate()));
  let left=workingDays;
  while(left>0){d.setUTCDate(d.getUTCDate()+1);if(d.getUTCDay()!==0)left--}
  if(d.getUTCDay()===0)d.setUTCDate(d.getUTCDate()+1);
  return d.toISOString().slice(0,10);
}

/** Survey settings for a paid order, or null when the opt-in should not be shown. */
export function customerReviewsOptIn({reference,email,paidAt,deliveryMethod},now=Date.now()){
  const mail=String(email||'').trim().toLowerCase();
  if(!reference||!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(mail)||mail.endsWith(placeholderDomain)||!GCR_MERCHANT_ID)return null;
  const paid=paidAt&&!Number.isNaN(Date.parse(paidAt))?Date.parse(paidAt):now;
  // Pickup and Nairobi orders are usually ready the next day; upcountry G4S takes 1 to 3 working days.
  const days=deliveryMethod==='pickup'?1:3;
  return {merchant_id:GCR_MERCHANT_ID,order_id:reference,email:mail,delivery_country:'KE',estimated_delivery_date:estimatedDeliveryDate(paid,days)};
}

/** Inline script that defines window.renderOptIn, safe to embed in HTML. */
export function optInScript(settings){
  const json=JSON.stringify(settings).replace(/[<\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
  return `window.renderOptIn=function(){window.gapi.load('surveyoptin',function(){window.gapi.surveyoptin.render(${json})})};`;
}
