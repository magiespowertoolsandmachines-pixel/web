import {sitemapIndex} from '../../lib/sitemaps.mjs';
export const dynamic='force-dynamic';
export async function GET(){try{return new Response(await sitemapIndex(),{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=60, s-maxage=60'}})}catch{return new Response('Sitemap temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store','Retry-After':'60'}})}}
