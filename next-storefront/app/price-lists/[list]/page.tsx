import type {Metadata} from 'next';import Link from 'next/link';import {notFound} from 'next/navigation';
import {loadProducts,loadCategories,storeContact,whatsappLink} from '../../../lib/store.mjs';import {abs,breadcrumbLd,ldJson} from '../../../lib/seo.mjs';import {StoreIcon} from '../../../components/StoreIcon';
import {priceLists,categoryLists,brandLists,totalList,listGroups,now,pdfInfo,pdfUrl,priceRange} from '../../../lib/price-lists.mjs';
// Live price list for one group of products, with a dated PDF copy (scripts/price-lists.py) as a download.
export const revalidate=60;export const dynamicParams=true;export function generateStaticParams(){return []}
type Props={params:Promise<{list:string}>};
const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
async function data(slug:string){
  const list=priceLists.find(l=>l.slug===slug);if(!list)return null;
  const [products,categories]=await Promise.all([loadProducts(),loadCategories()]);
  const groups=listGroups(list,products,categories),items=groups.flatMap(g=>g.items);if(!items.length)return null;
  return {list,groups,items,range:priceRange(items),latest:items.map(p=>p.updatedAt||p.createdAt).filter(Boolean).sort().at(-1)};
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const d=await data((await params).list);if(!d)return {title:'Price list not found',robots:{index:false}};
  const long=`${d.list.name} Price List in Kenya (Free PDF) | Magies`,title=long.length>60?`${d.list.name} Price List in Kenya | Magies`:long;
  const description=`${d.list.name} price list in Kenya: ${d.items.length} products${d.range?' from '+ksh(d.range[0]):''}. Check today's prices online or download the free PDF from Magies, Nairobi.`;
  return {title:{absolute:title},description,alternates:{canonical:d.list.path},openGraph:{type:'website',url:abs(d.list.path),title,description,...(d.items[0].image?{images:[{url:abs(d.items[0].image),alt:d.items[0].name}]}:{})}};
}
export default async function CategoryPriceList({params}:Props){
  const d=await data((await params).list);if(!d)notFound();const {list,groups,items,range,latest}=d,pdf=pdfInfo(list.slug),byBrand=list.brands.length>0,oneBrand=list.brands.length===1,lower=byBrand?list.name:list.name.toLowerCase();
  const updated=latest?new Date(latest).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Nairobi'}):null;
  const ld=[breadcrumbLd([['Home','/'],['Price lists','/price-lists/'],[list.name+' price list']]),
    {'@context':'https://schema.org','@type':'CollectionPage',name:list.name+' Price List in Kenya',url:abs(list.path),...(latest?{dateModified:latest}:{}),inLanguage:'en-KE',isPartOf:{'@id':abs('/#website')},publisher:{'@id':abs('/#organization')},
      ...(pdf?{hasPart:{'@type':'DigitalDocument',name:list.name+' price list, '+pdf.date,encodingFormat:'application/pdf',url:abs(list.pdf),datePublished:pdf.iso,isAccessibleForFree:true}}:{})}];
  return <section className="page-block tpl"><script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)}/>
    <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/price-lists/">Price lists</Link> / <span aria-current="page">{list.name}</span></nav>
    <div className="tpl-hero pl-hero"><div>
      <h1 className="page-title">{list.name} Price List in Kenya</h1>
      <p>Prices for {items.length} products{range?<>, from <strong>{ksh(range[0])}</strong> to <strong>{ksh(range[1])}</strong></>:null}. The list covers {list.inside}, sold at our shop on River Road, Nairobi.</p>
      {updated&&<p className="tpl-date">List last updated: <time dateTime={latest}>{updated}</time></p>}
      <div className="tpl-actions">{pdf&&<a className="tpl-dl" href={pdfUrl(list)} download={'Magies-'+list.slug+'-price-list-Kenya.pdf'}><StoreIcon name="box" size={20}/>Download the PDF price list</a>}<a className="tpl-wa" href={whatsappLink('Hello Magies, I am looking at your '+lower+' price list. I would like to ask about: ')} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/>Ask on WhatsApp</a></div>
      {pdf&&<p className="tpl-note">Free PDF with photos, {pdf.pages} page{pdf.pages===1?'':'s'}, {pdf.size}. It shows prices as of {pdf.date}. If a price differs, the online list is the current one.</p>}
    </div></div>
    {groups.length>1&&<nav className="chip-row" aria-label="Jump to a category">{groups.map(g=><a key={g.slug} href={'#'+g.slug}>{g.name} ({g.items.length})</a>)}</nav>}
    <h2 className="tpl-h2">{list.name} prices today</h2>
    {groups.map(g=><section key={g.slug} id={g.slug} className="tpl-group"><h3><Link href={'/product-category/'+g.slug+'/'}>{g.name}</Link></h3>
      <table><thead><tr><th scope="col">Product</th>{!oneBrand&&<th scope="col">Brand</th>}<th scope="col">Price</th></tr></thead><tbody>{g.items.map(p=><tr key={p.slug}><td><Link href={'/product/'+p.slug+'/'} prefetch={false}>{p.name}</Link></td>{!oneBrand&&<td>{p.brand||'-'}</td>}<td>{now(p)>0?ksh(now(p)):'Ask for price'}</td></tr>)}</tbody></table></section>)}
    <div className="tpl-help"><h2 className="tpl-h2">Before you order</h2>
      <h3>How do I order from the list?</h3><p>Open a product and add it to your cart, or send us its name on WhatsApp at {storeContact.phone}. You can pay by M-Pesa or card, or buy at the shop.</p>
      <h3>Do you deliver outside Nairobi?</h3><p>Yes. Delivery is free within Nairobi CBD. We use Bolt or Uber for the rest of Nairobi and G4S for other counties, from KSh 1,000 paid by you. See <Link href="/delivery-payments/">delivery and payment</Link>.</p></div>
    {oneBrand&&<p>Prefer to browse with photos? See all <Link href={'/brands/'+list.brands[0]+'/'}>{items[0].brand} products</Link>.</p>}
    {[['Price lists by brand',[totalList,...brandLists]] as const,['Price lists by product',categoryLists] as const].sort((a,b)=>byBrand?0:a[0]<b[0]?1:-1).map(([title,lists])=><div key={title}><h2 className="tpl-h2">{title}</h2>
    <nav className="chip-row pl-more" aria-label={title}>{lists.filter(l=>l.slug!==list.slug).map(l=><Link key={l.slug} href={l.path} prefetch={false}>{l.name}</Link>)}</nav></div>)}
  </section>}
