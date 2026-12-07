import Link from 'next/link';import {categoryTree,loadCategories,storeContact,whatsappLink} from '../lib/store.mjs';import {StoreIcon} from './StoreIcon';
export async function StoreFooter(){const tree=categoryTree(await loadCategories()).slice(0,8);return <footer className="store-footer">
  <div className="store-wrap store-footer-grid">
    <div><strong className="text-2xl">MAGIES<span className="text-magies-red">.</span></strong><p className="mt-3 text-sm opacity-80">Genuine power tools, machines and equipment — delivered countrywide across Kenya. Pay with M-Pesa.</p><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="footer-wa"><StoreIcon name="chat" size={18}/>Chat on WhatsApp</a></div>
    <div><h2>Shop</h2><ul>{tree.map(c=><li key={c.slug}><Link href={'/product-category/'+c.slug+'/'}>{c.name}</Link></li>)}<li><Link href="/categories/">All categories</Link></li></ul></div>
    <div><h2>Customer care</h2><ul>{[['Contact us','/contact/'],['Delivery & payment','/delivery-payments/'],['Returns & refunds','/returns-refunds/'],['Warranty policy','/warranty-policy/'],['FAQs','/faqs/'],['My account','/account/'],['Privacy policy','/privacy-policy/'],['Terms & conditions','/terms-and-conditions/']].map(([l,u])=><li key={u}><Link href={u}>{l}</Link></li>)}</ul></div>
    <div><h2>Contact us</h2><ul className="footer-contact">
      <li><StoreIcon name="call" size={16}/><a href={storeContact.phoneHref}>{storeContact.phone}</a></li>
      <li><StoreIcon name="chat" size={16}/><a href={whatsappLink()} target="_blank" rel="noopener noreferrer">{storeContact.whatsapp} (WhatsApp)</a></li>
      <li><StoreIcon name="pin" size={16}/><Link href="/store-locations/">{storeContact.address}</Link></li>
      <li><StoreIcon name="clock" size={16}/><span>{storeContact.hours}</span></li>
    </ul><p className="mt-4 text-sm opacity-80"><Link href="/about/">About Magies</Link> · <Link href="/blog/">Blog</Link> · <Link href="/knowledge-centre/">Knowledge centre</Link></p></div>
  </div>
  <div className="store-wrap store-footer-base"><span>© {new Date().getFullYear()} Magies Power Tools &amp; Machines. All rights reserved.</span><span>River Road, Nairobi</span></div>
</footer>}
