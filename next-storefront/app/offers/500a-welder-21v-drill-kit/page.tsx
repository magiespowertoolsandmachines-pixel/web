import type {Metadata} from 'next';import Image from '../../../components/Photo';import Link from 'next/link';import '../offer.css';
import {COMBO} from '../../../lib/offers.mjs';import {abs,robotsFor} from '../../../lib/seo.mjs';import {loadProduct,storeContact,whatsappLink} from '../../../lib/store.mjs';
import {OfferForm} from '../../../components/OfferForm';import {StoreIcon} from '../../../components/StoreIcon';
export const revalidate=60;
const img='/brand/offers/';
async function offer(){const p=await loadProduct(COMBO.slug).catch(()=>null);return p?.salePrice||p?.price||COMBO.price}
export async function generateMetadata():Promise<Metadata>{const price=(await offer()).toLocaleString('en-KE');const title=`${COMBO.name} Combo at KSh ${price}`,description=`Get a 500A inverter welder and a 21V cordless drill kit in a case for KSh ${price}, with a free 8m tape measure. 1 year warranty. Delivery across Kenya.`;
  return {title,description,robots:robotsFor(),alternates:{canonical:abs(COMBO.path)},openGraph:{title,description,url:abs(COMBO.path),images:[{url:img+'welder-500a.webp'}]}}}
const faqs:[string,string][]=[
  ['How do I pay?','Place your order first. We call you to confirm stock and delivery, then you pay by M-Pesa or card.'],
  ['How much is delivery?','Delivery is free within Nairobi CBD. Outside the CBD the fee starts from KSh 1,000 and we confirm it with you before dispatch. Upcountry orders go by G4S. Pickup at our River Road shop is free.'],
  ['Is there a warranty?','Yes, 1 year from Magies. Keep your receipt for any claim.'],
  ['What if something arrives faulty?','Tell us within 7 days with a photo or short video on WhatsApp, and we will sort it out under our returns policy.'],
  ['Are welding cables and rods included?','Ask us when we call, or on WhatsApp. We will tell you exactly what is packed with the welder and what you may need to add.']];
export default async function Page(){
  const price=await offer(),shown=price.toLocaleString('en-KE');
  const wa=whatsappLink(`Hello Magies, I want the ${COMBO.name} combo at KSh ${shown} with the free 8m tape measure.`);
  return <div className="lp">
    <header className="lp-top"><Link href="/" aria-label="Magies Power Tools & Machines home"><Image src="/brand/magies-logo.png" alt="Magies Power Tools & Machines" width={150} height={56} priority/></Link><a href={storeContact.phoneHref}><StoreIcon name="call" size={20}/><span>+254 728 901 605</span></a></header>
    <section className="lp-hero"><div className="lp-in">
      <div className="lp-copy"><p className="lp-tag">Super sale offer</p><h1>500A Welder <span>+ 21V Drill Kit</span></h1><p className="lp-lead">Weld, drill and fix with one order. Get a free 8m tape measure with every combo.</p>
        <p className="lp-price"><small>KSh</small> {shown}</p>
        <div className="lp-ctas"><a className="lp-btn lp-red" href="#order">Order now</a><a className="lp-btn lp-wa" href={wa} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={22}/>WhatsApp us</a></div></div>
      <div className="lp-art"><Image className="a-kit" src={img+'drill-kit-21v.webp'} alt="21V drill kit in an open blue case with hand tools" width={661} height={784} sizes="(max-width:900px) 50vw, 330px" priority/><Image className="a-weld" src={img+'welder-500a.webp'} alt="MMA-500A inverter welding machine" width={953} height={1000} sizes="(max-width:900px) 60vw, 400px" priority/><span className="a-free"><Image src={img+'tape-measure-8m.webp'} alt="8m tape measure" width={462} height={500} sizes="120px"/><b>Free</b></span></div>
    </div></section>
    <ul className="lp-trust"><li><StoreIcon name="shield" size={24}/>1 year warranty</li><li><StoreIcon name="truck" size={24}/>Delivery to every county</li><li><StoreIcon name="phone" size={24}/>Pay by M-Pesa or card</li><li><StoreIcon name="pin" size={24}/>Shop on River Road</li></ul>
    <div className="lp-in lp-main"><section className="lp-items"><h2>What you get</h2>
      <article><Image src={img+'welder-500a.webp'} alt="Front and side of the MMA-500A welder" width={953} height={1000} sizes="(max-width:600px) 80vw, 260px"/><div><h3>500A inverter welder</h3><p>For gates, grills, frames and repair work.</p><ul><li>MMA (stick) welding, model MMA-500A</li><li>IGBT inverter technology</li><li>Digital display</li><li>Separate current and arc force knobs</li><li>Carry handle on top</li></ul></div></article>
      <article><Image src={img+'drill-kit-21v.webp'} alt="Drill, batteries, charger and hand tools in the case" width={661} height={784} sizes="(max-width:600px) 80vw, 260px"/><div><h3>21V cordless drill kit</h3><p>Everything packed in one carry case.</p><ul><li>Cordless drill, 2 batteries and charger</li><li>Drill bits, spade bits and driver bits</li><li>Hammer, pliers and adjustable wrench</li><li>Screwdrivers, sockets and hacksaw</li><li>Utility knife, screws and wall plugs</li></ul></div></article>
      <article className="is-free"><Image src={img+'tape-measure-8m.webp'} alt="8m tape measure pulled out" width={462} height={500} sizes="(max-width:600px) 60vw, 200px"/><div><h3>Free 8m tape measure</h3><p>Added to every combo order at no extra cost.</p></div></article>
    </section>
    <aside id="order" className="lp-order"><OfferForm options={[{slug:COMBO.slug,name:COMBO.name,price,wa}]} note="Free 8m tape measure included"/></aside></div>
    <section className="lp-how"><div className="lp-in"><h2>How your order works</h2><ol><li><h3>Place your order</h3><p>Fill in your name, phone and town, or send us a WhatsApp message.</p></li><li><h3>We call you</h3><p>We confirm stock, the delivery fee and payment before anything is sent.</p></li><li><h3>Get your tools</h3><p>Collect at River Road or have them delivered to you.</p></li></ol></div></section>
    <section className="lp-in lp-faq"><h2>Before you order</h2><div>{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <section className="lp-end"><div className="lp-in"><h2>Welder, drill kit and free tape for KSh {shown}</h2><div className="lp-ctas"><a className="lp-btn lp-red" href="#order">Order now</a><a className="lp-btn lp-ghost" href={storeContact.phoneHref}><StoreIcon name="call" size={20}/>Call +254 728 901 605</a></div></div></section>
    <footer className="lp-foot"><p>Magies Power Tools & Machines, Shop 1, Spiral Heights Towers Guest House, River Road, Nairobi. Open Monday to Saturday, 8am to 5pm.</p><nav aria-label="Policies"><Link href="/delivery-payments/">Delivery and payment</Link><Link href="/returns-refunds/">Returns</Link><Link href="/warranty-policy/">Warranty</Link><Link href="/privacy-policy/">Privacy</Link></nav></footer>
    <div className="lp-bar"><a className="lp-btn lp-red" href="#order">Order KSh {shown}</a><a className="lp-btn lp-wa" href={wa} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={22}/>WhatsApp</a></div>
  </div>}
