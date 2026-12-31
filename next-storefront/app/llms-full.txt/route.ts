import {SITE,BUSINESS} from '../../lib/seo.mjs';import {loadProducts} from '../../lib/store.mjs';import {fullCatalogueLines,shopAnswers} from '../../lib/ai-guide.mjs';
// The long version of /llms.txt: every published product with its price today, for AI assistants and answer engines.
export const revalidate=600;
export async function GET(){
  const products=await loadProducts();
  const body=[`# ${BUSINESS.name}: full product and price list`,'',`> All ${products.length} products sold by ${BUSINESS.name}, River Road, Nairobi, Kenya, with prices in Kenya shillings (KSh). Phone and WhatsApp +254 728 901605.`,'',`Short guide to the shop: ${SITE}/llms.txt`,'','# Common questions','',...shopAnswers(SITE),'# Products and prices','',...fullCatalogueLines(products,SITE)].join('\n');
  return new Response(body,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=600'}});
}
