#!/usr/bin/env node
// SEO health check: crawls the site from the homepage and the XML sitemaps, then reports
// broken internal links, orphan pages, missing/duplicate titles and descriptions, missing H1,
// canonical and structured-data problems, and noindex pages listed in sitemaps.
// Usage: node scripts/seo-audit.mjs https://www.magiespowertoolsandmachines.co.ke [--max 2500] [--json report.json]
const args=process.argv.slice(2);const base=(args.find(a=>/^https?:/.test(a))||'http://localhost:3000').replace(/\/+$/,'');
const max=Number(args[args.indexOf('--max')+1])||2500;const jsonOut=args.includes('--json')?args[args.indexOf('--json')+1]:null;
const site=process.env.SITE_URL||'https://www.magiespowertoolsandmachines.co.ke';
const hosts=new Set([new URL(base).host,new URL(site).host,new URL(site).host.replace(/^www\./,'')]);
const local=u=>{try{const x=new URL(u,base);return hosts.has(x.host)?x.pathname+(x.search||''):null}catch{return null}};
const pick=(html,re)=>{const m=html.match(re);return m?m[1].trim():''};
const decode=s=>s.replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
async function get(path,redirect='manual'){const r=await fetch(base+path,{redirect,headers:{'User-Agent':'MagiesSEOAudit/1.0'}});return r}

const pages=new Map(),inbound=new Map(),broken=[],sitemapUrls=new Set();
async function readSitemaps(){const out={};const r=await get('/sitemap.xml','follow');if(!r.ok){out.error='sitemap.xml '+r.status;return out}
  const idx=await r.text();for(const loc of [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])){const p=local(loc);if(!p)continue;const s=await get(p,'follow');const xml=await s.text();const urls=[...xml.matchAll(/<url><loc>([^<]+)<\/loc>/g)].map(m=>local(decode(m[1]))).filter(Boolean);out[p]={status:s.status,urls:urls.length};urls.forEach(u=>sitemapUrls.add(u))}return out}

async function crawl(){const queue=['/',...sitemapUrls];const seen=new Set(queue);
  while(queue.length&&pages.size<max){const path=queue.shift();let r;try{r=await get(path)}catch(e){pages.set(path,{status:0,error:String(e)});continue}
    const info={status:r.status,location:r.headers.get('location')||'',robotsHeader:r.headers.get('x-robots-tag')||''};pages.set(path,info);
    if(r.status>=300&&r.status<400){const to=local(info.location);if(to&&!seen.has(to)){seen.add(to);queue.push(to)}continue}
    if(!(r.headers.get('content-type')||'').includes('text/html'))continue;const html=await r.text();
    Object.assign(info,{title:decode(pick(html,/<title>([^<]*)<\/title>/i)),description:decode(pick(html,/<meta name="description" content="([^"]*)"/i)),canonical:pick(html,/<link rel="canonical" href="([^"]*)"/i),robots:pick(html,/<meta name="robots" content="([^"]*)"/i),h1:(html.match(/<h1[\s>]/gi)||[]).length,jsonld:(html.match(/application\/ld\+json/g)||[]).length,imgNoAlt:(html.match(/<img(?![^>]*\balt=)[^>]*>/gi)||[]).length});
    for(const m of html.matchAll(/<a\s[^>]*href="([^"#]+)/gi)){const to=local(decode(m[1]));if(!to||/^\/(admin|api)\b/.test(to)||to.startsWith('/_next'))continue;const clean=to.split('?')[0];if(!inbound.has(clean))inbound.set(clean,new Set());inbound.get(clean).add(path);if(!seen.has(clean)&&!/\?/.test(to)){seen.add(clean);queue.push(clean)}}}}

const t0=Date.now();const sitemaps=await readSitemaps();await crawl();
for(const [to,from] of inbound){const p=pages.get(to);if(p&&(p.status>=400||p.status===0))broken.push({url:to,status:p.status,linkedFrom:[...from].slice(0,5)})}
const html=[...pages].filter(([,p])=>p.status===200&&p.title!==undefined);
const indexable=html.filter(([,p])=>!/noindex/i.test(p.robots+p.robotsHeader));
const dup=key=>{const m=new Map();for(const [u,p] of indexable){const v=(p[key]||'').toLowerCase();if(!v)continue;if(!m.has(v))m.set(v,[]);m.get(v).push(u)}return [...m].filter(([,u])=>u.length>1).map(([v,u])=>({value:v,urls:u}))};
const canonicalOf=u=>{const c=pages.get(u)?.canonical;return c?local(c):null};
const report={base,crawled:pages.size,seconds:Math.round((Date.now()-t0)/1000),sitemaps,
  sitemapUrls:sitemapUrls.size,
  brokenLinks:broken,
  sitemapNon200:[...sitemapUrls].filter(u=>pages.get(u)&&pages.get(u).status!==200).map(u=>({url:u,status:pages.get(u).status})),
  sitemapNoindex:[...sitemapUrls].filter(u=>/noindex/i.test((pages.get(u)?.robots||'')+(pages.get(u)?.robotsHeader||''))),
  sitemapNonCanonical:[...sitemapUrls].filter(u=>{const c=canonicalOf(u);return pages.get(u)?.status===200&&c&&c!==u}),
  orphans:[...sitemapUrls].filter(u=>u!=='/'&&!(inbound.get(u)?.size)),
  missingTitle:indexable.filter(([,p])=>!p.title).map(([u])=>u),
  missingDescription:indexable.filter(([,p])=>!p.description).map(([u])=>u),
  missingCanonical:indexable.filter(([,p])=>!p.canonical).map(([u])=>u),
  h1Problems:indexable.filter(([,p])=>p.h1!==1).map(([u,p])=>({url:u,h1:p.h1})),
  missingStructuredData:indexable.filter(([,p])=>!p.jsonld).map(([u])=>u),
  imagesWithoutAlt:indexable.filter(([,p])=>p.imgNoAlt).map(([u,p])=>({url:u,count:p.imgNoAlt})),
  duplicateTitles:dup('title'),duplicateDescriptions:dup('description'),
  indexableNotInSitemap:indexable.map(([u])=>u).filter(u=>!sitemapUrls.has(u)&&!/\/page\/\d+\/$/.test(u)&&canonicalOf(u)===u)};
const issues=['brokenLinks','sitemapNon200','sitemapNoindex','sitemapNonCanonical','orphans','missingTitle','missingDescription','missingCanonical','h1Problems','missingStructuredData','imagesWithoutAlt','duplicateTitles','duplicateDescriptions','indexableNotInSitemap'];
console.log(`SEO audit of ${base}: crawled ${report.crawled} URLs in ${report.seconds}s, ${report.sitemapUrls} URLs in sitemaps`);
for(const k of issues){const v=report[k];console.log(`${v.length?'✗':'✓'} ${k}: ${v.length}`);for(const x of v.slice(0,8))console.log('   ',typeof x==='string'?x:JSON.stringify(x))}
if(jsonOut){const {writeFileSync}=await import('node:fs');writeFileSync(jsonOut,JSON.stringify(report,null,2))}
process.exitCode=report.brokenLinks.length||report.sitemapNon200.length||report.sitemapNoindex.length?1:0;
