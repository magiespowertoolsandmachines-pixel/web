// Live storefront catalogue, read from Supabase with the public publishable key only.
// Row-level security limits anonymous reads to published products and public categories.
import {approvedImage} from './public-preview.mjs';
import {projectUrl,projectPublishableKey} from './browser-config.mjs';
import {cleaningRecords} from './cleaning-catalogue.mjs';

// Owner-confirmed contact details and service promises (December 2026).
export const storeContact=Object.freeze({
  phone:'+254 728 901605',phoneHref:'tel:+254728901605',
  whatsapp:'+254 728 901605',whatsappNumber:'254728901605',
  address:'Shop 1, Spiral Heights Towers Guest House, River Road, Nairobi, Kenya',mapUrl:'https://maps.app.goo.gl/B4vD6HB29evFLz2x5',hours:'Mon to Sat, 8am to 5pm',
  email:'magiespowertoolsandmachines@gmail.com',emailHref:'mailto:magiespowertoolsandmachines@gmail.com'
});
export const storePromises=Object.freeze([
  {title:'Free CBD delivery',text:'Free in Nairobi CBD, G4S to every county',icon:'truck'},
  {title:'Pay with M-Pesa',text:'Fast, simple mobile payment',icon:'phone'},
  {title:'Warranty support',text:'On items that come with a brand or supplier warranty',icon:'shield'},
  {title:'WhatsApp support',text:'Chat with us before you buy',icon:'chat'}
]);
export function whatsappLink(message='Hello Magies, I would like to make an enquiry.'){return 'https://wa.me/'+storeContact.whatsappNumber+'?text='+encodeURIComponent(message)}
export function productWhatsappLink(product){return whatsappLink('Hello Magies, I would like to order: '+product.name+' ('+priceLabel(product.salePrice??product.price)+').')}
export function priceLabel(amount){return Number(amount)>0?'KSh '+Number(amount).toLocaleString('en-KE',{maximumFractionDigits:0}):'Call for price'}

