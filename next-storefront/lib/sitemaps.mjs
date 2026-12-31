// XML sitemaps: one index plus product, category, brand, page and blog sitemaps.
// Only published, indexable, self-canonical URLs are listed; drafts, deleted and redirected URLs drop out automatically.
import {SITE,abs,INDEXABLE} from './seo.mjs';
import {loadProducts,loadCategories,loadBrands,brandList,productsInCategory} from './store.mjs';
import {loadAllPages,routeFor,canonicalMetadata} from './content.mjs';
import {priceLists} from './price-lists.mjs';
import {companyPages} from './company-information.mjs';

export const SITEMAPS=['products','categories','brands','pages','blog'];
const HIDDEN_CATEGORIES=new Set(['generic','total','uncategorized']);
export const STATIC_PAGES=['/','/shop/','/categories/','/brands/','/hot-deals/','/todays-deals/','/new-arrivals/','/electricity-consumption-calculator/','/total-tools-price-list/','/price-lists/',...priceLists.map(l=>l.path)];

const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
function day(v){const d=new Date(v);return Number.isFinite(d.getTime())?d.toISOString():undefined}
function latest(...vals){return vals.map(day).filter(Boolean).sort().at(-1)}
function urlset(entries,images=false){return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'+(images?' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"':'')+'>\n'+entries.map(e=>'<url><loc>'+esc(abs(e.path))+'</loc>'+(e.lastmod?'<lastmod>'+e.lastmod+'</lastmod>':'')+(e.images||[]).slice(0,10).map(i=>'<image:image><image:loc>'+esc(i)+'</image:loc></image:image>').join('')+'</url>').join('\n')+'\n</urlset>\n'}

/** Product URLs that should be indexed (exported for tests and the SEO audit). */
export function indexableProducts(products){return products.filter(p=>!p.noindex&&(!p.canonicalUrl||p.canonicalUrl.replace(/^https?:\/\/(www\.)?/,'')===abs('/product/'+p.slug+'/').replace(/^https?:\/\/(www\.)?/,'')))}
export function indexableCategories(categories,products){return categories.filter(c=>!c.noindex&&!HIDDEN_CATEGORIES.has(c.slug)&&productsInCategory(products,categories,c.slug).length>0)}
export function indexableBrands(products,brands){const off=new Set(brands.filter(b=>b.noindex||!b.description).map(b=>b.slug));return brandList(products).filter(b=>!off.has(b.slug))}
export function indexablePages(pages){return pages.filter(p=>!p.noindex&&routeFor(p)&&canonicalMetadata(p)===abs(routeFor(p)))}

export async function sitemapIndex(){const parts=await Promise.all(SITEMAPS.map(async n=>{const xml=await sitemap(n)??'';if(!xml.includes('<url>'))return '';const last=[...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(m=>m[1]).sort().at(-1);return '<sitemap><loc>'+esc(SITE+'/sitemaps/'+n+'.xml')+'</loc>'+(last?'<lastmod>'+last+'</lastmod>':'')+'</sitemap>'}));return '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+parts.filter(Boolean).join('\n')+'\n</sitemapindex>\n'}

export async function sitemap(name){
  if(!INDEXABLE)return urlset([]);
  if(name==='products'){const ps=indexableProducts(await loadProducts());return urlset(ps.map(p=>({path:'/product/'+p.slug+'/',lastmod:latest(p.updatedAt,p.createdAt),images:p.images})),true)}
  if(name==='categories'){const [cs,ps]=await Promise.all([loadCategories(),loadProducts()]);return urlset(indexableCategories(cs,ps).map(c=>({path:'/product-category/'+c.slug+'/',lastmod:latest(c.updatedAt,...productsInCategory(ps,cs,c.slug).map(p=>p.updatedAt))})))}
  if(name==='brands'){const [ps,bs]=await Promise.all([loadProducts(),loadBrands()]);return urlset(indexableBrands(ps,bs).map(b=>({path:'/brands/'+b.slug+'/',lastmod:latest(bs.find(x=>x.slug===b.slug)?.updatedAt,...ps.filter(p=>p.brandSlug===b.slug).map(p=>p.updatedAt))})))}
  if(name==='pages'||name==='blog'){const [pages,ps]=await Promise.all([loadAllPages(process.env,fetch,{strict:true}),name==='pages'?loadProducts():Promise.resolve([])]);const rows=indexablePages(pages).filter(p=>{const depth=routeFor(p).split('/').filter(Boolean).length;return name==='pages'?depth===1:depth===2});
    const newest=latest(...ps.map(p=>p.updatedAt));const dbPaths=new Set(pages.map(p=>routeFor(p)));const fallback=name==='pages'?companyPages().map(c=>'/'+c.slug+'/').filter(x=>x!=='/returns-warranty/'&&!dbPaths.has(x)&&!pages.some(p=>'/'+p.slug+'/'===x)):[];
    const statics=name==='pages'?[...STATIC_PAGES,...fallback].filter(s=>!rows.some(r=>routeFor(r)===s)).map(path=>({path,lastmod:newest})):[];
    return urlset([...statics,...rows.map(p=>({path:routeFor(p),lastmod:latest(p.modified_at,p.published_at)}))])}
  return null;
}
