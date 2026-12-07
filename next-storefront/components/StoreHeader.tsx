import Link from 'next/link';import {informationLinks} from '../lib/info-navigation.mjs';import {categoryTree,loadCategories,storeContact,whatsappLink} from '../lib/store.mjs';import {StoreIcon,categoryIcon} from './StoreIcon';
const coreLinks=[['Home','/'],['Shop','/shop/'],['Categories','/categories/']];
export async function StoreHeader(){
  const [info,categories]=await Promise.all([informationLinks(),loadCategories()]);const tree=categoryTree(categories);
  const links=[...coreLinks,...info.filter(([,url])=>!coreLinks.some(([,u])=>u===url))];
  return <header className="store-header">
    <div className="store-top"><div className="store-wrap store-top-row"><span><StoreIcon name="truck" size={15}/> Countrywide delivery · Pay with M-Pesa</span><div><Link href="/contact/">Contact us</Link><Link href="/returns-warranty/">Returns &amp; warranty</Link></div></div></div>
    <div className="store-wrap store-main">
      <Link href="/" className="store-brand" aria-label="Magies Power Tools & Machines home"><span>MAGIES<span className="text-magies-red">.</span></span><small>POWER TOOLS &amp; MACHINES</small></Link>
      <form action="/search/" role="search" className="store-search"><label className="sr-only" htmlFor="store-cat">Category</label><select id="store-cat" name="cat" defaultValue=""><option value="">All categories</option>{tree.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</select><label className="sr-only" htmlFor="store-query">Search products</label><input id="store-query" name="q" placeholder="Search drills, welders, pumps, scales…" maxLength={100}/><button aria-label="Search"><StoreIcon name="search" size={20}/><span className="hidden sm:inline">Search</span></button></form>
      <div className="store-actions">
        <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="store-contact"><span className="store-contact-icon"><StoreIcon name="chat" size={22}/></span><span><small>Call / WhatsApp</small><strong>{storeContact.whatsapp}</strong></span></a>
        <Link href="/account/" className="store-contact"><span className="store-contact-icon alt"><StoreIcon name="user" size={22}/></span><span><small>Welcome</small><strong>My account</strong></span></Link>
      </div>
    </div>
    <div className="store-nav"><div className="store-wrap store-nav-row">
      <details className="store-categories"><summary><StoreIcon name="menu" size={18}/> All categories <span aria-hidden="true">⌄</span></summary><div className="store-menu">{tree.map(c=><div key={c.slug} className="store-menu-item"><Link href={'/product-category/'+c.slug+'/'}><StoreIcon name={categoryIcon(c.slug)} size={18}/>{c.name}{c.children.length?<span aria-hidden="true" className="ml-auto">›</span>:null}</Link>{c.children.length>0&&<div className="store-submenu">{c.children.map(k=><Link key={k.slug} href={'/product-category/'+k.slug+'/'}>{k.name}</Link>)}</div>}</div>)}<Link href="/categories/" className="store-menu-all">View all categories →</Link></div></details>
      <nav className="store-links" aria-label="Main navigation">{links.map(([label,url])=><Link key={url} href={url}>{label}</Link>)}</nav>
      <a href={storeContact.phoneHref} className="store-nav-call"><StoreIcon name="call" size={16}/>{storeContact.phone}</a>
    </div></div>
  </header>;
}
