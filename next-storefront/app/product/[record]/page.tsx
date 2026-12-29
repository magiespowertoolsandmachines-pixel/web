import {brandedPhoto} from '../../../lib/photo.mjs';import {detailedDescription,specificationDetails} from '../../../lib/merchant-feed.mjs';
import Link from 'next/link';import Image from 'next/image';import {notFound} from 'next/navigation';import type {Metadata} from 'next';
import {PriceLine,ProductGrid} from '../../../components/ProductCard';import {StoreIcon} from '../../../components/StoreIcon';
import {cleaningRecords} from '../../../lib/cleaning-catalogue.mjs';import {RichText,richBlocks} from '../../../components/RichText';import {autoLink} from '../../../lib/autolink.mjs';import {loadLinkTargets} from '../../../lib/linking.mjs';import {AddToCart,BuyNow} from '../../../components/Cart';
import {familyMembers,loadCategories,loadProduct,loadProducts,productWhatsappLink,storeContact,storePromises,type StoreProduct} from '../../../lib/store.mjs';
import {abs,breadcrumbLd,clip,ldJson,robotsFor} from '../../../lib/seo.mjs';import {redirectOr404} from '../../../lib/redirects';
type Props={params:Promise<{record:string}>};
function listingSku(value: unknown) {
  return typeof value === 'string' && value && !/[\s\x00-\x1f\x7f-\x9f\ufffe\uffff]/u.test(value) ? value : undefined;
}

