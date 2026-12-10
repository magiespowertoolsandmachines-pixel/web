// Google Merchant Center product feed (RSS 2.0 with the g: namespace).
// Spec: https://support.google.com/merchants/answer/7052112
// The feed is built from the live catalogue on every fetch, so products added,
// repriced or unpublished in the admin reach Google on its next scheduled fetch.

const xmlChars=/[^\x09\x0A\x0D\x20-퟿-�]/g;
export function esc(value){
  return String(value??'').replace(xmlChars,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
}

// Product descriptions are stored as light Markdown; Google wants plain text.
export function plainText(markdown){
  return String(markdown??'')
    .replace(/!\[[^\]]*\]\([^)]*\)/g,'')
    .replace(/^[ \t]*\|?[ \t]*:?-{3,}.*$/gm,'')
    .replace(/^[ \t]*\|(.*)\|[ \t]*$/gm,(_,r)=>r.split(/(?<!\\)\|/).map(c=>c.trim()).filter(Boolean).join(', '))
    .replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
    .replace(/^#{1,6}\s*(.+?)\s*$/gm,(_,h)=>/[?:.!]$/.test(h)?h:h+':')
    .replace(/^\s*[-*•]\s+/gm,'• ')
    .replace(/[*_`>]/g,'')
    .split(/\r?\n/).map(l=>l.trim())
    // Google treats phone numbers and ordering instructions in descriptions as promotional text.
    .filter(l=>l&&!/^[•:]\s*$/.test(l)&&!/(?:\+?254|\b0)[17]\d{2}\s?\d{3}\s?\d{3}|whatsapp|wa\.me/i.test(l))
    .filter((l,i,a)=>!(/[?:]$/.test(l)&&(i===a.length-1||/[?:]$/.test(a[i+1]))))
    .join('\n')
    .replace(/[–—]/g,', ')
    .trim();
}

export function clip(text,max){
  const t=String(text??'').trim();
  if(t.length<=max)return t;
  return t.slice(0,max-1).replace(/\s+\S*$/,'').replace(/[\s,;:.]+$/,'')+'…';
}

export function money(amount){return Number(amount).toFixed(2)+' KES'}

function categoryPath(product,categories){
  if(!product.category)return '';
  const bySlug=new Map(categories.map(c=>[c.slug,c])),byId=new Map(categories.map(c=>[c.id,c]));
  const names=[];let c=bySlug.get(product.category.slug),guard=0;
  if(!c)return product.category.name;
  while(c&&guard++<6){names.unshift(c.name);c=c.parentId?byId.get(c.parentId):null}
  return names.join(' > ');
}

// Reasons a product is left out, so the admin can see why (also used by tests).
export function feedSkipReason(p){
  if(!p.id)return 'no id';
  if(p.noindex)return 'hidden from search';
  if(p.canonicalUrl&&!p.canonicalUrl.includes('/product/'+p.slug))return 'canonical points elsewhere';
  if(!(p.price>0))return 'no price';
  if(!p.image)return 'no image';
  return null;
}

// Delivery: free in Nairobi CBD, otherwise Bolt/Uber or G4S from KSh 1,000 paid by the customer.
// Google needs one price for the country and must never show less than the customer pays, so the
// feed states the lowest paid delivery fee (owner-confirmed, December 2026).
export const SHIPPING={country:'KE',service:'Bolt, Uber or G4S courier',price:1000};
export function feedItem(p,{site,categories=[]}){
  const link=site+'/product/'+p.slug+'/';
  const title=clip(p.name,150);
  const description=clip(plainText(p.description)||p.shortDescription||p.name,5000);
  const extra=p.images.filter(src=>src!==p.image).slice(0,10);
  const mpn=(p.mpn||'').trim();
  const gtin=/^\d{8}$|^\d{12,14}$/.test(p.gtin)?p.gtin:'';
  const type=categoryPath(p,categories);
  const tags=[
    ['g:id',p.id],
    ['g:title',title],
    ['g:description',description],
    ['g:link',link],
    ['g:image_link',p.image],
    ...extra.map(src=>['g:additional_image_link',src]),
    ['g:availability',p.stock>0?'in_stock':'out_of_stock'],
    ['g:price',money(p.price)],
    ...(p.salePrice?[['g:sale_price',money(p.salePrice)]]:[]),
    ['g:condition','new'],
    ...(p.brand?[['g:brand',p.brand]]:[]),
    ...(gtin?[['g:gtin',gtin]]:[]),
    ...(mpn?[['g:mpn',clip(mpn,70)]]:[]),
    // No identifier_exists: missing GTIN/MPN here means the shop does not hold them, not that the
    // manufacturer never assigned any, so the attribute is left out (owner instruction, Dec 2026).
    ...(type?[['g:product_type',clip(type,750)]]:[]),
    ...(p.bestSeller?[['g:custom_label_0','bestseller']]:[]),
    ...(p.salePrice?[['g:custom_label_1','on sale']]:[]),
    ...(p.newArrival?[['g:custom_label_2','new arrival']]:[]),
  ];
  const shipping=`  <g:shipping>\n    <g:country>${SHIPPING.country}</g:country>\n    <g:service>${esc(SHIPPING.service)}</g:service>\n    <g:price>${money(SHIPPING.price)}</g:price>\n  </g:shipping>`;
  return '<item>\n'+tags.map(([k,v])=>`  <${k}>${esc(v)}</${k}>`).join('\n')+'\n'+shipping+'\n</item>';
}

export function buildMerchantFeed(products,{site,title,categories=[]}){
  const included=products.filter(p=>!feedSkipReason(p));
  const items=included.map(p=>feedItem(p,{site,categories}));
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n<channel>\n'
    +`<title>${esc(title)}</title>\n<link>${esc(site+'/')}</link>\n<description>${esc(title+' product feed for Google Merchant Center')}</description>\n`
    +items.join('\n')+'\n</channel>\n</rss>\n';
  return {xml,count:included.length,skipped:products.length-included.length};
}
