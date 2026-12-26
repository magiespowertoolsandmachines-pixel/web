import {NextResponse} from 'next/server';import {CheckoutError,checkoutReady,createOrder,checkPopupCredentials,checkPopupOrder,popupOptions,popupReady,startPayment} from '../../../lib/checkout.mjs';
export const dynamic='force-dynamic';
// Checks the Paystack key first (so a bad key never leaves an unpaid order behind), then saves the order with
// database prices. Returns direct popup parameters, or a server-started payment when no matching public key is set.
export async function POST(req:Request){
  if(!checkoutReady())return NextResponse.json({error:'Online payment is being set up. Please order on WhatsApp or call +254 728 901605.',whatsapp:true},{status:503});
  let body:{items?:unknown;customer?:unknown;upsells?:unknown};
  try{const raw=await req.text();if(raw.length>20000)throw Error();body=JSON.parse(raw)}catch{return NextResponse.json({error:'Invalid request'},{status:400})}
  try{
    await checkPopupCredentials();
    const order=await createOrder({items:body.items,customer:body.customer,upsells:body.upsells});
    if(!order?.reference||!(Number(order.amount)>0))return NextResponse.json({error:'Your cart has no items with an online price.'},{status:400});
    if(!popupReady()){const pay=await startPayment(order);return NextResponse.json({reference:order.reference,amount:order.amount,accessCode:pay.access_code},{headers:{'Cache-Control':'no-store'}})}
    await checkPopupOrder(order);
    return NextResponse.json({reference:order.reference,amount:order.amount,popup:popupOptions(order)},{headers:{'Cache-Control':'no-store'}});
  }catch(e){const msg=e instanceof CheckoutError?e.message:'Something went wrong. Please try again or WhatsApp us on +254 728 901605.';if(!(e instanceof CheckoutError))console.error('[checkout]',e);return NextResponse.json({error:msg},{status:400})}
}
