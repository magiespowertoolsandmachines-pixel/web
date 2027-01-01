import {brandedPhoto} from '../../lib/photo.mjs';import Link from 'next/link';import Image from '../../components/Photo';import type {Metadata} from 'next';
import {categoryTree,loadCategories,loadProducts,productsInCategory} from '../../lib/store.mjs';import {StoreIcon,categoryIcon} from '../../components/StoreIcon';import {breadcrumbLd,ldJson} from '../../lib/seo.mjs';
export const revalidate=60;
export const metadata:Metadata={title:{absolute:'Shop by Category: Power Tools & Machines in Kenya | Magies'},description:'Browse every Magies category: drills, saws, grinders, water pumps, welding machines, generators, weighing scales, farm and business machines. Countrywide delivery and M-Pesa.',alternates:{canonical:'/categories/'}};
// Baymard: intermediary category pages work best as thumbnail tiles, split into manageable groups.
const sections:[string,string,string,string[]][]=[
['power-tools','Power tools','Corded and cordless tools for drilling, cutting, grinding and finishing.',['drills','electric-saws','grinders','demoltion-breaker','heat-guns','wall-sander','paint-mixers','blowers','lithium-ion']],
['hand-tools','Hand tools, sets & safety','Spanners, sockets, measuring tools, spray guns and protective wear.',['hand-tools','tool-sets','toolsets-drillsets','measuring-tools','air-tools','spray-guns','safety-wear']],
['water-cleaning','Water pumps & cleaning','Pumps for boreholes, tanks and irrigation, plus washers and vacuums.',['water-pumps','pressure-washers','car-washer','vacuum-cleaners','air-compressor']],
['power-welding','Power, solar & welding','Generators, solar systems and welding machines for site and workshop.',['generators','solar-systems','welding-machines','electronics']],
['business','Machines for business','Scales, butchery, salon, key cutting and woodworking machines.',['weighing-scales','butchery-equipment','salon-items','key-cutting-machines','woodworking-machines']],
['farm-construction','Farm & construction','Farm machinery, brush cutters, incubators and construction equipment.',['farm-machinery','brush-cutters','egg-incubator','construction-equipment']]];
export default async function Categories(){const [categories,products]=await Promise.all([loadCategories(),loadProducts()]);const tree=categoryTree(categories).filter(c=>c.slug!=='uncategorized');const bySlug=new Map(tree.map(c=>[c.slug,c]));
const info=(slug:string)=>{const rows=productsInCategory(products,categories,slug);const pick=rows.find(p=>p.image&&(p.featured||p.bestSeller))||rows.find(p=>p.image);return {count:rows.length,image:pick?.image??null,alt:pick?.imageAlt??''}};
const used=new Set(sections.flatMap(s=>s[3]));const rest=tree.filter(c=>!used.has(c.slug)).map(c=>c.slug);
const groups=[...sections,...(rest.length?[['more','More categories','Other tools and equipment we stock.',rest] as [string,string,string,string[]]]:[])].map(([id,title,text,slugs])=>({id,title,text,cats:slugs.map(s=>bySlug.get(s)).filter(Boolean).map(c=>({...c!,...info(c!.slug)})).filter(c=>c.count>0||c.children.length>0).sort((a,b)=>b.count-a.count)})).filter(g=>g.cats.length);
const total=products.length;
return <div className="catx"><script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([["Home","/"],["Categories"]]))}/>
  <section className="catx-hero"><div className="store-wrap"><nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / Categories</nav><h1>Shop by category</h1><p>{total.toLocaleString('en-KE')} genuine tools and machines in {groups.reduce((n,g)=>n+g.cats.length,0)} categories, delivered countrywide, pay with M-Pesa.</p>
    <nav className="catx-jump" aria-label="Category groups">{groups.map(g=><a key={g.id} href={'#'+g.id}>{g.title}</a>)}</nav></div></section>
  <div className="store-wrap catx-body">{groups.map((g,gi)=><section key={g.id} id={g.id} className="catx-group" aria-labelledby={g.id+'-h'}>
    <header><div><h2 id={g.id+'-h'}>{g.title}</h2><p>{g.text}</p></div><span>{g.cats.reduce((n,c)=>n+c.count,0)} products</span></header>
    <ul className="catx-grid">{g.cats.map((c,ci)=><li key={c.slug} className="catx-card">
      <Link href={'/product-category/'+c.slug+'/'} className="catx-media" aria-label={'Shop '+c.name}>{c.image?<Image src={brandedPhoto(c.image)} alt={c.alt||c.name} fill sizes="(max-width: 640px) 48vw, (max-width: 1100px) 32vw, 300px" className="catx-photo" loading={gi===0&&ci<4?'eager':'lazy'}/>:<span className="catx-icon"><StoreIcon name={categoryIcon(c.slug)} size={46}/></span>}{c.count>0&&<span className="catx-count">{c.count} product{c.count===1?'':'s'}</span>}</Link>
      <div className="catx-info"><h3><Link href={'/product-category/'+c.slug+'/'}>{c.name}</Link></h3>
        {c.children.length>0&&<ul className="catx-subs">{c.children.slice(0,4).map(k=><li key={k.slug}><Link href={'/product-category/'+k.slug+'/'}>{k.name}</Link></li>)}{c.children.length>4&&<li><Link href={'/product-category/'+c.slug+'/'}>+{c.children.length-4} more</Link></li>}</ul>}
        <Link href={'/product-category/'+c.slug+'/'} className="catx-shop">Shop {c.name.toLowerCase()} <span aria-hidden="true">→</span></Link></div></li>)}</ul></section>)}
    <section className="catx-help"><div><h2>Not sure which tool you need?</h2><p>Tell us the job and we will recommend the right machine and give you a price.</p></div><a href="https://wa.me/254728901605?text=Hello%20Magies%2C%20I%20need%20help%20choosing%20a%20tool." target="_blank" rel="noopener noreferrer" className="catx-help-btn"><StoreIcon name="chat" size={20}/>Ask on WhatsApp</a></section>
  </div></div>}
