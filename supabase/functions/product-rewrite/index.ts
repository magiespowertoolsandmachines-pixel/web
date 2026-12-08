// One-off catalogue rewrite: applies engine.js to every published product, backing up the old content first.
// Protected by a one-time token kept in the private ops_tokens table (read with the service key). Modes: {mode:'preview', slugs:[...]} or {mode:'apply', run:'<label>'}.
import {rewriteProduct} from './engine.js';
const url = Deno.env.get('SUPABASE_URL')!, key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const h = {apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json'};
async function rest(path: string, init: RequestInit = {}) { const r = await fetch(url + '/rest/v1/' + path, {...init, headers: {...h, ...(init.headers || {})}}); if (!r.ok) throw new Error(path.split('?')[0] + ' ' + r.status + ' ' + (await r.text()).slice(0, 300)); const t = await r.text(); return t ? JSON.parse(t) : null }
Deno.serve(async req => {
  const tok = await rest('ops_tokens?select=token&name=eq.product-rewrite&limit=1') as {token: string}[];
  if (!tok[0]?.token || req.headers.get('x-rewrite-token') !== tok[0].token) return new Response('forbidden', {status: 403});
  const body = await req.json().catch(() => ({}));
  const sel = 'id,slug,name,price,sale_price,short_description,description,specifications,features,applications,model_number,meta_title,meta_description,image_alt,category:categories(slug),brand:brands(name)';
  let rows = await rest('products?select=' + sel + '&published=eq.true&is_demo=eq.false&order=slug.asc&limit=2000') as any[];
  if (Array.isArray(body.slugs) && body.slugs.length) rows = rows.filter(r => body.slugs.includes(r.slug));
  const results = rows.map(r => ({r, o: rewriteProduct({...r, cat: r.category?.slug, brand: r.brand?.name})}));
  if (body.mode !== 'apply') return Response.json({count: results.length, items: results.slice(0, body.limit ?? 10).map(({r, o}) => ({slug: r.slug, before: {name: r.name, meta_title: r.meta_title}, ...o}))});
  const run = String(body.run || new Date().toISOString());
  let done = 0; const errors: string[] = [];
  for (const {r, o} of results) {
    try {
      await rest('products_content_backup', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({run, product_id: r.id, slug: r.slug, name: r.name, meta_title: r.meta_title, meta_description: r.meta_description, short_description: r.short_description, description: r.description, specifications: r.specifications, image_alt: r.image_alt, model_number: r.model_number})});
      const patch: Record<string, unknown> = {name: o.name, meta_title: o.meta_title, meta_description: o.meta_description, short_description: o.short_description, description: o.description, specifications: o.specifications, image_alt: o.image_alt};
      if (!r.model_number && o.model_number) patch.model_number = o.model_number;
      await rest('products?id=eq.' + r.id, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(patch)});
      done++;
    } catch (e) { errors.push(r.slug + ': ' + String(e).slice(0, 200)) }
  }
  const missing: Record<string, number> = {}; for (const {o} of results) for (const m of o.missing) missing[m] = (missing[m] || 0) + 1;
  return Response.json({run, updated: done, errors, missing, avgWords: Math.round(results.reduce((n, x) => n + x.o.words, 0) / Math.max(1, results.length))});
});
