import Link from 'next/link';
import {HeroSlider,TabbedProducts} from '../components/HomeInteractive';import {ProductGrid} from '../components/ProductCard';import {StoreIcon,categoryIcon} from '../components/StoreIcon';import {HomeSections} from '../components/HomeSections';
import type {Metadata} from 'next';import {abs,ldJson,organizationLd,websiteLd,robotsFor} from '../lib/seo.mjs';
import {brandList,cardRows,categoryTree,heroProducts,homeTabs,loadCategories,loadProducts,productsInCategory,storeContact,storePromises,whatsappLink} from '../lib/store.mjs';
export const revalidate=60;
export const metadata:Metadata={title:{absolute:'Magies Power Tools & Machines | Power Tools & Machines in Kenya'},description:'Shop genuine power tools, welding machines, water pumps, generators, weighing scales and business machines at Magies, River Road Nairobi. Countrywide delivery and M-Pesa.',alternates:{canonical:'/'},robots:robotsFor(),openGraph:{type:'website',url:abs('/'),title:'Magies Power Tools & Machines | Power Tools & Machines in Kenya',description:'Genuine power tools, welders, pumps and machines from River Road, Nairobi. Countrywide delivery and M-Pesa.'}};

const jobs=[
  {title:'Construction',text:'Drills, breakers & saws',slug:'drills',icon:'hammer'},
  {title:'Welding & Fabrication',text:'Welders & grinders',slug:'welding-machines',icon:'weld'},
  {title:'Plumbing & Water',text:'Water & solar pumps',slug:'water-pumps',icon:'pump'},
  {title:'Cleaning',text:'Wet & dry vacuums',slug:'vacuum-cleaners',icon:'vacuum'},
  {title:'Butchery & Food',text:'Butchery equipment',slug:'butchery-equipment',icon:'knife'},
  {title:'Salon & Beauty',text:'Salon equipment',slug:'salon-items',icon:'scissors'},
  {title:'Farming & Poultry',text:'Egg incubators',slug:'egg-incubator',icon:'egg'},
  {title:'Shops & Retail',text:'Weighing scales',slug:'weighing-scales',icon:'scale'},
  {title:'Workshop & Mechanics',text:'Hand tools & sets',slug:'hand-tools',icon:'wrench'},
  {title:'Solar & Power',text:'Solar & generators',slug:'solar-systems',icon:'sun'}
];

