import type {Metadata} from 'next';import Image from '../../../components/Photo';import Link from 'next/link';import {notFound} from 'next/navigation';import '../offer.css';
import {LANDINGS,landingPath} from '../../../lib/offers.mjs';import {abs,robotsFor} from '../../../lib/seo.mjs';import {loadProduct,storeContact,whatsappLink} from '../../../lib/store.mjs';
import {OfferForm} from '../../../components/OfferForm';import {StoreIcon} from '../../../components/StoreIcon';
// Google Ads landing pages: one product group, one job, no shop menu. The words are in lib/offers.mjs.
// Made on the first visit and then kept, so a deploy never depends on the shop data being reachable.
export const revalidate=60;
export function generateStaticParams(){return []}
type Props={params:Promise<{offer:string}>};
const money=(n:number)=>'KSh '+n.toLocaleString('en-KE');
async function offer(slug:string){
  const page=LANDINGS.find(l=>l.slug===slug);if(!page)return null;
  const found=await Promise.all(page.products.map(s=>loadProduct(s).catch(()=>null)));
  const items=found.flatMap(p=>{const price=p?Number(p.salePrice??p.price):0;return p&&price>0?[{slug:p.slug,name:p.name,price,image:p.image,alt:p.imageAlt,about:p.shortDescription,facts:p.specs.filter(([k]:[string,string])=>!/^(brand|model|product type|tool type|pump type)$/i.test(k)).slice(0,5) as [string,string][],
    wa:whatsappLink(`Hello Magies, I want the ${p.name} at ${money(price)}.`)}]:[]});
  return {page,items};
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const o=await offer((await params).offer);if(!o||!o.items.length)return {robots:robotsFor(true)};
  const from=Math.min(...o.items.map(i=>i.price));const title=`${o.page.title} ${o.items.length>1?'from':'at'} ${money(from)}`;
  // The shop category page is the one for normal Google results; this page is for ads only.
  return {title,description:o.page.lead,robots:robotsFor(true),alternates:{canonical:abs(landingPath(o.page.slug))},openGraph:{title,description:o.page.lead,url:abs(landingPath(o.page.slug)),images:o.items[0].image?[{url:o.items[0].image}]:[]}};
}
export default async function Page({params}:Props){
  const o=await offer((await params).offer);if(!o)notFound();const {page,items}=o;
  // The shop data could not be read: never show a page without prices.
  if(!items.length)throw Error('Offer products are not available');
  const many=items.length>1,from=Math.min(...items.map(i=>i.price)),wa=many?whatsappLink(`Hello Magies, I want to order from your ${page.title.toLowerCase()}. Please help me choose.`):items[0].wa;
  const faqs:[string,string][]=[page.faq,
    ['How do I pay?','Place your order first. We call you to confirm stock and delivery, then you pay by M-Pesa or card.'],
    ['How much is delivery?','Delivery is free within Nairobi CBD. Outside the CBD the fee starts from KSh 1,000 and we confirm it with you before dispatch. Upcountry orders go by G4S. Pickup at our River Road shop is free.'],
    ['Is there a warranty?','Yes, 1 year from Magies. Keep your receipt for any claim.'],
    ['What if something arrives faulty?','Tell us within 7 days with a photo or short video on WhatsApp, and we will sort it out under our returns policy.']];
  return <div className="lp">
    <header className="lp-top"><Link href="/" aria-label="Magies Power Tools & Machines home"><Image src="/brand/magies-logo.png" alt="Magies Power Tools & Machines" width={150} height={56} priority/></Link><a href={storeContact.phoneHref}><StoreIcon name="call" size={20}/><span>+254 728 901 605</span></a></header>
    <section className="lp-hero"><div className="lp-in">
      <div className="lp-copy"><p className="lp-tag">{page.tag}</p><h1>{page.title} <span>{page.accent}</span></h1><p className="lp-lead">{page.lead}</p>
        <p className="lp-price">{many&&<small className="lp-from">Prices from</small>}<small>KSh</small> {from.toLocaleString('en-KE')}</p>
        <div className="lp-ctas"><a className="lp-btn lp-red" href="#order">Order now</a><a className="lp-btn lp-wa" href={wa} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={22}/>WhatsApp us</a></div></div>
      {items[0].image&&<div className="lp-photo"><Image src={items[0].image} alt={items[0].alt} width={640} height={550} sizes="(max-width:760px) 92vw, 560px" priority/></div>}
    </div></section>
    <ul className="lp-trust"><li><StoreIcon name="shield" size={24}/>1 year warranty</li><li><StoreIcon name="truck" size={24}/>Delivery to every county</li><li><StoreIcon name="phone" size={24}/>Pay by M-Pesa or card</li><li><StoreIcon name="pin" size={24}/>Shop on River Road</li></ul>
    <div className="lp-in lp-main"><section className="lp-items"><h2>{many?'Prices and choices':'What you get'}</h2>
      {items.map(i=><article key={i.slug}>{i.image?<Image src={i.image} alt={i.alt} width={480} height={480} sizes="(max-width:600px) 80vw, 260px"/>:<span/>}<div><h3>{i.name}</h3><p className="lp-cost">{money(i.price)}</p>{i.facts.length?<ul>{i.facts.map(([k,v])=><li key={k}>{k}: {v}</li>)}</ul>:<p>{i.about}</p>}<a className="lp-btn lp-red lp-pick" href="#order" data-pick={i.slug}>Order this one</a></div></article>)}
      <p className="lp-more"><Link href={page.more}>See more in our shop</Link></p>
    </section>
    <aside id="order" className="lp-order"><OfferForm options={items.map(({slug,name,price,wa})=>({slug,name,price,wa}))} pick={page.pick}/></aside></div>
    <section className="lp-how"><div className="lp-in"><h2>How your order works</h2><ol><li><h3>Place your order</h3><p>Fill in your name, phone and town, or send us a WhatsApp message.</p></li><li><h3>We call you</h3><p>We confirm stock, the delivery fee and payment before anything is sent.</p></li><li><h3>Get your order</h3><p>Collect at River Road or have it delivered to you.</p></li></ol></div></section>
    <section className="lp-in lp-faq"><h2>Before you order</h2><div>{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <section className="lp-end"><div className="lp-in"><h2>{page.title} {many?'from':'for'} {money(from)}</h2><div className="lp-ctas"><a className="lp-btn lp-red" href="#order">Order now</a><a className="lp-btn lp-ghost" href={storeContact.phoneHref}><StoreIcon name="call" size={20}/>Call +254 728 901 605</a></div></div></section>
    <footer className="lp-foot"><p>Magies Power Tools & Machines, Shop 1, Spiral Heights Towers Guest House, River Road, Nairobi. Open Monday to Saturday, 8am to 5pm.</p><nav aria-label="Policies"><Link href="/delivery-payments/">Delivery and payment</Link><Link href="/returns-refunds/">Returns</Link><Link href="/warranty-policy/">Warranty</Link><Link href="/privacy-policy/">Privacy</Link></nav></footer>
    <div className="lp-bar"><a className="lp-btn lp-red" href="#order">Order now</a><a className="lp-btn lp-wa" href={wa} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={22}/>WhatsApp</a></div>
  </div>}
