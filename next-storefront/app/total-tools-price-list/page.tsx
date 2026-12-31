import type {Metadata} from 'next';import Link from 'next/link';
import {loadProducts,storeContact,whatsappLink,type StoreProduct} from '../../lib/store.mjs';import {abs,breadcrumbLd,ldJson} from '../../lib/seo.mjs';import {StoreIcon} from '../../components/StoreIcon';import {pdfInfo} from '../../lib/price-lists.mjs';
// Live price list for Total tools, with a PDF snapshot as a download. Make a new PDF with scripts/price-lists.py.
// The table is built from the catalogue, so it stays correct when prices change; the PDF is a dated snapshot.
export const revalidate=60;
const PATH='/total-tools-price-list/',LIST=pdfInfo('total-tools')!;
// The version in the address makes browsers fetch a new PDF instead of showing a saved old one.
const PDF='/downloads/total-tools-price-list-kenya.pdf',COVER='/downloads/total-tools-price-list-cover.webp?v='+LIST.iso,PDF_NOW=PDF+'?v='+LIST.iso;
const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
const now=(p:StoreProduct)=>p.salePrice??p.price;
const code=(n:string)=>n.match(/\(([A-Z][A-Z0-9.-]{4,})\)\s*$/)?.[1]??'';
const label=(n:string)=>n.replace(/\s*\([A-Z][A-Z0-9.-]{4,}\)\s*$/,'');
async function data(){
  const rows=(await loadProducts()).filter(p=>p.brandSlug==='total'&&!p.noindex);
  const groups=new Map<string,{name:string;slug:string;items:StoreProduct[]}>();
  for(const p of rows){const c=p.category&&!['generic','total','uncategorized'].includes(p.category.slug)?p.category:{name:'Other Total tools',slug:''};const g=groups.get(c.name)??{...c,items:[]};g.items.push(p);groups.set(c.name,g)}
  const list=[...groups.values()].sort((a,b)=>(a.slug?0:1)-(b.slug?0:1)||a.name.localeCompare(b.name));
  for(const g of list)g.items.sort((a,b)=>label(a.name).localeCompare(label(b.name),'en',{numeric:true}));
  const latest=rows.map(p=>p.updatedAt||p.createdAt).filter(Boolean).sort().at(-1);
  return {rows,list,latest};
}
export async function generateMetadata():Promise<Metadata>{
  const {rows}=await data();const title='Total Tools Price List in Kenya (PDF Download) | Magies';
  const description=`Total tools price list with ${rows.length} products in KSh: drills, grinders, saws, pumps, batteries and hand tools. Check prices online or download the free PDF.`;
  return {title:{absolute:title},description,alternates:{canonical:PATH},openGraph:{type:'website',url:abs(PATH),title,description,images:[{url:abs(COVER),alt:'First page of the Total tools price list PDF'}]}};
}
export default async function TotalPriceList(){
  const {rows,list,latest}=await data();const id=(n:string)=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const updated=latest?new Date(latest).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Nairobi'}):null;
  const ld=[breadcrumbLd([['Home','/'],['Brands','/brands/'],['Total','/brands/total/'],['Total tools price list']]),
    {'@context':'https://schema.org','@type':'CollectionPage',name:'Total Tools Price List in Kenya',url:abs(PATH),...(latest?{dateModified:latest}:{}),inLanguage:'en-KE',isPartOf:{'@id':abs('/#website')},publisher:{'@id':abs('/#organization')},about:{'@type':'Brand',name:'Total'},
      hasPart:{'@type':'DigitalDocument',name:'Total tools price list, '+LIST.date,encodingFormat:'application/pdf',url:abs(PDF),datePublished:LIST.iso,isAccessibleForFree:true}}];
  return <section className="page-block tpl"><script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)}/>
    <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/brands/">Brands</Link> / <Link href="/brands/total/">Total</Link> / <span aria-current="page">Total tools price list</span></nav>
    <div className="tpl-hero"><div>
      <h1 className="page-title">Total Tools Price List in Kenya</h1>
      <p>Prices in Kenya shillings for {rows.length} Total power tools, hand tools, batteries, pumps and accessories sold at our shop on River Road, Nairobi. Find a tool in the list below, or download the PDF with photos and share it with your fundi or site team.</p>
      {updated&&<p className="tpl-date">List last updated: <time dateTime={latest}>{updated}</time></p>}
      <div className="tpl-actions"><a className="tpl-dl" href={PDF_NOW} download="Magies-Total-Tools-Price-List-Kenya.pdf"><StoreIcon name="box" size={20}/>Download the PDF price list</a><a className="tpl-wa" href={whatsappLink('Hello Magies, I am looking at your Total tools price list. I would like to ask about: ')} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/>Ask on WhatsApp</a></div>
      <p className="tpl-note">Free PDF, {LIST.pages} pages, {LIST.size}. It shows {LIST.products} Total products with prices as of {LIST.date}. If a price differs, the online list is the current one.</p>
    </div><a href={PDF_NOW} className="tpl-cover" aria-label="Open the Total tools price list PDF"><img src={COVER} alt="First page of the Magies Total tools price list PDF, showing products with photos and prices" width={480} height={679}/></a></div>
    <nav className="chip-row" aria-label="Jump to a category">{list.map(g=><a key={g.name} href={'#'+id(g.name)}>{g.name} ({g.items.length})</a>)}</nav>
    <h2 className="tpl-h2">Total tools prices by category</h2>
    {list.map(g=><section key={g.name} id={id(g.name)} className="tpl-group"><h3>{g.slug?<Link href={'/product-category/'+g.slug+'/'}>{'Total '+g.name.replace(/^Total /,'')}</Link>:g.name}</h3>
      <table><thead><tr><th scope="col">Product</th><th scope="col">Model</th><th scope="col">Price</th></tr></thead><tbody>{g.items.map(p=><tr key={p.slug}><td><Link href={'/product/'+p.slug+'/'} prefetch={false}>{label(p.name)}</Link></td><td>{code(p.name)||'-'}</td><td>{now(p)>0?ksh(now(p)):'Ask for price'}</td></tr>)}</tbody></table></section>)}
    <div className="tpl-help"><h2 className="tpl-h2">Before you order</h2>
      <h3>Are the PDF prices current?</h3><p>The PDF is a copy of our prices on {LIST.date}. The list on this page changes whenever we change a price in the shop, so check here or ask us before you pay.</p>
      <h3>Is the battery included with cordless tools?</h3><p>It depends on the model. Some are sold as a tool only and some come with a battery and charger. Open the product page to see what is in the box, or ask us before you order.</p>
      <h3>How do I order from the list?</h3><p>Open a product and add it to your cart, or send us the model code on WhatsApp at {storeContact.phone}. You can pay by M-Pesa or card, or buy at the shop.</p>
      <h3>Do you deliver outside Nairobi?</h3><p>Yes. Delivery is free within Nairobi CBD. We use Bolt or Uber for the rest of Nairobi and G4S for other counties, from KSh 1,000 paid by you. See <Link href="/delivery-payments/">delivery and payment</Link>.</p>
      <p>Prefer to browse with photos? See all <Link href="/brands/total/">Total tools</Link>, look at our <Link href="/price-lists/">other price lists</Link>, or <Link href="/store-locations/">visit the shop</Link> at {storeContact.address}.</p></div>
  </section>}
