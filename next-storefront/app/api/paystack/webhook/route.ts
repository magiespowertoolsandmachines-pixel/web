import {NextResponse} from 'next/server';import {validSignature,verifyAndRecord} from '../../../../lib/checkout.mjs';
export const dynamic='force-dynamic';
// Paystack webhook: set https://www.magiespowertoolsandmachines.co.ke/api/paystack/webhook/ as the Webhook URL in the Paystack dashboard.
// The signature is checked, and the payment is verified again with Paystack before the order is marked paid.
export async function POST(req:Request){
  const raw=await req.text();
  if(!validSignature(raw,req.headers.get('x-paystack-signature')))return new NextResponse('invalid signature',{status:401});
  try{const event=JSON.parse(raw);if(event?.event==='charge.success'&&event.data?.reference)await verifyAndRecord(String(event.data.reference))}
  catch(e){console.error('[paystack webhook]',e)}
  return NextResponse.json({received:true});
}
