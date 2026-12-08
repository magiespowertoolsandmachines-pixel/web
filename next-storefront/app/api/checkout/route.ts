import {NextResponse} from 'next/server';import {CheckoutError,checkoutReady,createOrder,startPayment} from '../../../lib/checkout.mjs';
export const dynamic='force-dynamic';
// Creates the order (prices set by the database) and starts a Paystack payment for it.
export async function POST(req:Request){
  if(!checkoutReady())return NextResponse.json({error:'Online payment is being set up. Please order on WhatsApp or call +254 728 901605.',whatsapp:true},{status:503});
  let body:{items?:unknown;customer?:unknown;upsells?:unknown};
  try{const raw=await req.text();if(raw.length>20000)throw Error();body=JSON.parse(raw)}catch{return NextResponse.json({error:'Invalid request'},{status:400})}
  try{
    const order=await createOrder({items:body.items,customer:body.customer,upsells:body.upsells});
    if(!order?.reference||!(Number(order.amount)>0))return NextResponse.json({error:'Your cart has no items with an online price.'},{status:400});
    const pay=await startPayment(order);
    return NextResponse.json({reference:order.reference,amount:order.amount,url:pay.authorization_url,accessCode:pay.access_code});
  }catch(e){const msg=e instanceof CheckoutError?e.message:'Something went wrong. Please try again or WhatsApp us on +254 728 901605.';if(!(e instanceof CheckoutError))console.error('[checkout]',e);return NextResponse.json({error:msg},{status:400})}
}
