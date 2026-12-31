import Link from 'next/link';import {categoryTree,loadCategories,storeContact,whatsappLink} from '../lib/store.mjs';import {StoreIcon} from './StoreIcon';
const payments=[['visa','Visa'],['mastercard','Mastercard'],['amex','American Express'],['mpesa','M-Pesa']];
const care=[['Contact us','/contact/'],['Delivery & payment','/delivery-payments/'],['Returns & refunds','/returns-refunds/'],['Warranty policy','/warranty-policy/'],['My account','/account/']];
const quick=[['Hot Deals','/hot-deals/'],["Today's Deals",'/todays-deals/'],['New Arrivals','/new-arrivals/'],['Shop by Brand','/brands/'],['Price Lists (PDF)','/price-lists/'],['Total Tools Price List','/total-tools-price-list/'],['About Magies','/about/'],['Blog','/blog/']];
const Chev=()=><svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></svg>;
function Col({title,links}:{title:string;links:[string,string][]}){return <div className="sf-col"><h2>{title}</h2><ul>{links.map(([l,u])=><li key={u}><Link href={u}><Chev/>{l}</Link></li>)}</ul></div>}
export async function StoreFooter(){const all=categoryTree(await loadCategories());const top=['drills','electric-saws','grinders','water-pumps','welding-machines','weighing-scales'];const tree=top.map(x=>all.find(c=>c.slug===x)).filter(Boolean) as typeof all;return <footer className="store-footer sf">
  <div className="sf-notch"><h2>Get the best deals first</h2><p>Join our WhatsApp deals list for new stock, price drops and weekly offers.</p>
    <a className="sf-join" href={whatsappLink('Hello Magies, please add me to your WhatsApp deals list.')} target="_blank" rel="noopener noreferrer"><span className="sf-join-text"><StoreIcon name="chat" size={18}/>Send us “DEALS” on WhatsApp</span><span className="sf-join-btn">Join now</span></a></div>
  <div className="store-wrap sf-grid">
    <div className="sf-brand"><Link href="/" className="sf-logo" aria-label="Magies Power Tools & Machines home"><img src="/brand/magies-logo-white.webp" alt="Magies Power Tools & Machines" width={220} height={82} loading="lazy" decoding="async"/></Link><p>Genuine power tools, water pumps, welding machines and equipment from River Road, Nairobi, delivered to every county in Kenya.</p>
      <div className="sf-social"><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><StoreIcon name="chat" size={18}/></a><a href={storeContact.phoneHref} aria-label="Call us"><StoreIcon name="call" size={18}/></a><Link href="/store-locations/" aria-label="Find our shop"><StoreIcon name="pin" size={18}/></Link></div>
      <p className="sf-pay-label">We accept:</p><ul className="sf-pay" aria-label="Payment methods we accept">{payments.map(([file,name])=><li key={file}><img src={'/payments/'+file+'.webp'} alt={name} width={110} height={47} loading="lazy" decoding="async"/></li>)}</ul></div>
    <Col title="Shop" links={[...tree.map(c=>[c.name,'/product-category/'+c.slug+'/'] as [string,string]),['All categories','/categories/']]}/>
    <Col title="Customer care" links={care as [string,string][]}/>
    <Col title="Quick links" links={quick as [string,string][]}/>
    <div className="sf-col"><h2>Contact information</h2><ul className="sf-contact">
      <li><span><StoreIcon name="pin" size={17}/></span><Link href="/store-locations/">{storeContact.address}</Link></li>
      <li><span><StoreIcon name="call" size={17}/></span><a href={storeContact.phoneHref}>Call us: {storeContact.phone}</a></li>
      <li><span><StoreIcon name="chat" size={17}/></span><a href={whatsappLink()} target="_blank" rel="noopener noreferrer">WhatsApp: {storeContact.whatsapp}</a></li>
      <li><span><StoreIcon name="mail" size={17}/></span><a href={storeContact.emailHref}>{storeContact.email}</a></li>
      <li><span><StoreIcon name="clock" size={17}/></span>{storeContact.hours} (closed Sunday)</li>
    </ul></div>
  </div>
  <div className="sf-base"><p>© {new Date().getFullYear()} Magies Power Tools &amp; Machines (registered as Magie&apos;s Powertools and Machines) · <Link href="/privacy-policy/">Privacy</Link> · <Link href="/terms-and-conditions/">Terms</Link></p><a href="#" className="sf-top" aria-label="Back to top">↑</a></div>
</footer>}
