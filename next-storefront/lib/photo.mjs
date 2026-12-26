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