export const revalidate=60;export const dynamicParams=true;
export function generateStaticParams(){return cleaningRecords.map(r=>({record:r.slug}))}
// No delivery fee here: it is free in Nairobi CBD and varies elsewhere, so one flat amount would be wrong.
// The return window matches the 7 day exchange window in /returns-refunds/.
const returnLd={'@type':'MerchantReturnPolicy',applicableCountry:'KE',returnPolicyCategory:'https://schema.org/MerchantReturnFiniteReturnWindow',merchantReturnDays:7,returnMethod:'https://schema.org/ReturnInStore',returnFees:'https://schema.org/ReturnFeesCustomerResponsibility',refundType:'https://schema.org/ExchangeRefund',merchantReturnLink:abs('/returns-refunds/')};
const titleFor=(p:StoreProduct)=>p.metaTitle||`${p.name} Price in Kenya`;
const descFor=(p:StoreProduct)=>clip(p.metaDescription||`Buy ${p.name} in Kenya${p.salePrice??p.price?` for KSh ${(p.salePrice??p.price).toLocaleString('en-KE')}`:''} at Magies, River Road Nairobi. ${p.shortDescription} Countrywide delivery and M-Pesa.`);
const canonicalFor=(p:StoreProduct)=>{const own=abs('/product/'+p.slug+'/');try{const u=new URL(p.canonicalUrl);return u.protocol==='https:'&&/(^|\.)magiespowertoolsandmachines\.co\.ke$/.test(u.hostname)?abs(u.pathname):own}catch{return own}};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {record}=await params;const p=await loadProduct(record);if(!p)return {title:'Product not found',robots:{index:false,follow:true}};const t=titleFor(p);return {title:{absolute:/magies/i.test(t)||t.length>52?t:t+' | Magies'},description:descFor(p),alternates:{canonical:canonicalFor(p)},robots:robotsFor(p.noindex),openGraph:{type:'website',url:abs('/product/'+p.slug+'/'),title:titleFor(p),description:descFor(p),images:p.image?[{url:p.image,alt:p.imageAlt}]:undefined}}}
export default async function Product({params}:Props){const {record}=await params;const [p,all,linkTo,cats]=await Promise.all([loadProduct(record),loadProducts(),loadLinkTargets(),loadCategories()]);if(!p)return redirectOr404('/product/'+record+'/');
// Related: same category first, then the sibling types under the same parent category. Never pad with
// unrelated products; products of the same family are already linked in the model picker.
const parentSlug=p.category?.slug?(cats.find(c=>c.slug===p.category!.slug)?.parentId??null):null;const parentCat=parentSlug?cats.find(c=>c.id===parentSlug):null;
const near=new Set(parentCat?[parentCat.slug,...cats.filter(c=>c.parentId===parentCat.id).map(c=>c.slug)]:p.category?[p.category.slug,...cats.filter(c=>c.parentId===cats.find(x=>x.slug===p.category!.slug)?.id).map(c=>c.slug)]:[]);
const fam=new Set(familyMembers(all,p).map(x=>x.slug));const pool=all.filter(x=>x.slug!==p.slug&&!fam.has(x.slug));
const related=pool.filter(x=>x.category?.slug===p.category?.slug).concat(pool.filter(x=>x.category?.slug!==p.category?.slug&&near.has(x.category?.slug??''))).slice(0,5);
const highlights=specificationDetails(p.specs,p.shortDescription+" "+p.description).slice(0,4);
const blocks=autoLink(richBlocks(p.description).filter((b,i)=>!(i===0&&b.kind==='p'&&(b.text??'').trim()===p.shortDescription.trim())),linkTo,{max:3,exclude:[p.category?'/product-category/'+p.category.slug+'/':'',p.brandSlug?'/brands/'+p.brandSlug+'/':''].filter(Boolean),avoid:[p.name]});const price=p.salePrice??p.price;
const url=abs('/product/'+p.slug+'/');const family=familyMembers(all,p).filter(x=>x.slug!==p.slug);
const offer=price>0?{'@type':'Offer',url,priceCurrency:'KES',price,...(p.salePrice!=null&&p.salePrice<p.price?{priceSpecification:[{'@type':'UnitPriceSpecification',price:p.salePrice,priceCurrency:'KES'},{'@type':'UnitPriceSpecification',priceType:'https://schema.org/StrikethroughPrice',price:p.price,priceCurrency:'KES'}]}:{}),itemCondition:'https://schema.org/NewCondition',availability:p.stock>0?'https://schema.org/InStock':'https://schema.org/OutOfStock',seller:{'@id':abs('/#organization')},hasMerchantReturnPolicy:returnLd}:undefined;
const productLd:Record<string,unknown>={'@context':'https://schema.org','@type':'Product','@id':url+'#product',url,name:p.name,description:detailedDescription(p.shortDescription||p.description,p.specs,500)||undefined,image:p.images.length?p.images:undefined,sku:listingSku(p.sku),mpn:p.mpn||undefined,gtin:/^\d{8,14}$/.test(p.gtin)?p.gtin:undefined,brand:p.brand?{'@type':'Brand',name:p.brand}:undefined,category:p.category?.name,offers:offer,
  ...(p.specs.length?{additionalProperty:p.specs.slice(0,20).map(([k,v])=>({'@type':'PropertyValue',name:k,value:v}))}:{}),
  ...(p.family&&family.length?{isVariantOf:{'@id':abs('/product/'+[p,...family].sort((a,b)=>a.slug.localeCompare(b.slug))[0].slug+'/')+'#group'}}:{})};
const groupLd=p.family&&family.length?{'@context':'https://schema.org','@type':'ProductGroup','@id':abs('/product/'+[p,...family].sort((a,b)=>a.slug.localeCompare(b.slug))[0].slug+'/')+'#group',name:p.family,productGroupID:p.family.toLowerCase().replace(/[^a-z0-9]+/g,'-'),brand:p.brand?{'@type':'Brand',name:p.brand}:undefined,variesBy:'https://schema.org/additionalProperty',hasVariant:[p,...family].map(v=>({'@type':'Product',url:abs('/product/'+v.slug+'/'),name:v.name,sku:listingSku(v.sku)}))}:null;
const crumbs:[string,string?][]=[['Home','/'],['Shop','/shop/'],...(parentCat?[[parentCat.name,'/product-category/'+parentCat.slug+'/'] as [string,string]]:[]),...(p.category?[[p.category.name,'/product-category/'+p.category.slug+'/'] as [string,string]]:[]),[p.name]];
const ld=[productLd,breadcrumbLd(crumbs),...(groupLd?[groupLd]:[])];
return <div className="page-block">
  <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)}/>
  <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/shop/">Shop</Link> / {parentCat&&<><Link href={'/product-category/'+parentCat.slug+'/'}>{parentCat.name}</Link> / </>}{p.category&&<><Link href={'/product-category/'+p.category.slug+'/'}>{p.category.name}</Link> / </>}{p.name}</nav>
  <article className="pdp">
    <div className="grid gap-3 content-start">
      <div className="pdp-media">{p.percent?<span className="shop-badge">−{p.percent}%</span>:null}{p.image?<><Image src={brandedPhoto(p.image)} alt={p.imageAlt} fill priority sizes="(max-width: 800px) 92vw, 600px" className="pdp-photo"/></>:<div className="shop-card-noimage"><StoreIcon name="box" size={64}/><span>Photo coming soon</span></div>}</div>
      {p.images.length>1&&<div className="pdp-thumbs">{p.images.slice(1,6).map((src,i)=><a key={src} href={brandedPhoto(src)} target="_blank" rel="noopener noreferrer" className="pdp-thumb"><Image src={brandedPhoto(src)} alt={p.imageAlt+' photo '+(i+2)} fill sizes="120px" className="pdp-photo"/></a>)}</div>}
    </div>
    <div className="pdp-summary">
      {(p.brand||p.promoLabel||p.bestSeller||p.newArrival)&&<div className="pdp-tags">{p.brand&&<Link href={'/brands/'+p.brandSlug+'/'} className="shop-card-cat">{p.brand}</Link>}{p.bestSeller&&<span className="pdp-tag">Bestseller</span>}{p.newArrival&&<span className="pdp-tag">New</span>}{p.promoLabel&&<span className="pdp-tag is-promo"><StoreIcon name="weld" size={14}/>{p.promoLabel}</span>}</div>}
      <h1>{p.name}</h1>
      <PriceLine product={p} large/>
      {family.length>0&&<div className="pdp-family"><p>{p.family}: choose a model</p><div>{[p,...family].sort((a,b)=>(a.salePrice??a.price)-(b.salePrice??b.price)).map(v=>v.slug===p.slug?<span key={v.slug} aria-current="page">{v.variantLabel||v.name}</span>:<Link key={v.slug} href={'/product/'+v.slug+'/'}>{v.variantLabel||v.name}</Link>)}</div></div>}
      <p className={p.stock>0?'shop-stock':'shop-stock shop-stock-ask'}><span/>{p.stock>0?'In stock':'Ask for availability'}</p>
      {p.shortDescription&&<p className="pdp-lead">{p.shortDescription}</p>}
      {highlights.length>0&&<p className="text-sm leading-relaxed">{highlights.join(' · ')}</p>}
      {p.specs.length>0&&<ul className="pdp-features">{p.specs.filter(([k])=>k!=='Price in Kenya').slice(0,5).map(([k,v])=><li key={k}><StoreIcon name="shield" size={16}/><span><strong>{k}:</strong> {v}</span></li>)}</ul>}
      <div className="pdp-buyrow"><BuyNow item={{slug:p.slug,name:p.name,price:p.salePrice??p.price,image:p.image}}/><AddToCart variant="full" item={{slug:p.slug,name:p.name,price:p.salePrice??p.price,image:p.image}}/></div><a href={productWhatsappLink(p)} target="_blank" rel="noopener noreferrer" className="pdp-wa"><StoreIcon name="chat" size={22}/>Order on WhatsApp</a>
      <a href={storeContact.phoneHref} className="pdp-call"><StoreIcon name="call" size={20}/>Call {storeContact.phone}</a>
      <div className="pdp-promises">{storePromises.slice(0,3).map(s=><div key={s.title}><StoreIcon name={s.icon} size={20}/><span><strong>{s.title}</strong><small>{s.text}</small></span></div>)}</div>
    </div>
  </article>
  <section className="pdp-details">
    <h2>Product description</h2>
    {blocks.length?<RichText blocks={blocks} altFallback={p.name}/>:(p.description&&<p className="whitespace-pre-line">{p.description}</p>)}
    {p.specs.length>0&&<><h2>Technical specifications</h2><table className="pdp-specs"><tbody>{p.specs.map(([k,v])=><tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table></>}
    {p.applications.length>0&&<><h2>Applications</h2><ul className="pdp-uses">{p.applications.map(a=><li key={a}>{a}</li>)}</ul></>}
    {p.warranty&&<><h2>Warranty</h2><p>{p.warranty}</p></>}
    {p.delivery&&<><h2>Delivery and payment</h2><p>{p.delivery}</p></>}
    <p className="pdp-more">More from Magies: {p.category&&<><Link href={'/product-category/'+p.category.slug+'/'}>all {p.category.name.toLowerCase()}</Link>{' · '}</>}{p.brand&&<><Link href={'/brands/'+p.brandSlug+'/'}>{p.brand} products</Link>{' · '}</>}<Link href="/delivery-payments/">delivery &amp; payment</Link>{' · '}<Link href="/warranty-policy/">warranty</Link></p>
    
  </section>
  {related.length>0&&<section className="home-block"><div className="home-head"><h2>Related products</h2><Link href={p.category?'/product-category/'+p.category.slug+'/':'/shop/'}>More {p.category?.name||'products'} →</Link></div><ProductGrid products={related}/></section>}
  {/* Phones: order buttons stay at the bottom of the screen, in place of the quick navigation. */}
  <div className="pdp-bar" role="group" aria-label={'Order '+p.name}>
    <a href={productWhatsappLink(p)} target="_blank" rel="noopener noreferrer" className="pdp-bar-wa"><StoreIcon name="chat" size={20}/>{p.stock>0?'Order on WhatsApp':'Ask on WhatsApp'}</a>
    {p.stock>0&&<BuyNow className="pdp-bar-buy" item={{slug:p.slug,name:p.name,price:p.salePrice??p.price,image:p.image}}/>}
  </div>
</div>}
