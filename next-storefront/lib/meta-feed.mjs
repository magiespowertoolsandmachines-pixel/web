// Meta (Facebook and Instagram) catalogue feed. Same product selection and text as the Google feed, but:
// - g:id is the SKU, matching the catalogue CSV first uploaded to Meta, so products are updated and not duplicated.
// - Meta accepts only JPEG and PNG photos. Stored WebP photos go through the site's image optimiser, which sends JPEG.
// - every item has a brand, and no flat delivery fee is stated because delivery is free in Nairobi CBD.
import {buildMerchantFeed} from './merchant-feed.mjs';

const usableSku=value=>typeof value==='string'&&/^[^\s\x00-\x1f\x7f-\x9f]{1,100}$/.test(value);

export function metaPhoto(src,site){
  if(!src||!/\.webp(?:\?|$)/i.test(src))return src;
  return site+'/_next/image/?url='+encodeURIComponent(src)+'&w=1080&q=75';
}

export function metaProduct(p,site){
  return {...p,id:usableSku(p.sku)?p.sku:p.id,brand:p.brand||'Magies',image:metaPhoto(p.image,site),images:(p.images||[]).map(src=>metaPhoto(src,site))};
}

export function buildMetaFeed(products,{site,title,categories=[]}){
  const seen=new Set();
  const unique=products.map(p=>metaProduct(p,site)).filter(p=>{const id=String(p.id).toLowerCase();if(seen.has(id))return false;seen.add(id);return true});
  const feed=buildMerchantFeed(unique,{site,title,categories});
  const xml=feed.xml
    .replace(/\n {2}<g:shipping>[\s\S]*?<\/g:shipping>/g,'')
    .replace(/<g:availability>in_stock</g,'<g:availability>in stock<')
    .replace(/<g:availability>out_of_stock</g,'<g:availability>out of stock<')
    .replace('product feed for Google Merchant Center','product feed for Meta');
  return {...feed,xml};
}
