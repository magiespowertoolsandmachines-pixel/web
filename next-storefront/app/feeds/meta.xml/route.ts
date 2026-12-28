import {SITE,BUSINESS} from '../../../lib/seo.mjs';
import {loadFeedProducts,loadCategories} from '../../../lib/store.mjs';
import {buildMetaFeed} from '../../../lib/meta-feed.mjs';
// Meta Commerce Manager fetches this URL on a schedule. It is rebuilt from the live
// catalogue (product data cached for a minute), so new products appear without any manual step.
export const dynamic='force-dynamic';
export async function GET(){
  try{
    const [products,categories]=await Promise.all([loadFeedProducts(),loadCategories()]);
    if(!products.length)throw Error('empty catalogue');
    const {xml,count}=buildMetaFeed(products,{site:SITE,title:BUSINESS.name,categories});
    return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600','X-Robots-Tag':'noindex','X-Feed-Items':String(count)}});
  }catch(e){console.error('meta feed failed',e);
    // A temporary error must not hand Meta an empty feed, which would remove every listing.
    return new Response('Feed temporarily unavailable',{status:503,headers:{'Retry-After':'600','Cache-Control':'no-store'}});
  }
}
