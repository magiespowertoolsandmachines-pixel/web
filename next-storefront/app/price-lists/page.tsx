import type {Metadata} from 'next';import Link from 'next/link';
import {loadProducts,loadCategories,whatsappLink} from '../../lib/store.mjs';import {abs,breadcrumbLd,ldJson} from '../../lib/seo.mjs';import {StoreIcon} from '../../components/StoreIcon';
import {categoryLists,brandLists,totalList,listGroups,pdfInfo,pdfUrl,priceRange} from '../../lib/price-lists.mjs';
export const revalidate=60;
const PATH='/price-lists/',title='Tools & Machines Price Lists in Kenya (Free PDFs) | Magies';
const description='Price lists in KSh for power tools, water pumps, welding machines, weighing scales, incubators and more. Check prices online or download a free PDF.';
export const metadata:Metadata={title:{absolute:title},description,alternates:{canonical:PATH},openGraph:{type:'website',url:abs(PATH),title,description}};
const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
export default async function PriceLists(){
  const [products,categories]=await Promise.all([loadProducts(),loadCategories()]);
  type Row={l:(typeof categoryLists)[number]|typeof totalList;items:typeof products};
  const fill=(lists:typeof categoryLists):Row[]=>lists.map(l=>({l,items:listGroups(l,products,categories).flatMap(g=>g.items)}));
  const byType=fill(categoryLists).filter(r=>r.items.length),byBrand=[{l:totalList,items:products.filter(p=>p.brandSlug==='total'&&!p.noindex)},...fill(brandLists)].filter(r=>r.items.length),rows=[...byBrand,...byType];
  const card=({l,items}:Row)=>{const r=priceRange(items),i=pdfInfo(l.slug);return <li key={l.slug} className="pl-card"><h3><Link href={l.path} prefetch={false}>{l.name} price list</Link></h3><p>{l.inside[0].toUpperCase()+l.inside.slice(1)}.</p><p className="pl-meta">{items.length} products{r?', '+ksh(r[0])+' to '+ksh(r[1]):''}</p><div className="pl-links"><Link href={l.path} prefetch={false}>See prices</Link>{i&&<a href={pdfUrl(l)} aria-label={'Download the '+l.name+' price list PDF'}>PDF ({i.size})</a>}</div></li>};
  const ld=[breadcrumbLd([['Home','/'],['Price lists']]),{'@context':'https://schema.org','@type':'CollectionPage',name:'Tools and machines price lists in Kenya',url:abs(PATH),inLanguage:'en-KE',isPartOf:{'@id':abs('/#website')},mainEntity:{'@type':'ItemList',numberOfItems:rows.length,itemListElement:rows.map(({l},i)=>({'@type':'ListItem',position:i+1,name:l.name+' price list in Kenya',url:abs(l.path)}))}}];
  return <section className="page-block tpl"><script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)}/>
    <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span aria-current="page">Price lists</span></nav>
    <h1 className="page-title">Tools and Machines Price Lists in Kenya</h1>
    <p>Choose a list to see today&apos;s prices, or download the PDF with photos to print or share on WhatsApp. All prices are in Kenya shillings, from our shop on River Road, Nairobi.</p>
    <nav className="chip-row" aria-label="Jump to"><a href="#products">By product ({byType.length})</a><a href="#brands">By brand ({byBrand.length})</a></nav>
    <h2 className="tpl-h2" id="products">Price lists by product</h2><ul className="pl-grid">{byType.map(card)}</ul>
    <h2 className="tpl-h2" id="brands">Price lists by brand</h2><ul className="pl-grid">{byBrand.map(card)}</ul>
    <div className="tpl-actions"><a className="tpl-wa" href={whatsappLink('Hello Magies, I am looking at your price lists. I would like to ask about: ')} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/>Ask for a price on WhatsApp</a></div>
  </section>}
