import Link from 'next/link';import Image from 'next/image';import {notFound} from 'next/navigation';import type {Metadata} from 'next';
import {PhotoZoom} from '../../../components/PhotoZoom';import {PriceLine,ProductGrid} from '../../../components/ProductCard';import {StoreIcon} from '../../../components/StoreIcon';
import {cleaningRecords} from '../../../lib/cleaning-catalogue.mjs';import {bodyBlocks} from '../../../lib/content.mjs';
import {loadProduct,loadProducts,productWhatsappLink,storeContact,storePromises} from '../../../lib/store.mjs';
type Props={params:Promise<{record:string}>};
export const revalidate=60;export const dynamicParams=true;
export function generateStaticParams(){return cleaningRecords.map(r=>({record:r.slug}))}
const site='https://magiespowertoolsandmachines.co.ke';
export async function generateMetadata({params}:Props):Promise<Metadata>{const {record}=await params;const p=await loadProduct(record);if(!p)return {title:'Product unavailable'};return {title:p.metaTitle?{absolute:p.metaTitle}:p.name,description:p.metaDescription||p.shortDescription||undefined,alternates:{canonical:site+'/product/'+p.slug+'/'},openGraph:{title:p.metaTitle||p.name,description:p.metaDescription||p.shortDescription,images:p.image?[p.image]:undefined}}}
function jsonLd(data:unknown){return {__html:JSON.stringify(data).replace(/</g,'\\u003c')}}
export default async function Product({params}:Props){const {record}=await params;const [p,all]=await Promise.all([loadProduct(record),loadProducts()]);if(!p)notFound();
const related=all.filter(x=>x.slug!==p.slug&&x.category?.slug===p.category?.slug).concat(all.filter(x=>x.slug!==p.slug&&x.category?.slug!==p.category?.slug)).slice(0,5);
const blocks=bodyBlocks(p.description).filter((b,i)=>!(i===0&&b.kind==='text'&&b.text.trim()===p.shortDescription.trim()));const price=p.salePrice??p.price;
const ld=[{'@context':'https://schema.org','@type':'Product',name:p.name,description:p.shortDescription||undefined,image:p.images.length?p.images:undefined,sku:undefined,brand:p.brand?{'@type':'Brand',name:p.brand}:undefined,category:p.category?.name,offers:price>0?{'@type':'Offer',priceCurrency:'KES',price,availability:'https://schema.org/InStock',url:site+'/product/'+p.slug+'/',seller:{'@type':'Organization',name:'Magies Power Tools & Machines'}}:undefined},
 {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:site+'/'},{'@type':'ListItem',position:2,name:'Shop',item:site+'/shop/'},...(p.category?[{'@type':'ListItem',position:3,name:p.category.name,item:site+'/product-category/'+p.category.slug+'/'}]:[]),{'@type':'ListItem',position:p.category?4:3,name:p.name}]},
 ...(p.faqs.length?[{'@context':'https://schema.org','@type':'FAQPage',mainEntity:p.faqs.map(f=>({'@type':'Question',name:f.question,acceptedAnswer:{'@type':'Answer',text:f.answer}}))}]:[])];
return <div className="page-block">
  <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)}/>
  <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/shop/">Shop</Link> / {p.category&&<><Link href={'/product-category/'+p.category.slug+'/'}>{p.category.name}</Link> / </>}{p.name}</nav>
  <article className="pdp">
    <div className="grid gap-3 content-start">
      <div className="pdp-media">{p.percent?<span className="shop-badge">−{p.percent}%</span>:null}{p.image?<><Image src={p.image} alt={p.imageAlt} fill priority sizes="(max-width: 800px) 92vw, 600px" className="object-contain p-4"/><PhotoZoom src={p.image} alt={p.imageAlt}/></>:<div className="shop-card-noimage"><StoreIcon name="box" size={64}/><span>Photo coming soon</span></div>}</div>
      {p.images.length>1&&<div className="pdp-thumbs">{p.images.slice(1,6).map((src,i)=><a key={src} href={src} target="_blank" rel="noopener noreferrer" className="pdp-thumb"><Image src={src} alt={p.imageAlt+' photo '+(i+2)} fill sizes="120px" className="object-contain p-1"/></a>)}</div>}
    </div>
    <div className="pdp-summary">
      {p.brand&&<span className="shop-card-cat">{p.brand}</span>}
      <h1>{p.name}</h1>
      <PriceLine product={p} large/>
      <p className={p.stock>0?'shop-stock':'shop-stock shop-stock-ask'}><span/>{p.stock>0?'In stock':'Ask for availability'}</p>
      {p.shortDescription&&<p className="pdp-lead">{p.shortDescription}</p>}
      {p.specs.length>0&&<ul className="pdp-features">{p.specs.filter(([k])=>k!=='Price in Kenya').slice(0,5).map(([k,v])=><li key={k}><StoreIcon name="shield" size={16}/><span><strong>{k}:</strong> {v}</span></li>)}</ul>}
      <a href={productWhatsappLink(p)} target="_blank" rel="noopener noreferrer" className="pdp-wa"><StoreIcon name="chat" size={22}/>Order on WhatsApp</a>
      <a href={storeContact.phoneHref} className="pdp-call"><StoreIcon name="call" size={20}/>Call {storeContact.phone}</a>
      <div className="pdp-promises">{storePromises.slice(0,3).map(s=><div key={s.title}><StoreIcon name={s.icon} size={20}/><span><strong>{s.title}</strong><small>{s.text}</small></span></div>)}</div>
    </div>
  </article>
  <section className="pdp-details">
    {blocks.length?blocks.map((b,i)=>b.kind==='heading'?(b.level===3?<h3 key={i} id={b.id}>{b.text}</h3>:<h2 key={i} id={b.id}>{b.text}</h2>):<p key={i}>{b.text}</p>):(p.description&&<p className="whitespace-pre-line">{p.description}</p>)}
    {p.specs.length>0&&<><h2>{p.name.split(' – ')[0]} specifications table</h2><table className="pdp-specs"><tbody>{p.specs.map(([k,v])=><tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table></>}
    {p.applications.length>0&&<><h2>Uses of the {p.name.split(' – ')[0]}</h2><ul className="pdp-uses">{p.applications.map(a=><li key={a}>{a}</li>)}</ul></>}
    {p.warranty&&<><h2>Warranty</h2><p>{p.warranty}</p></>}
    {p.delivery&&<><h2>Delivery and payment</h2><p>{p.delivery}</p></>}
    {p.faqs.length>0&&<><h2>Frequently asked questions</h2><div className="pdp-faqs">{p.faqs.map(f=><details key={f.question}><summary><h3>{f.question}</h3></summary><p>{f.answer}</p></details>)}</div></>}
  </section>
  {related.length>0&&<section className="home-block"><div className="home-head"><h2>You may also like</h2><Link href={p.category?'/product-category/'+p.category.slug+'/':'/shop/'}>More {p.category?.name||'products'} →</Link></div><ProductGrid products={related}/></section>}
</div>}
