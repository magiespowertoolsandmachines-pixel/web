import {brandedPhoto} from '../lib/photo.mjs';import Link from 'next/link';import Image from 'next/image';import {AccountMenu} from './AccountMenu';import {CartButton} from './Cart';import {MobileMenu,MegaCloser,MenuOpenButton} from './MobileMenu';
import {categoryTree,loadCategories,loadProducts,priceLabel,storeContact,whatsappLink} from '../lib/store.mjs';import {StoreIcon,categoryIcon} from './StoreIcon';
// Main menu: highest-demand product categories first (Baymard: top level = product categories).
// Every panel is plain server-rendered links so Google can crawl the whole catalogue structure.
const mainCategories=[['drills','Drills'],['grinders','Grinders'],['electric-saws','Saws'],['hand-tools','Hand Tools'],['lithium-ion','Cordless'],['water-pumps','Water Pumps'],['weighing-scales','Scales']];
const moreGroups:[string,string[]][]=[['Welding & power',['welding-machines','generators','solar-systems','electronics']],['Building & woodwork',['construction-equipment','lifting-equipment','woodworking-machines','measuring-tools','paint-mixers']],['Air, paint & cleaning',['air-compressor','spray-guns','pressure-washers','vacuum-cleaners','blowers','heat-guns']],['Farm & garden',['garden-tools','farm-machinery','egg-incubator','butchery-equipment']],['Accessories & safety',['power-tool-accessories','impact-wrenches','nailers-staplers','tool-sets','safety-wear','key-cutting-machines']]];
const dealLinks:[string,string,string,string][]=[['Hot Deals','/hot-deals/','20% off and more','weld'],["Today's Deals",'/todays-deals/','Every discounted product','discount'],['New Arrivals','/new-arrivals/','Latest stock in store','box'],['Shop by Brand','/brands/','Aico, Hisaki, Ingco, Total…','shield']];
type P=Awaited<ReturnType<typeof loadProducts>>[number];
function Pick({p,label,href,cta}:{p:P|undefined;label:string;href:string;cta:string}){
  if(!p)return <Link href={href} className="mm-promo mm-promo-empty"><span className="mm-promo-tag">Magies</span><strong>{cta}</strong><span className="mm-promo-cta">Shop now <StoreIcon name="arrow-right" size={16}/></span></Link>;
  const now=p.salePrice??p.price;
  return <div className="mm-promo"><span className="mm-promo-tag">{label}</span>
    <Link href={'/product/'+p.slug+'/'} className="mm-promo-media" tabIndex={-1} aria-hidden="true">{p.image&&<Image src={brandedPhoto(p.image)} alt={p.imageAlt||p.name} fill sizes="220px" loading="lazy" className="mm-promo-img"/>}{p.percent?<span className="mm-promo-off">-{p.percent}%</span>:null}</Link>
    <Link href={'/product/'+p.slug+'/'} className="mm-promo-name">{p.name}</Link>
    <p className="mm-promo-price"><strong>{priceLabel(now)}</strong>{p.salePrice!=null&&p.salePrice<p.price?<del>{priceLabel(p.price)}</del>:null}</p>
    <Link href={href} className="mm-promo-cta">{cta} <StoreIcon name="arrow-right" size={16}/></Link></div>;
}
export async function StoreHeader(){
  const [categories,products]=await Promise.all([loadCategories(),loadProducts()]);const tree=categoryTree(categories);
  const bySlug=new Map(tree.map(c=>[c.slug,c]));
  const count=new Map<string,number>();for(const p of products){const s=p.category?.slug;if(s)count.set(s,(count.get(s)??0)+1)}
  const under=(slug:string)=>{const c=bySlug.get(slug);const ids=new Set([slug,...(c?.children.map(k=>k.slug)??[])]);return products.filter(p=>p.category&&ids.has(p.category.slug))};
  const total=(slug:string)=>under(slug).length;
  const topPick=(rows:P[])=>rows.find(p=>p.image&&(p.bestSeller||p.featured))??rows.find(p=>p.image&&p.percent)??rows.find(p=>p.image);
  const brandsOf=(rows:P[])=>{const m=new Map<string,{name:string;slug:string;n:number}>();for(const p of rows){if(!p.brand)continue;const e=m.get(p.brandSlug)??{name:p.brand,slug:p.brandSlug,n:0};e.n++;m.set(p.brandSlug,e)}return [...m.values()].sort((a,b)=>b.n-a.n).slice(0,6)};
  const order=new Map(mainCategories.map(([s],i)=>[s,i]));const drawerCats=tree.filter(c=>c.children.length||total(c.slug)).sort((a,b)=>(order.get(a.slug)??99)-(order.get(b.slug)??99)||a.name.localeCompare(b.name));
  const dealPick=[...products].filter(p=>p.image&&p.percent).sort((a,b)=>(b.percent??0)-(a.percent??0))[0];
  const groups=moreGroups.map(([t,s])=>[t,s.map(x=>bySlug.get(x)).filter(Boolean)] as const).filter(g=>g[1].length);
  const listed=new Set([...mainCategories.map(m=>m[0]),...moreGroups.flatMap(g=>g[1])]);const extra=tree.filter(c=>!listed.has(c.slug));
  return <header className="store-header">
    <div className="store-top"><div className="store-wrap store-top-row"><span><StoreIcon name="truck" size={15}/> Countrywide delivery · Pay with M-Pesa</span><div><Link href="/contact/">Contact us</Link><Link href="/returns-refunds/">Returns &amp; warranty</Link></div></div></div>
    <div className="store-wrap store-main">
      <MobileMenu>
        <div className="mm-drawer-head"><Link href="/" aria-label="Magies Power Tools & Machines home"><Image src="/brand/magies-logo.webp" alt="Magies Power Tools & Machines" width={140} height={52} className="mm-drawer-logo"/></Link></div>
        <div className="mm-quick">{dealLinks.map(([l,u,,i])=><Link key={u} href={u}><span><StoreIcon name={i} size={20}/></span>{l}</Link>)}</div>
        <p className="mm-label">Shop by category</p>
        <ul className="mm-acc">{drawerCats.map(c=><li key={c.slug}>{c.children.length?<details><summary><span className="mm-acc-icon"><StoreIcon name={categoryIcon(c.slug)} size={20}/></span><span className="mm-acc-name">{c.name}</span><StoreIcon name="arrow-down" size={18} className="mm-acc-caret"/></summary><ul><li><Link href={'/product-category/'+c.slug+'/'} className="mm-acc-all">All {c.name} <small>{total(c.slug)}</small></Link></li>{c.children.map(k=><li key={k.slug}><Link href={'/product-category/'+k.slug+'/'}>{k.name}{count.get(k.slug)?<small>{count.get(k.slug)}</small>:null}</Link></li>)}</ul></details>:<Link href={'/product-category/'+c.slug+'/'} className="mm-acc-link"><span className="mm-acc-icon"><StoreIcon name={categoryIcon(c.slug)} size={20}/></span><span className="mm-acc-name">{c.name}</span>{total(c.slug)?<small>{total(c.slug)}</small>:null}</Link>}</li>)}</ul>
        <Link href="/categories/" className="mm-allcats">View all categories <StoreIcon name="arrow-right" size={16}/></Link>
        <p className="mm-label">Help &amp; account</p>
        <ul className="mm-links"><li><Link href="/account/"><StoreIcon name="user" size={18}/>My account</Link></li><li><Link href="/contact/"><StoreIcon name="pin" size={18}/>Contact &amp; directions</Link></li><li><Link href="/returns-refunds/"><StoreIcon name="returns" size={18}/>Returns &amp; warranty</Link></li></ul>
        <div className="mm-help"><a href={storeContact.phoneHref} className="mm-call"><StoreIcon name="call" size={18}/>Call {storeContact.phone}</a><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="mm-wa"><StoreIcon name="chat" size={18}/>WhatsApp us</a></div>
      </MobileMenu>
      <Link href="/" className="store-brand" aria-label="Magies Power Tools & Machines home"><Image src="/brand/magies-logo.webp" alt="Magies Power Tools & Machines" width={480} height={179} priority sizes="(max-width: 640px) 120px, 170px" className="store-logo"/></Link>
      <form action="/search/" role="search" className="store-search"><label className="sr-only" htmlFor="store-cat">Category</label><select id="store-cat" name="cat" defaultValue=""><option value="">All categories</option>{tree.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</select><label className="sr-only" htmlFor="store-query">Search products</label><input id="store-query" name="q" type="search" enterKeyHint="search" placeholder="Search drills, welders, pumps, scales…" maxLength={100}/><button aria-label="Search"><StoreIcon name="search" size={20}/><span className="hidden sm:inline">Search</span></button></form>
      <div className="store-actions">
        <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="store-contact"><span className="store-contact-icon"><StoreIcon name="chat" size={22}/></span><span><small>Call / WhatsApp</small><strong>{storeContact.whatsapp}</strong></span></a>
        <AccountMenu/><CartButton/>
      </div>
    </div>
    <div className="store-nav"><div className="store-wrap store-nav-row">
      <div className="store-categories cat-explore"><button type="button" className="cat-explore-btn" aria-haspopup="true"><StoreIcon name="grid" size={20}/><span>Explore All Categories</span><StoreIcon name="arrow-down" size={20} className="cat-explore-caret"/></button><div className="store-menu">{tree.map(c=><div key={c.slug} className="store-menu-item"><Link href={'/product-category/'+c.slug+'/'}><StoreIcon name={categoryIcon(c.slug)} size={18}/>{c.name}{c.children.length?<span aria-hidden="true" className="ml-auto">›</span>:null}</Link>{c.children.length>0&&<div className="store-submenu">{c.children.map(k=><Link key={k.slug} href={'/product-category/'+k.slug+'/'}>{k.name}</Link>)}</div>}</div>)}<Link href="/categories/" className="store-menu-all">View all categories →</Link></div></div>
      <MegaCloser/>
      <nav className="store-links store-mega" aria-label="Main navigation"><ul>
        {mainCategories.map(([slug,label])=>{const c=bySlug.get(slug);const rows=under(slug);const brands=brandsOf(rows);return <li key={slug} className="mega-item"><Link href={'/product-category/'+slug+'/'} className="mega-top">{label}{c?.children.length?<StoreIcon name="arrow-down" size={14} className="mega-caret"/>:null}</Link>
          {c&&c.children.length>0&&<div className="mega-panel mm-panel"><div className="mm-cols">
            <div className="mm-main"><div className="mm-head"><span className="mm-head-icon"><StoreIcon name={categoryIcon(slug)} size={22}/></span><div><strong>{c.name}</strong><small>{rows.length} product{rows.length===1?'':'s'} · {c.children.length} type{c.children.length===1?'':'s'}</small></div><Link href={'/product-category/'+slug+'/'} className="mm-head-all">Shop all {c.name.toLowerCase()} <StoreIcon name="arrow-right" size={15}/></Link></div>
              <ul className="mm-grid">{c.children.map(k=><li key={k.slug}><Link href={'/product-category/'+k.slug+'/'}><span className="mm-ico"><StoreIcon name={categoryIcon(k.slug)} size={18}/></span><span className="mm-txt">{k.name}<small>{count.get(k.slug)?count.get(k.slug)+(count.get(k.slug)===1?' product':' products'):'View range'}</small></span></Link></li>)}</ul></div>
            {brands.length>1&&<div className="mm-brands"><p>Top brands</p><ul>{brands.map(b=><li key={b.slug}><Link href={'/brands/'+b.slug+'/'}>{b.name}<small>{b.n}</small></Link></li>)}</ul><Link href="/brands/" className="mm-brands-all">All brands →</Link></div>}
            <Pick p={topPick(rows)} label="Top pick" href={'/product-category/'+slug+'/'} cta={'Shop '+c.name}/>
          </div></div>}</li>})}
        <li className="mega-item"><Link href="/categories/" className="mega-top">More<StoreIcon name="arrow-down" size={14} className="mega-caret"/></Link>
          <div className="mega-panel mm-panel"><div className="mm-cols">
            <div className="mm-main"><div className="mm-groups">{groups.map(([t,cs])=><div key={t}><p>{t}</p><ul>{cs.map(k=><li key={k!.slug}><Link href={'/product-category/'+k!.slug+'/'}><StoreIcon name={categoryIcon(k!.slug)} size={17}/>{k!.name}</Link></li>)}</ul></div>)}{extra.length>0&&<div><p>Also in store</p><ul>{extra.slice(0,8).map(k=><li key={k.slug}><Link href={'/product-category/'+k.slug+'/'}><StoreIcon name={categoryIcon(k.slug)} size={17}/>{k.name}</Link></li>)}</ul></div>}</div>
              <Link href="/categories/" className="mm-head-all mm-foot-all">Browse all {tree.length} categories <StoreIcon name="arrow-right" size={15}/></Link></div>
            <a href={whatsappLink('Hello Magies, I am looking for a tool I could not find on the website.')} target="_blank" rel="noopener noreferrer" className="mm-ask"><span><StoreIcon name="chat" size={26}/></span><strong>Can&apos;t find it?</strong><p>Tell us the job on WhatsApp and we will find the right machine and price for you.</p><em>Ask on WhatsApp →</em></a>
          </div></div></li>
        <li className="mega-item"><Link href="/todays-deals/" className="mega-top mega-deals"><StoreIcon name="discount" size={17}/>Deals<StoreIcon name="arrow-down" size={14} className="mega-caret"/></Link>
          <div className="mega-panel mm-panel"><div className="mm-cols">
            <div className="mm-main"><ul className="mm-deals">{dealLinks.map(([l,u,d,i])=><li key={u}><Link href={u}><span className="mm-ico"><StoreIcon name={i} size={22}/></span><span className="mm-txt">{l}<small>{d}</small></span></Link></li>)}</ul></div>
            <Pick p={dealPick} label="Biggest saving" href="/hot-deals/" cta="See hot deals"/>
          </div></div></li>
      </ul></nav>
      <a href={storeContact.phoneHref} className="store-nav-call"><StoreIcon name="call" size={16}/>{storeContact.phone}</a>
    </div></div>
    <nav className="mbar" aria-label="Quick navigation"><Link href="/"><StoreIcon name="home" size={22}/>Home</Link><MenuOpenButton/><Link href="/todays-deals/"><StoreIcon name="discount" size={22}/>Deals</Link><Link href="/account/"><StoreIcon name="user" size={22}/>Account</Link><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="mbar-wa"><StoreIcon name="chat" size={22}/>WhatsApp</a></nav>
  </header>;
}
