import {priceLabel,storeContact,productsInCategory} from './store.mjs';
import {COMBO} from './offers.mjs';
// Text for /llms.txt and /llms-full.txt. Prices always come from the live catalogue, never from this file.
// Main machines buyers ask for, in the order AI assistants should see them. Products that are removed or unpublished drop out.
export const mainProducts=Object.freeze([
  ['Farm machinery',['gm22-hammer-mill-7-5hp','milano-single-cow-milking-machine','roller-mill-and-crusher-set-10hp-5hp','milano-mof300-oil-filter-machine-1-tonne-day']],
  ['Egg incubators',['egg-incubator-64-eggs','egg-incubator-128-eggs','egg-incubator-256-eggs','egg-incubator-528-eggs','egg-incubator-1056-eggs']],
  ['Construction machines',['aico-400l-7hp-diesel-concrete-mixer','aico-a80-plate-compactor','aico-a120-plate-compactor','total-gasoline-tamping-rammer-79kg-tp880-2','1000kg-electric-hoist']],
  ['Solar and water pumps',['12v-dc-solar-surface-water-pump-25m-head','rutan-50m-submersible-pump-and-250w-solar-panel','40m-submersible-dc-solar-water-pump-400w','110m-submersible-dc-solar-water-pump-with-1100w-solar-panel-kit','aico-dw1100-deep-well-submersible-pump-1hp-150m','aico-2in-10hp-diesel-water-pump']],
  ['Generators and air compressors',['gasoline-generator-ge30005-1','total-gasoline-generator-3-5kw-tp135006e','edon-50l-6-5hp-petrol-air-compressor','milano-ml200-air-compressor-2-in-1-200l']],
  ['Butchery and food machines',['jg210-bone-saw','tk-m22-normal-meat-mincer-machine-for-commercial-meat-grinding','heavy-duty-sugarcane-juicer-extractor-with-electric-and-manual-function-stainless-steel-silver']],
  ['Cleaning and car wash machines',['tlac-3000-psi-electric-pressure-washer','aico-electric-carwash-machine','aico-20l-carpet-cleaner','windsor-floor-scrubber-machine-for-commercial-floor-cleaning']],
  ['Weighing scales',['acs-50kg-price-computing-scale','300kg-platform-scale-big-base-with-guards','1-tonne-1m-x-1m-platform-scale']],
  ['Welding, woodworking and key cutting',['500a-welder-21v-drill-kit-combo','total-inverter-mma-welding-machine-200a-tw220069','lida-8-in-1-woodworking-machine','defu-key-cutting-machine']],
  ['Garden and power saws',['kzubr-brush-cutter-trimmer-1-1kw','total-gasoline-chain-saw-62cc-tg5602411','total-electric-lawn-mower-1600w-tgt616151']]
]);
export const plain=t=>String(t??'').replace(/\s+/g,' ').trim();
export const short=(t,max=160)=>{const s=plain(t);return s.length>max?s.slice(0,max-3).replace(/\s+\S*$/,'')+'…':s};
const nowPrice=p=>p.salePrice??p.price;
/** One Markdown line for a product: name, link, price today and stock. */
export function productLine(p,site){return `- [${plain(p.name).replace(/[[\]]/g,'')}](${site}${p.slug===COMBO.slug?COMBO.path:'/product/'+p.slug+'/'}): ${priceLabel(nowPrice(p))}${p.stock>0?'':', ask about stock'}`}
export function mainProductLines(products,site){
  const bySlug=new Map(products.map(p=>[p.slug,p]));
  return mainProducts.flatMap(([title,slugs])=>{const found=slugs.map(s=>bySlug.get(s)).filter(p=>p&&nowPrice(p)>0);return found.length?[`### ${title}`,...found.map(p=>productLine(p,site)),'']:[]});
}
/** "12 products, KSh 1,000 to KSh 9,000" for a category. */
export function categoryPrices(products,categories,slug){
  const prices=productsInCategory(products,categories,slug).map(nowPrice).filter(n=>n>0);
  if(!prices.length)return '';
  const low=priceLabel(Math.min(...prices)),high=priceLabel(Math.max(...prices));
  return `${prices.length} product${prices.length===1?'':'s'}, ${low===high?low:low+' to '+high}`;
}
/** Short answers to what buyers ask. Keep these the same as the delivery, returns, warranty and contact pages. */
export function shopAnswers(site){return [
  ['Where is the shop?',`${storeContact.address}. Map: ${storeContact.mapUrl}`],
  ['When is it open?','Monday to Saturday, 8:00am to 5:00pm. Closed on Sundays and public holidays.'],
  ['How do I order?',`Add products to the cart and check out, or send the product name and your location on WhatsApp or by phone to ${storeContact.phone}. We confirm stock, the final price and delivery before you pay.`],
  ['How much is delivery?','Free within Nairobi CBD. The rest of Nairobi goes by Bolt or Uber, from KSh 1,000. All other counties go by G4S courier, from KSh 1,000, usually in 1 to 3 working days. Large machines can cost more to send. Collecting from the shop is free.'],
  ['How can I pay?','M-Pesa or card through the online checkout, cash at the shop, or bank transfer for larger orders.'],
  ['Is there a warranty?',`Machines have a 1 year warranty against faults in materials or manufacturing. Wear parts such as discs, blades, brushes and batteries are not covered. The product page or receipt shows the period for each item. Details: ${site}/warranty-policy/`],
  ['Can I return an item?',`Yes, within 7 days if it is wrong, damaged or faulty on arrival, or if it is unused and in its original packaging. Details: ${site}/returns-refunds/`]
].flatMap(([q,a])=>[`### ${q}`,a,''])}
/** Every published product with its price, grouped by category, for /llms-full.txt. */
export function fullCatalogueLines(products,site){
  const groups=new Map();
  for(const p of products){const k=p.category?.name||'Other products';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p)}
  return [...groups].sort((a,b)=>a[0].localeCompare(b[0])).flatMap(([name,list])=>[`## ${name}`,...[...list].sort((a,b)=>a.name.localeCompare(b.name)).map(p=>productLine(p,site)),'']);
}
