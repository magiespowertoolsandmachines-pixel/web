import {SITE,BUSINESS} from '../../lib/seo.mjs';import {loadCategories,loadProducts,loadBrands,categoryTree,productsInCategory} from '../../lib/store.mjs';import {indexableBrands} from '../../lib/sitemaps.mjs';import {loadAllPages,routeFor} from '../../lib/content.mjs';import {priceLists,totalList} from '../../lib/price-lists.mjs';import {short,mainProductLines,categoryPrices,shopAnswers} from '../../lib/ai-guide.mjs';
// llms.txt (llmstxt.org): a plain-Markdown guide to the site for AI assistants and answer engines.
export const revalidate=600;
export async function GET(){
  const [cats,products,brands,pages]=await Promise.all([loadCategories(),loadProducts(),loadBrands(),loadAllPages()]);
  const tree=categoryTree(cats).filter(c=>productsInCategory(products,cats,c.slug).length);
  const line=(name:string,path:string,desc?:string)=>`- [${name}](${SITE}${path})${desc?': '+desc.replace(/\s+/g,' ').trim():''}`;
  const about=(slug:string,text='')=>[categoryPrices(products,cats,slug),short(text)].filter(Boolean).join('. ');
  const posts=pages.filter(p=>!p.noindex&&routeFor(p)?.split('/').filter(Boolean).length===2);
  const body=[`# ${BUSINESS.name}`,'',`> Tools and equipment shop on River Road, Nairobi, Kenya. Sells genuine power tools, welding machines, water pumps, generators, weighing scales, and salon, butchery and farm machines. Prices are in Kenya shillings (KSh); delivery to every county in Kenya; payment by M-Pesa, card, cash or bank transfer. Orders are confirmed on WhatsApp.`,'',
    `Contact: phone and WhatsApp +254 728 901605${BUSINESS.email?', email '+BUSINESS.email:''}. Address: Shop 1, Spiral Heights Towers Guest House, River Road, Nairobi, Kenya. Open Monday to Saturday, 8am to 5pm. ${products.length} products listed.`,'',
    'Prices below are the shop prices today and come straight from the catalogue. The product page always has the latest price.','',
    '## Main products and prices',...mainProductLines(products,SITE),line('Every product with its price','/llms-full.txt'),'',
    '## Common questions',...shopAnswers(SITE),
    '## Shop',line('All products','/shop/','every product with price and availability'),line('All categories','/categories/'),line('Shop by brand','/brands/'),line('Hot deals','/hot-deals/','products 20% off or more'),line("Today's deals",'/todays-deals/'),line('New arrivals','/new-arrivals/'),'',
    '## Product categories',...tree.flatMap(c=>[line(c.name,'/product-category/'+c.slug+'/',about(c.slug,c.description)),...c.children.filter(k=>productsInCategory(products,cats,k.slug).length).map(k=>'  '+line(k.name,'/product-category/'+k.slug+'/',about(k.slug)))]),'',
    '## Price lists',line('All price lists','/price-lists/','every list, each with a free PDF'),...[totalList,...priceLists].map(l=>line(l.name+' price list in Kenya',l.path,l.inside)),'',
    '## Brands',...indexableBrands(products,brands).map(b=>line(b.name,'/brands/'+b.slug+'/',`${b.count} product${b.count===1?'':'s'}`)),'',
    '## Customer information',line('About Magies','/about/'),line('Contact and directions','/contact/'),line('Delivery and payment','/delivery-payments/'),line('Returns and refunds','/returns-refunds/'),line('Warranty policy','/warranty-policy/'),line('Privacy policy','/privacy-policy/'),line('Terms and conditions','/terms-and-conditions/'),'',
    '## Guides',line('Knowledge centre','/knowledge-centre/','buying guides for drills, grinders, pumps, welders and generators'),line('Electricity consumption calculator','/electricity-consumption-calculator/'),...posts.slice(0,50).map(p=>line(p.title,routeFor(p)!,p.summary?short(p.summary):undefined)),'',
    '## Optional',line('Full product list','/llms-full.txt','every product with its price and link'),line('XML sitemap','/sitemap.xml','full list of product, category, brand and page URLs'),''].join('\n');
  return new Response(body,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=600'}});
}