const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function brandSlug(name){return String(name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
export function storeEnv(env=process.env){
  const url=env.SUPABASE_URL||projectUrl,key=env.SUPABASE_PUBLISHABLE_KEY||projectPublishableKey;
  if(url!==projectUrl||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return null;
  return {url,key};
}
async function read(table,params,env,request){
  const cfg=storeEnv(env);if(!cfg)throw Error('Store data service not configured');
  const target=new URL('/rest/v1/'+table,cfg.url);
  for(const [k,v] of Object.entries(params))target.searchParams.set(k,v);
  const response=await request(target,{headers:{apikey:cfg.key,Accept:'application/json'},next:{revalidate:60}});
  if(!response.ok)throw Error('Store data unavailable');
  const rows=await response.json();if(!Array.isArray(rows))throw Error('Invalid store response');return rows;
}
function lines(text){return String(text??'').split(/\r?\n|•/).map(x=>x.replace(/^[-*\s]+/,'').trim()).filter(Boolean)}
export function toProduct(row){
  if(!row||row.published!==true||row.is_demo===true||!slugPattern.test(String(row.slug))||typeof row.name!=='string')return null;
  const price=Number(row.price);if(!Number.isFinite(price)||price<0)return null;
  const sale=row.sale_price==null?null:Number(row.sale_price);
  const salePrice=Number.isFinite(sale)&&sale>0&&sale<price?sale:null;
  const images=[row.image_url,...(Array.isArray(row.gallery)?row.gallery:[])].map(approvedImage).filter(Boolean);
  const category=row.category&&slugPattern.test(String(row.category.slug))?{name:String(row.category.name),slug:String(row.category.slug)}:null;
  return {slug:row.slug,name:row.name.trim(),price,salePrice,percent:salePrice?Math.round((1-salePrice/price)*100):null,
    stock:Number(row.stock)||0,image:images[0]||null,images,imageAlt:String(row.image_alt||row.name),
    shortDescription:String(row.short_description||''),description:String(row.description||''),
    features:lines(row.features).slice(0,6),brand:row.brand?.name?String(row.brand.name):'',brandSlug:row.brand?.name?(slugPattern.test(String(row.brand.slug??''))?String(row.brand.slug):brandSlug(String(row.brand.name))):'',category,
    featured:row.featured===true,bestSeller:row.verified_best_seller===true,newArrival:row.new_arrival===true,promoLabel:typeof row.promo_label==='string'?row.promo_label.trim().slice(0,24):'',createdAt:String(row.created_at||''),updatedAt:String(row.updated_at||row.created_at||''),noindex:row.noindex===true,canonicalUrl:String(row.canonical_url||''),sku:String(row.sku||row.model_number||''),mpn:String(row.mpn||row.model_number||''),gtin:String(row.gtin||''),family:String(row.product_family||'').trim(),variantLabel:String(row.variant_label||'').trim(),
    warranty:String(row.warranty_text||''),delivery:String(row.delivery_text||''),
    metaTitle:String(row.meta_title||''),metaDescription:String(row.meta_description||''),
    specs:row.specifications&&typeof row.specifications==='object'&&!Array.isArray(row.specifications)?Object.entries(row.specifications).filter(([k,v])=>typeof v==='string'&&k&&v).slice(0,30):[],
    applications:lines(row.applications).slice(0,12),
    faqs:[]};
}
// Used only if Supabase cannot be reached, so the storefront never renders empty.
export function fallbackProducts(){return cleaningRecords.map(r=>({slug:r.slug,name:r.name,price:r.price,salePrice:null,percent:null,stock:0,image:null,images:[],imageAlt:r.name,shortDescription:r.capacity+' litre wet and dry vacuum cleaner',description:'',features:['Wet and dry cleaning',r.capacity+' litre tank','EDON brand'],brand:'EDON',category:{name:'Vacuum Cleaners',slug:'vacuum-cleaners'},featured:false,bestSeller:false,newArrival:false,promoLabel:'',createdAt:'',updatedAt:'',noindex:false,canonicalUrl:'',sku:'',mpn:'',gtin:'',family:'',variantLabel:'',brandSlug:'edon',warranty:'',delivery:'',metaTitle:'',metaDescription:'',specs:[],applications:[],faqs:[]}))}
const listColumns='slug,name,price,sale_price,stock,image_url,image_alt,gallery,short_description,features,featured,verified_best_seller,new_arrival,promo_label,created_at,updated_at,noindex,canonical_url,sku,model_number,product_family,variant_label,published,is_demo,category:categories(name,slug),brand:brands(name,slug)';
const productColumns=listColumns+',description,warranty_text,delivery_text,meta_title,meta_description,specifications,applications,mpn,gtin';
// Every page needs these lists, so one copy of each is shared for a minute. Pages that open at the same moment wait for
// the same download: without this, ten pages at once built ten copies and the server ran out of memory.
const shared=new Map();
function shareForAMinute(name,load){
  const entry=shared.get(name)??{rows:null,at:0,pending:null};shared.set(name,entry);
  if(entry.rows&&Date.now()-entry.at<60000)return Promise.resolve(entry.rows);
  return entry.pending??=load().then(rows=>{entry.rows=Object.freeze(rows);entry.at=Date.now();return entry.rows},e=>{if(entry.rows)return entry.rows;throw e}).finally(()=>{entry.pending=null});
}
const isShared=(env,request)=>env===process.env&&request===fetch;
// Catalogue listings use light columns; a single product page loads its full record.
export async function loadProducts(env=process.env,request=fetch){
  const load=async()=>(await read('products',{select:listColumns,published:'eq.true',is_demo:'eq.false',order:'created_at.desc',limit:'1000'},env,request)).map(toProduct).filter(Boolean);
  try{return await (isShared(env,request)?shareForAMinute('products',load):load())}
  catch{return fallbackProducts()}
}
/** The few products a home page row shows, with only what a product card needs. */
export function cardRows(products,limit=16){return products.slice(0,limit).map(p=>({...p,images:[],features:[],shortDescription:'',description:''}))}
/** The five offers in the home page slider: products with a photo first. */
export function heroProducts(products){return [...products.filter(p=>p.image),...products.filter(p=>!p.image)].slice(0,5).map(p=>({...p,images:[],shortDescription:'',description:''}))}
export async function loadProduct(slug,env=process.env,request=fetch){
  if(!slugPattern.test(String(slug)))return null;
  try{const rows=await read('products',{select:productColumns,slug:'eq.'+slug,published:'eq.true',is_demo:'eq.false',limit:'1'},env,request);return rows.map(toProduct).filter(Boolean)[0]||null}
  catch{return fallbackProducts().find(p=>p.slug===slug)||null}
}
// Google Merchant feed: every published product with its full record and database id (a stable feed id under 50 characters).
export async function loadFeedProducts(env=process.env,request=fetch){
  const rows=await read('products',{select:productColumns+',id',published:'eq.true',is_demo:'eq.false',order:'created_at.desc',limit:'5000'},env,request);
  return rows.map(r=>{const p=toProduct(r);return p&&typeof r.id==='string'?{...p,id:r.id}:null}).filter(Boolean);
}
export function toCategory(row){return row&&slugPattern.test(String(row.slug))&&typeof row.name==='string'?{id:String(row.id),name:row.name,slug:row.slug,parentId:row.parent_id?String(row.parent_id):null,description:String(row.description||''),nav:row.show_in_navigation!==false,noindex:row.noindex===true,metaTitle:String(row.meta_title||''),metaDescription:String(row.meta_description||''),updatedAt:String(row.updated_at||row.created_at||'')}:null}
export async function loadCategories(env=process.env,request=fetch){
  const load=async()=>(await read('categories',{select:'id,name,slug,parent_id,description,show_in_navigation,noindex,meta_title,meta_description,updated_at,created_at',order:'name.asc',limit:'300'},env,request)).map(toCategory).filter(Boolean);
  try{return await (isShared(env,request)?shareForAMinute('categories',load):load())}
  catch{const {publicCategories}=await import('./public-categories.mjs');return publicCategories.map((c,i)=>({id:String(i),name:c.name,slug:c.slug,parentId:null,description:c.description,nav:true,noindex:false,metaTitle:'',metaDescription:'',updatedAt:''}))}
}
// Top-level navigation categories with their children, hiding internal buckets.
export function categoryTree(categories){
  const hidden=new Set(['uncategorized','generic','total']);
  const visible=categories.filter(c=>c.nav&&!hidden.has(c.slug));
  return visible.filter(c=>!c.parentId).map(c=>({...c,children:visible.filter(x=>x.parentId===c.id)}));
}
export function productsInCategory(products,categories,slug){
  const root=categories.find(c=>c.slug===slug);if(!root)return [];
  const ids=new Set([root.slug,...categories.filter(c=>c.parentId===root.id).map(c=>c.slug)]);
  return products.filter(p=>p.category&&ids.has(p.category.slug));
}
// Featured / best sellers fall back to the newest products until staff flag some.
export function homeTabs(products){
  const featured=products.filter(p=>p.featured),best=products.filter(p=>p.bestSeller);
  const fresh=products.filter(p=>p.newArrival);
  return [{label:'Featured',rows:featured.length?featured:products},{label:'Best sellers',rows:best.length?best:products},{label:'New arrivals',rows:fresh.length?fresh:newArrivals(products,12)}];
}

// Merchandising lists for the main menu.
export function hotDeals(products){return products.filter(p=>p.percent&&p.percent>=20).sort((a,b)=>b.percent-a.percent)}
export function todaysDeals(products){return products.filter(p=>p.salePrice!=null).sort((a,b)=>(b.price-(b.salePrice??b.price))-(a.price-(a.salePrice??a.price)))}
// Admin-picked new arrivals first, then the most recently added products.
export function newArrivals(products,limit=60){return [...products].sort((a,b)=>(Number(b.newArrival)-Number(a.newArrival))||String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,limit)}
export function brandList(products){const m=new Map();for(const p of products){if(!p.brand)continue;const k=p.brandSlug;const e=m.get(k)||{name:p.brand,slug:k,count:0,image:null};e.count++;if(!e.image&&p.image)e.image=p.image;m.set(k,e)}return [...m.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name))}
// Brand records (descriptions, SEO fields): brand pages themselves are driven by products.
export function toBrand(row){return row&&typeof row.name==='string'&&slugPattern.test(String(row.slug??''))?{name:row.name,slug:String(row.slug),description:String(row.description||''),metaTitle:String(row.meta_title||''),metaDescription:String(row.meta_description||''),noindex:row.noindex===true,image:approvedImage(row.image_url)||null,updatedAt:String(row.updated_at||row.created_at||'')}:null}
export async function loadBrands(env=process.env,request=fetch){
  const load=async()=>(await read('brands',{select:'name,slug,description,meta_title,meta_description,noindex,image_url,updated_at,created_at',order:'name.asc',limit:'300'},env,request)).map(toBrand).filter(Boolean);
  try{return await (isShared(env,request)?shareForAMinute('brands',load):load())}catch{return []}
}
// Enabled 301 redirects managed in the admin and created automatically when a slug changes.
export async function findRedirect(path,env=process.env,request=fetch){if(typeof path!=='string'||!/^\/[a-z0-9\/-]*$/.test(path))return null;try{const rows=await read('seo_redirects',{select:'destination_path',source_path:'eq.'+path,enabled:'eq.true',limit:'1'},env,request);const d=rows[0]?.destination_path;return typeof d==='string'&&d.startsWith('/')&&!d.startsWith('//')&&d!==path?d:null}catch{return null}}
// Other models in the same product family (each keeps its own URL).
export function familyMembers(products,product){const f=product.family.toLowerCase();return f?products.filter(p=>p.family.toLowerCase()===f):[]}
