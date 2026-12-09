// Order emails. Called by the database (pg_net) when an order is paid on the website or saved through
// "Checkout via WhatsApp". Sends an alert to the shop and, when the customer gave an email, a receipt to them.
// Auth: x-notify-token must equal ops_tokens(name='order-notify'), read with the service key.
// Secrets: RESEND_API_KEY (sending key for magiespowertoolsandmachines.co.ke); optional ORDER_NOTIFY_TO.
import {customerEmail, shopEmail} from './emails.js';
const url = Deno.env.get('SUPABASE_URL')!, key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') || '';
const SHOP_TO = (Deno.env.get('ORDER_NOTIFY_TO') || 'magiespowertoolsandmachines@gmail.com').split(',').map(s => s.trim()).filter(Boolean);
const FROM = 'Magies Power Tools & Machines <orders@magiespowertoolsandmachines.co.ke>';
const h = {apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json'};
async function rest(path: string) {
  const r = await fetch(url + '/rest/v1/' + path, {headers: h});
  if (!r.ok) throw new Error(path.split('?')[0] + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const realEmail = (e: string | null) => !!e && /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e) && !/@customers\.magiespowertoolsandmachines\.co\.ke$/i.test(e);
async function send(payload: Record<string, unknown>, idem: string) {
  const r = await fetch('https://api.resend.com/emails', {method: 'POST', headers: {Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json', 'Idempotency-Key': idem}, body: JSON.stringify(payload)});
  if (!r.ok) throw new Error('resend ' + r.status + ' ' + (await r.text()).slice(0, 300));
  return r.json();
}
Deno.serve(async req => {
  if (req.method !== 'POST') return new Response('method not allowed', {status: 405});
  const tok = await rest('ops_tokens?select=token&name=eq.order-notify&limit=1') as {token: string}[];
  if (!tok[0]?.token || req.headers.get('x-notify-token') !== tok[0].token) return new Response('forbidden', {status: 403});
  if (!RESEND) return Response.json({error: 'RESEND_API_KEY is not set'}, {status: 500});
  const {reference, resend} = await req.json().catch(() => ({}));
  if (!/^MAG-\d{6}-[A-F0-9]{6}$/.test(String(reference || ''))) return Response.json({error: 'bad reference'}, {status: 400});
  const [o] = await rest('orders?select=*&reference=eq.' + reference + '&limit=1') as any[];
  if (!o) return Response.json({error: 'unknown order'}, {status: 404});
  const rows = await rest('order_items?select=product_name,quantity,unit_price,list_price,is_upsell,product:products(image_url)&order_id=eq.' + o.id + '&order=is_upsell.asc') as any[];
  const items = rows.map(r => ({...r, image: r.product?.image_url || null}));
  const [pay] = await rest('payments?select=method,channel,status&order_id=eq.' + o.id + '&limit=1') as any[];
  const paid = o.payment_status === 'paid';
  const method = pay?.method === 'mpesa' ? 'M-Pesa' : pay?.method === 'card' ? 'Card' : pay?.method === 'bank' ? 'Bank transfer' : 'Paystack';
  const hasEmail = realEmail(o.email);
  const tag = (paid ? 'paid' : 'new') + (resend ? '-' + String(resend).slice(0, 20) : '');
  const sent: string[] = [];
  const s = shopEmail(o, items, {method, paid, realEmail: hasEmail});
  await send({from: FROM, to: SHOP_TO, subject: s.subject, html: s.html, text: s.text, ...(hasEmail ? {reply_to: o.email} : {})}, `order-${o.reference}-shop-${tag}`);
  sent.push('shop');
  if (hasEmail) {
    const c = customerEmail(o, items, {method, paid});
    await send({from: FROM, to: [o.email], subject: c.subject, html: c.html, text: c.text, reply_to: SHOP_TO[0]}, `order-${o.reference}-customer-${tag}`);
    sent.push('customer');
  }
  return Response.json({reference: o.reference, sent});
});
