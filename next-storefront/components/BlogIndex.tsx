import Link from 'next/link';
import Image from 'next/image';
import {loadDirectory,routeFor,type Page} from '../lib/content.mjs';
import {Pagination} from './Pagination';
import {StoreIcon} from './StoreIcon';
import {abs,breadcrumbLd,ldJson} from '../lib/seo.mjs';
// Blog index: a featured latest post, a card grid and crawlable pagination (/blog/page/2/).
export const BLOG_PER_PAGE=12;
type Post=Page;
const plain=(s:string)=>s.replace(/^[ \t]*\|?[ \t]*:?-{3,}.*$/gm,'').replace(/^#{1,6}\s+.*$/gm,'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/^#{1,6}\s+/gm,'').replace(/[*_`>|]/g,'').replace(/\s+/g,' ').trim();
function excerpt(p:Post,n=170){const t=plain(String(p.summary||p.meta_description||p.body||''));return t.length>n?t.slice(0,n).replace(/\s+\S*$/,'')+'…':t}
const minutes=(p:Post)=>Math.max(1,Math.round(String(p.body||'').split(/\s+/).length/200));
const dateOf=(p:Post)=>{const d=p.published_at||p.modified_at;return d?new Date(d).toLocaleDateString('en-KE',{day:'numeric',month:'short',year:'numeric',timeZone:'Africa/Nairobi'}):''};
const okImage=(u?:string|null)=>!!u&&/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//.test(u);

export async function loadBlogPosts():Promise<Post[]>{
  const rows=await loadDirectory("blog").catch(():Post[]=>[]);
  return rows.filter(p=>!p.noindex&&routeFor(p)).sort((a,b)=>String(b.published_at||b.modified_at||'').localeCompare(String(a.published_at||a.modified_at||'')));
}

function Cover({p,sizes,priority=false}:{p:Post;sizes:string;priority?:boolean}){
  return okImage(p.cover_image)?<Image src={p.cover_image!} alt={p.title} fill sizes={sizes} className="blog-cover-img" priority={priority}/>
    :<span className="blog-cover-ph" aria-hidden="true"><StoreIcon name="wrench" size={44}/></span>;
}
function Meta({p}:{p:Post}){return <p className="blog-meta">{dateOf(p)&&<time dateTime={p.published_at||p.modified_at||undefined}>{dateOf(p)}</time>}<span>{minutes(p)} min read</span>{p.author_name&&<span>{p.author_name}</span>}</p>}

export async function BlogIndex({page,intro}:{page:number;intro?:string}){
  const posts=await loadBlogPosts();
  const pages=Math.max(1,Math.ceil(posts.length/BLOG_PER_PAGE));const p=Math.min(Math.max(1,page),pages);
  const list=posts.slice((p-1)*BLOG_PER_PAGE,p*BLOG_PER_PAGE);
  const featured=p===1?list[0]:undefined;const rest=featured?list.slice(1):list;
  const ld={'@context':'https://schema.org','@type':'Blog','@id':abs('/blog/#blog'),name:'Magies Blog',url:abs('/blog/'+(p>1?'page/'+p+'/':'')),description:intro||'Buying guides, tool tips and company news from Magies Power Tools & Machines.',
    blogPost:list.map(x=>({'@type':'BlogPosting',headline:x.title,url:abs(routeFor(x)!),datePublished:x.published_at||undefined,dateModified:x.modified_at||undefined,image:okImage(x.cover_image)?x.cover_image:undefined,author:{'@type':'Organization',name:x.author_name||'Magies Power Tools & Machines'}}))};
  return <main className="blog-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:ldJson(ld)}}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:ldJson(breadcrumbLd([['Home','/'],['Blog','/blog/']]))}}/>
    <header className="blog-hero">
      <nav className="blog-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span aria-current="page">Blog</span></nav>
      <h1>Magies Blog{p>1?<small>Page {p}</small>:null}</h1>
      <p>{intro||'Buying guides, tool tips and news to help you choose the right power tools and machines in Kenya.'}</p>
    </header>
    {posts.length===0?<div className="blog-empty"><StoreIcon name="wrench" size={48}/><h2>New articles are coming soon</h2><p>Meanwhile, browse our tools or ask us on WhatsApp.</p><Link className="blog-btn" href="/shop/">Shop all products</Link></div>:<>
      {featured&&<article className="blog-featured">
        <Link href={routeFor(featured)!} className="blog-featured-media" tabIndex={-1} aria-hidden="true"><Cover p={featured} sizes="(max-width:900px) 100vw, 640px" priority/></Link>
        <div className="blog-featured-body"><span className="blog-tag">Latest article</span>
          <h2><Link href={routeFor(featured)!}>{featured.title}</Link></h2>
          <p className="blog-excerpt">{excerpt(featured,260)}</p><Meta p={featured}/>
          <Link className="blog-btn" href={routeFor(featured)!}>Read the article <span aria-hidden="true">→</span></Link></div>
      </article>}
      {rest.length>0&&<section aria-label="Articles"><div className="blog-grid">{rest.map(x=><article key={x.slug} className="blog-card">
        <Link href={routeFor(x)!} className="blog-card-media" tabIndex={-1} aria-hidden="true"><Cover p={x} sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 380px"/></Link>
        <div className="blog-card-body"><h3><Link href={routeFor(x)!}>{x.title}</Link></h3><p className="blog-excerpt">{excerpt(x)}</p><Meta p={x}/>
          <Link className="blog-readmore" href={routeFor(x)!} aria-label={'Read '+x.title}>Read more <span aria-hidden="true">→</span></Link></div>
      </article>)}</div></section>}
      <Pagination base="/blog/" page={p} pages={pages}/>
    </>}
    <aside className="blog-cta"><div><h2>Need help choosing a tool?</h2><p>Tell us the job and your budget. We reply on WhatsApp with the right tool and price.</p></div>
      <div className="blog-cta-actions"><a className="blog-btn blog-btn-wa" href={'https://wa.me/254728901605?text='+encodeURIComponent('Hello Magies, I need help choosing a tool.')} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/>Ask on WhatsApp</a><Link className="blog-btn blog-btn-ghost" href="/categories/">Browse categories</Link></div></aside>
  </main>;
}