export default async function Home(){
  const [products,categories]=await Promise.all([loadProducts(),loadCategories()]);
  const tree=categoryTree(categories);
  const withStock=tree.filter(c=>productsInCategory(products,categories,c.slug).length);
  const preferred=['weighing-scales','drills','welding-machines','water-pumps','salon-items'].map(s=>tree.find(c=>c.slug===s)).filter(Boolean) as typeof tree;
  const categoryTabs=[...withStock,...preferred.filter(c=>!withStock.includes(c))].slice(0,5).map(c=>({label:c.name,rows:cardRows(productsInCategory(products,categories,c.slug)),href:'/product-category/'+c.slug+'/'}));
  const deals=products.filter(p=>p.salePrice!=null);const brands=brandList(products);
  return <div className="home">
    <script type="application/ld+json" dangerouslySetInnerHTML={ldJson([organizationLd(),websiteLd()])}/>
    <section className="home-top">
      <HeroSlider products={heroProducts(products)}/>
      <div className="home-top-promos">
        <Link href="/categories/" className="home-promo"><span className="hero-kicker">Shop by category</span><strong>Power tools &amp; machines</strong><p>Drills, welders, pumps, scales, salon and butchery equipment.</p><span className="home-promo-link">Browse categories →</span><StoreIcon name="drill" size={92} className="home-promo-icon"/></Link>
        <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="home-promo alt"><span className="hero-kicker">Need a quote?</span><strong>Order on WhatsApp</strong><p>Send us the tool you need and get a price in minutes.</p><span className="home-promo-link">{storeContact.whatsapp} →</span><StoreIcon name="chat" size={86} className="home-promo-icon"/></a>
      </div>
    </section>

    <section className="home-intro"><h1>Power tools &amp; machines in Kenya</h1><p><strong>Magies Power Tools &amp; Machines</strong> is a tools and equipment shop on River Road, Nairobi. We sell genuine drills, grinders, saws, welding machines, water pumps, generators, weighing scales and machines for salons, butcheries and farms, with prices in Kenya shillings, countrywide delivery and M-Pesa payment.</p></section>

    <section className="trust-strip" aria-label="Why buy from Magies">{storePromises.map(p=><div key={p.title}><span><StoreIcon name={p.icon} size={26}/></span><div><strong>{p.title}</strong><small>{p.text}</small></div></div>)}</section>

    <TabbedProducts title="Popular products" tabs={homeTabs(products).map(t=>({...t,rows:cardRows(t.rows)}))} viewAll="/shop/"/>

    {categoryTabs.length>0&&<TabbedProducts title="Shop by category" tabs={categoryTabs} viewAll="/categories/"/>}

    <section className="home-block"><div className="home-head"><h2>Shop by job</h2><Link href="/categories/">All categories →</Link></div>
      <div className="job-grid">{jobs.filter(j=>categories.some(c=>c.slug===j.slug)).map(j=><Link key={j.slug} href={'/product-category/'+j.slug+'/'} className="job-tile"><span><StoreIcon name={j.icon} size={30}/></span><strong>{j.title}</strong><small>{j.text}</small></Link>)}</div>
    </section>

    {deals.length>0&&<section className="home-block"><div className="home-head"><h2>Today&apos;s deals</h2><Link href="/shop/">View all →</Link></div><ProductGrid products={deals.slice(0,8)}/></section>}

    <section className="home-block"><div className="home-head"><h2>Browse categories</h2><Link href="/categories/">View all →</Link></div>
      <div className="cat-grid">{tree.slice(0,18).map(c=><Link key={c.slug} href={'/product-category/'+c.slug+'/'} className="cat-tile"><span><StoreIcon name={categoryIcon(c.slug)} size={28}/></span><strong>{c.name}</strong></Link>)}</div>
    </section>

    <section className="home-block"><div className="home-head"><h2>Discover more</h2><Link href="/shop/">Shop all →</Link></div><ProductGrid products={products.slice(0,8)}/></section>

    <section id="help" className="help-cta"><div><h2>Not sure which tool you need?</h2><p>Tell us about your project: construction, welding, cleaning, salon, butchery or farming, and we&apos;ll recommend the right machine and give you a price.</p></div><div className="help-actions"><a href={storeContact.phoneHref} className="help-call"><StoreIcon name="call" size={20}/>Call {storeContact.phone}</a><a href={whatsappLink('Hello Magies, I need help choosing a tool for my project.')} target="_blank" rel="noopener noreferrer" className="help-wa"><StoreIcon name="chat" size={20}/>Chat on WhatsApp</a></div></section>

    {brands.length>0&&<section className="home-block"><div className="home-head"><h2>Shop by brand</h2><Link href="/brands/">All brands →</Link></div><nav className="chip-row home-brands" aria-label="Brands">{brands.slice(0,16).map(b=><Link key={b.slug} href={'/brands/'+b.slug+'/'}>{b.name}<small>{b.count}</small></Link>)}</nav></section>}

    <section className="home-block home-visit" aria-labelledby="visit-us"><h2 id="visit-us">Visit or contact Magies</h2><address><p><StoreIcon name="pin" size={18}/>{storeContact.address} · {storeContact.hours}</p><p><StoreIcon name="call" size={18}/><a href={storeContact.phoneHref}>{storeContact.phone}</a> · <StoreIcon name="chat" size={18}/><a href={whatsappLink()} target="_blank" rel="noopener noreferrer">WhatsApp {storeContact.whatsapp}</a></p></address><p><Link href="/about/">About us</Link> · <Link href="/delivery-payments/">Delivery &amp; payment</Link> · <Link href="/returns-refunds/">Returns</Link> · <Link href="/warranty-policy/">Warranty</Link> · <Link href="/knowledge-centre/">Buying guides</Link></p></section>

    <HomeSections/>
  </div>;
}
