// Central SEO settings: canonical host, indexing switch and structured-data helpers.
// SITE_URL can override the host; SEO_NOINDEX=1 turns the whole site into noindex (for a staging copy).
export const SITE=String(process.env.SITE_URL||'https://www.magiespowertoolsandmachines.co.ke').replace(/\/+$/,'');
export const INDEXABLE=process.env.SEO_NOINDEX!=='1';
export const BUSINESS=Object.freeze({
  name:'Magies Power Tools & Machines',
  legalName:"Magie's Powertools and Machines",
  phone:'+254728901605',whatsapp:'+254728901605',
  email:process.env.BUSINESS_EMAIL||'magiespowertoolsandmachines@gmail.com',
  street:'Shop 1, Spiral Heights Towers Guest House, River Road',city:'Nairobi',country:'KE',
  logo:'/brand/magies-logo.png'
});
export function abs(path='/'){return /^https?:\/\//i.test(path)?path:SITE+(path.startsWith('/')?path:'/'+path)}
/** Robots meta for a page: global switch first, then the page's own noindex. */
export function robotsFor(noindex=false){return INDEXABLE&&!noindex?{index:true,follow:true,googleBot:{index:true,follow:true,'max-image-preview':'large','max-snippet':-1}}:{index:false,follow:true}}
/** Trim text to a meta-description length on a word boundary. */
export function clip(text,max=160){const t=String(text??'').replace(/^[ \t]*\|?[ \t]*:?-{3,}.*$/gm,'').replace(/\s*\|\s*/g,' ').replace(/[#*_`>\[\]]/g,'').replace(/\s+/g,' ').trim();if(t.length<=max)return t;const cut=t.slice(0,max-1);return cut.replace(/\s+\S*$/,'')+'…'}
export function breadcrumbLd(items){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,...(path?{item:abs(path)}:{})}))}}
export function organizationLd(){return {'@context':'https://schema.org','@type':'HardwareStore','@id':abs('/#organization'),name:BUSINESS.name,legalName:BUSINESS.legalName,url:abs('/'),logo:abs(BUSINESS.logo),image:abs(BUSINESS.logo),telephone:BUSINESS.phone,...(BUSINESS.email?{email:BUSINESS.email}:{}),priceRange:'KSh',openingHoursSpecification:[{'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],opens:'08:00',closes:'17:00'}],currenciesAccepted:'KES',paymentAccepted:'M-Pesa, Card, Cash, Bank transfer',address:{'@type':'PostalAddress',streetAddress:BUSINESS.street,addressLocality:BUSINESS.city,addressCountry:BUSINESS.country},areaServed:{'@type':'Country',name:'Kenya'},contactPoint:[{'@type':'ContactPoint',telephone:BUSINESS.phone,contactType:'sales',areaServed:'KE',availableLanguage:['en','sw']},{'@type':'ContactPoint',telephone:BUSINESS.whatsapp,contactType:'customer service',areaServed:'KE',availableLanguage:['en','sw']}],geo:{'@type':'GeoCoordinates',latitude:-1.2825141,longitude:36.827503},hasMap:'https://maps.app.goo.gl/B4vD6HB29evFLz2x5',sameAs:['https://maps.app.goo.gl/B4vD6HB29evFLz2x5','https://wa.me/254728901605']}}
export function websiteLd(){return {'@context':'https://schema.org','@type':'WebSite','@id':abs('/#website'),name:BUSINESS.name,url:abs('/'),publisher:{'@id':abs('/#organization')},inLanguage:'en-KE',potentialAction:{'@type':'SearchAction',target:{'@type':'EntryPoint',urlTemplate:abs('/search/')+'?q={search_term_string}'},'query-input':'required name=search_term_string'}}}
export function itemListLd(name,path,products){return {'@context':'https://schema.org','@type':'CollectionPage',name,url:abs(path),isPartOf:{'@id':abs('/#website')},mainEntity:{'@type':'ItemList',numberOfItems:products.length,itemListElement:products.slice(0,24).map((p,i)=>({'@type':'ListItem',position:i+1,url:abs('/product/'+p.slug+'/'),name:p.name}))}}}
export function ldJson(data){return {__html:JSON.stringify(data).replace(/</g,'\\u003c')}}
