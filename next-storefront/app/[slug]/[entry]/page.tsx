import {cache} from 'react';import Link from 'next/link';import type {Metadata} from 'next';import {canonicalMetadata,loadRoute} from '../../../lib/content.mjs';import {ContentArticle} from '../../../components/ContentArticle';
import {abs,clip,robotsFor} from '../../../lib/seo.mjs';import {redirectOr404} from '../../../lib/redirects';import {categoryTree,loadCategories,loadProducts,productsInCategory} from '../../../lib/store.mjs';import {ProductGrid} from '../../../components/ProductCard';
export const revalidate=60;export async function generateStaticParams(){return []}
const getPage=cache((slug:string,entry:string)=>loadRoute([slug,entry]));
type Props={params:Promise<{slug:string;entry:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug,entry}=await params;const page=await getPage(slug,entry);if(!page)return {title:'Page not found',robots:{index:false,follow:true}};const description=clip(page.meta_description||page.summary||page.body);return {title:page.meta_title||page.title,description,alternates:{canonical:canonicalMetadata(page)},robots:robotsFor(page.noindex===true),openGraph:{type:'article',url:abs('/'+slug+'/'+entry+'/'),title:page.meta_title||page.title,description,images:page.cover_image?[page.cover_image]:undefined,publishedTime:page.published_at||undefined,modifiedTime:page.modified_at||undefined}}}
// Automatic internal links: categories whose name appears in the article, and their top products.
const words=(t:string)=>t.toLowerCase().replace(/[^a-z0-9 ]+/g,' ');
export default async function ResourcePage({params}:Props){const {slug,entry}=await params;const page=await getPage(slug,entry);if(!page)return redirectOr404('/'+slug+'/'+entry+'/');
  const [categories,products]=await Promise.all([loadCategories(),loadProducts()]);const text=' '+words([page.title,page.title,page.summary,page.body].join(' '))+' ';
  const scored=categoryTree(categories).flatMap(c=>[c,...c.children]).map(c=>{const name=words(c.name).trim();const stem=name.replace(/s$/,'');const n=text.split(' '+stem).length-1;return {c,n}}).filter(x=>x.n>0&&productsInCategory(products,categories,x.c.slug).length).sort((a,b)=>b.n-a.n).slice(0,4);
  const picks=scored.flatMap(x=>productsInCategory(products,categories,x.c.slug).filter(p=>p.image).slice(0,2)).slice(0,4);
  return <div className="space-y-8"><ContentArticle page={page}/>
    {scored.length>0&&<section className="home-block"><div className="home-head"><h2>Shop the tools in this article</h2><Link href="/categories/">All categories →</Link></div><nav className="chip-row" aria-label="Related categories">{scored.map(({c})=><Link key={c.slug} href={'/product-category/'+c.slug+'/'}>{c.name}</Link>)}</nav>{picks.length>0&&<ProductGrid products={picks}/>}</section>}
  </div>}
