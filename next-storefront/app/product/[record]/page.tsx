import Link from 'next/link';import Image from 'next/image';import {notFound} from 'next/navigation';import type {Metadata} from 'next';
import {PhotoZoom} from '../../../components/PhotoZoom';import {PriceLine,ProductGrid} from '../../../components/ProductCard';import {StoreIcon} from '../../../components/StoreIcon';
import {cleaningRecords} from '../../../lib/cleaning-catalogue.mjs';import {loadProduct,loadProducts,productWhatsappLink,storeContact,storePromises} from '../../../lib/store.mjs';
type Props={params:Promise<{record:string}>};
export const revalidate=60;export const dynamicParams=true;
export function generateStaticParams(){return cleaningRecords.map(r=>({record:r.slug}))}
export async function generateMetadata({params}:Props):Promise<Metadata>{const {record}=await params;const p=await loadProduct(record);return {title:p?.name||'Product unavailable',description:p?.shortDescription||undefined}}
export default async function Product({params}:Props){const {record}=await params;const all=await loadProducts();const p=all.find(x=>x.slug===record);if(!p)notFound();
const related=all.filter(x=>x.slug!==p.slug&&x.category?.slug===p.category?.slug).concat(all.filter(x=>x.slug!==p.slug&&x.category?.slug!==p.category?.slug)).slice(0,5);
return <div className="page-block">
  <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/shop/">Shop</Link> / {p.category&&<><Link href={'/product-category/'+p.category.slug+'/'}>{p.category.name}</Link> / </>}{p.name}</nav>
  <article className="pdp">
    <div className="pdp-media">{p.percent?<span className="shop-badge">−{p.percent}%</span>:null}{p.image?<><Image src={p.image} alt={p.imageAlt} fill priority sizes="(max-width: 800px) 92vw, 600px" className="object-contain p-4"/><PhotoZoom src={p.image} alt={p.imageAlt}/></>:<div className="shop-card-noimage"><StoreIcon name="box" size={64}/><span>Photo coming soon</span></div>}</div>
    <div className="pdp-summary">
      {p.brand&&<span className="shop-card-cat">{p.brand}</span>}
      <h1>{p.name}</h1>
      <PriceLine product={p} large/>
      <p className={p.stock>0?'shop-stock':'shop-stock shop-stock-ask'}><span/>{p.stock>0?'In stock':'Ask for availability'}</p>
      {p.shortDescription&&<p className="pdp-lead">{p.shortDescription}</p>}
      {p.features.length>0&&<ul className="pdp-features">{p.features.map(f=><li key={f}><StoreIcon name="shield" size={16}/>{f}</li>)}</ul>}
      <a href={productWhatsappLink(p)} target="_blank" rel="noopener noreferrer" className="pdp-wa"><StoreIcon name="chat" size={22}/>Order on WhatsApp</a>
      <a href={storeContact.phoneHref} className="pdp-call"><StoreIcon name="call" size={20}/>Call {storeContact.phone}</a>
      <div className="pdp-promises">{storePromises.slice(0,3).map(s=><div key={s.title}><StoreIcon name={s.icon} size={20}/><span><strong>{s.title}</strong><small>{s.text}</small></span></div>)}</div>
    </div>
  </article>
  {(p.description||p.warranty||p.delivery)&&<section className="pdp-details">{p.description&&<><h2>Description</h2><p className="whitespace-pre-line">{p.description}</p></>}{p.warranty&&<><h2>Warranty</h2><p className="whitespace-pre-line">{p.warranty}</p></>}{p.delivery&&<><h2>Delivery</h2><p className="whitespace-pre-line">{p.delivery}</p></>}</section>}
  {related.length>0&&<section className="home-block"><div className="home-head"><h2>You may also like</h2><Link href="/shop/">Shop all →</Link></div><ProductGrid products={related}/></section>}
</div>}
