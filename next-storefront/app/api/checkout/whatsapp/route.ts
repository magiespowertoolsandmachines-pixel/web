import {NextResponse} from 'next/server';import {CheckoutError,createOrder,whatsappOrderUrl} from '../../../../lib/checkout.mjs';
export const dynamic='force-dynamic';
// Checkout via WhatsApp: the order is saved (prices set by the database) so staff see it in the admin,
// then the shopper finishes in a WhatsApp chat with the order reference and items already written.
export async function POST(req:Request){
  let body:{items?:unknown;customer?:unknown;upsells?:unknown};
  try{const raw=await req.text();if(raw.length>20000)throw Error();body=JSON.parse(raw)}catch{return NextResponse.json({error:'Invalid request'},{status:400})}
  try{
    const order=await createOrder({items:body.items,customer:body.customer,upsells:body.upsells,channel:'whatsapp'});
    if(!order?.reference)return NextResponse.json({error:'Your cart has no items with an online price.'},{status:400});
    return NextResponse.json({reference:order.reference,amount:order.amount,url:whatsappOrderUrl(order)});
  }catch(e){const msg=e instanceof CheckoutError?e.message:'Something went wrong. Please try again or call +254 728 901605.';if(!(e instanceof CheckoutError))console.error('[checkout whatsapp]',e);return NextResponse.json({error:msg},{status:400})}
}
