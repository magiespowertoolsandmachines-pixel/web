import Link from 'next/link';import {ProductGrid} from './ProductCard';import {Pagination,paged} from './Pagination';import type {StoreProduct} from '../lib/store.mjs';import {breadcrumbLd,itemListLd,ldJson} from '../lib/seo.mjs';
type Crumb=[string,string?];
export function ListingPage({title,intro,crumb,crumbs,products,base,page,children,logo,ldExtra}:{title:string;intro:string;crumb:string;crumbs?:Crumb[];products:StoreProduct[];base:string;page:number;children?:React.ReactNode;logo?:string;ldExtra?:Record<string,unknown>}){
  const p=paged(products,page);const trail:Crumb[]=crumbs??[['Home','/'],[crumb]];const path=base+(p.page>1?'page/'+p.page+'/':'');
  return <section className="page-block">
    <script type="application/ld+json" dangerouslySetInnerHTML={ldJson([breadcrumbLd(trail.map(([n,u],i)=>i===trail.length-1?[n]:[n,u])),itemListLd(title,path,p.items),...(ldExtra?[ldExtra]:[])])}/>
    <nav className="crumbs" aria-label="Breadcrumb">{trail.map(([n,u],i)=><span key={n}>{i>0&&' / '}{u&&i<trail.length-1?<Link href={u}>{n}</Link>:<span aria-current="page">{n}</span>}</span>)}</nav>
    {logo?<div className="brand-head"><img src={logo} alt={crumb+" logo"} width={88} height={88} loading="eager" decoding="async"/><h1 className="page-title">{title}{p.page>1?<span className="page-sub"> – Page {p.page}</span>:null}</h1></div>:<h1 className="page-title">{title}{p.page>1?<span className="page-sub"> – Page {p.page}</span>:null}</h1>}{p.page===1&&<p className="max-w-3xl">{intro}</p>}
    {p.page===1&&children}
    <p className="text-sm opacity-75">Showing {p.from}–{p.to} of {p.total} product{p.total===1?'':'s'}</p><ProductGrid products={p.items}/><Pagination base={base} page={p.page} pages={p.pages}/></section>}
