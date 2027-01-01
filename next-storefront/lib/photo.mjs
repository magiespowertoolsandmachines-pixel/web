// Shop-facing product photos carry the Magies logo (added by app/photos). Safe to import in client components.
// Google must keep getting the clean originals: Merchant Center rejects photos with an added store logo, so the
// product feed, structured data, share image and image sitemap use the stored URL and never this helper.
const BUCKET='/storage/v1/object/public/product-images/';
const HOST='https://uqnwusplfgrziuhmvjwi.supabase.co';
// Raise the version whenever the logo or its style changes, so browsers and caches fetch new copies.
export const PHOTO_VERSION='v2';
const SAFE=/^[a-zA-Z0-9_/-]+\.(?:png|jpe?g|webp)$/i;
export function brandedPhoto(src){
  if(typeof src!=='string'||!src.startsWith(HOST+BUCKET))return src;
  const path=src.slice((HOST+BUCKET).length);
  return SAFE.test(path)?'/photos/'+PHOTO_VERSION+'/'+path+'.webp':src;
}
/** Path segments after /photos/ back to the stored original, or null when they are not a product photo. */
export function originalPhoto(segments){
  const [version,...rest]=Array.isArray(segments)?segments:[];const joined=rest.join('/');
  if(version!==PHOTO_VERSION||!joined.endsWith('.webp'))return null;
  const path=joined.slice(0,-5);
  return SAFE.test(path)&&!path.includes('//')?HOST+BUCKET+path:null;
}
// Ready-made sizes for the shop pages. The size is in the address and it ends in .webp, so the network near the visitor
// keeps a copy. Addresses like /_next/image/?url= are never kept there and every visitor had to wait for our server.
export const PHOTO_WIDTHS=Object.freeze([160,240,320,400,640,828,1200]);
const LOCAL=/^\/((?:brand|catalogue)\/[a-zA-Z0-9_/-]+\.(?:png|jpe?g|webp))$/i;
export const canSize=src=>typeof src==='string'&&(src.startsWith('/photos/'+PHOTO_VERSION+'/')||LOCAL.test(src));
/** next/image loader: /photos/v2/a.jpg.webp at 640 becomes /photos/v2-640/a.jpg.webp, and /brand/logo.webp becomes /photos/f-640/brand/logo.webp.webp */
export function photoLoader({src,width}){
  const own='/photos/'+PHOTO_VERSION+'/';
  return src.startsWith(own)?'/photos/'+PHOTO_VERSION+'-'+width+'/'+src.slice(own.length):'/photos/f-'+width+src+'.webp';
}
/** What an address after /photos/ asks for: {width, remote} or {width, file}; width 0 is the full photo. Null when it is not allowed. */
export function photoRequest(segments){
  const [first,...rest]=Array.isArray(segments)?segments:[];const m=/^(v\d+|f)(?:-(\d+))?$/.exec(first||'');if(!m)return null;
  const width=m[2]?Number(m[2]):0;if(m[2]&&!PHOTO_WIDTHS.includes(width))return null;
  if(m[1]!=='f'){const remote=originalPhoto([m[1],...rest]);return remote&&{width,remote}}
  const joined='/'+rest.join('/');if(!width||!joined.endsWith('.webp'))return null;
  const file=LOCAL.exec(joined.slice(0,-5))?.[1];return file&&!file.includes('//')?{width,file}:null;
}
