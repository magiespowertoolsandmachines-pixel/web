import type {Metadata} from 'next';import Link from 'next/link';import {verifyAndRecord} from '../../../lib/checkout.mjs';import {ClearCart} from '../../../components/Checkout';import {TrackPaid} from '../../../components/VisitorTracking';import {StoreIcon} from '../../../components/StoreIcon';import {CustomerReviewsOptIn} from '../../../components/CustomerReviewsOptIn';
export const metadata:Metadata={title:'Order status',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
type Props={searchParams:Promise<{reference?:string;trxref?:string}>};
const WA='https://wa.me/254728901605?text=';
export default async function Complete({searchParams}:Props){
  const q=await searchParams;const reference=String(q.reference||q.trxref||'');
  let r:Awaited<ReturnType<typeof verifyAndRecord>>={state:'invalid'};
  try{r=await verifyAndRecord(reference)}catch{r={state:'pending',reference}}
  const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
  if(r.state==='paid')return <main className="co-done"><ClearCart/><TrackPaid/><CustomerReviewsOptIn reference={reference} email={r.email} paidAt={r.paidAt} deliveryMethod={r.deliveryMethod}/><div className="co-done-card">
    <span className="co-done-icon is-ok"><StoreIcon name="check" size={34}/></span><h1>Thank you, your order is paid</h1>
    <p className="co-done-ref">Order <strong>{reference}</strong>{r.amount?<> · {ksh(r.amount)} paid{r.channel==='mobile_money'?' with M-Pesa':r.channel==='card'?' by card':''}</>:null}</p>
    <ol className="co-next"><li><strong>We call you</strong> on your phone within working hours to confirm delivery or pickup.</li><li><strong>We pack and dispatch</strong>: Nairobi orders usually arrive the same or next day, upcountry in 1-3 working days.</li><li><strong>Keep your order number</strong>: it is your receipt and warranty reference.</li></ol>
    <div className="co-done-actions"><a className="co-btn-wa" href={WA+encodeURIComponent('Hello Magies, I have just paid for order '+reference+'.')} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/>Message us about this order</a><Link className="co-btn-ghost" href="/shop/">Continue shopping</Link></div>
  </div></main>;
  return <main className="co-done"><div className="co-done-card">
    <span className="co-done-icon"><StoreIcon name="info" size={34}/></span>
    <h1>{r.state==='failed'?'Payment was not completed':r.state==='invalid'?'Order not found':'We are confirming your payment'}</h1>
    <p>{r.state==='failed'?'No money was taken for this attempt. Your cart is still saved, so you can try again.':r.state==='invalid'?'We could not find that order. If you paid, please contact us with your M-Pesa message.':'This can take a minute with M-Pesa. Refresh this page shortly. If you received an M-Pesa confirmation, your order is safe.'}</p>
    {reference&&r.state!=='invalid'&&<p className="co-done-ref">Order <strong>{reference}</strong></p>}
    <div className="co-done-actions"><Link className="co-btn-pay" href="/checkout/">Back to checkout</Link><a className="co-btn-wa" href={WA+encodeURIComponent('Hello Magies, I need help with order '+reference+'.')} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/>WhatsApp us</a></div>
  </div></main>;
}
