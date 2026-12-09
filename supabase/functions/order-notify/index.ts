// Order emails. Called by the database (pg_net) when an order is paid on the website or saved through
// "Checkout via WhatsApp". Sends an alert to the shop and, when the customer gave an email, a receipt to them.
// Auth: x-notify-token must equal ops_tokens(name='order-notify'), read with the service key.
// Secrets: RESEND_API_KEY (sending key for magiespowertoolsandmachines.co.ke); optional ORDER_NOTIFY_TO.
const url = Deno.env.get('SUPABASE_URL')!, key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') || '';
const SHOP_TO = (Deno.env.get('ORDER_NOTIFY_TO') || 'magiespowertoolsandmachines@gmail.com').split(',').map(s => s.trim()).filter(Boolean);
const FROM = 'Magies Orders <orders@magiespowertoolsandmachines.co.ke>';
const SITE = 'https://www.magiespowertoolsandmachines.co.ke';
const h = {apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json'};
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(url + '/rest/v1/' + path, {...init, headers: {...h, ...(init.headers || {})}});
  if (!r.ok) throw new Error(path.split('?')[0] + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]!));
const ksh = (n: unknown) => 'KSh ' + Math.round(Number(n) || 0).toLocaleString('en-KE');
const when = (d: string) => new Date(d).toLocaleString('en-KE', {timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short'});
const realEmail = (e: string | null) => !!e && /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e) && !/@customers\.magiespowertoolsandmachines\.co\.ke$/i.test(e);

async function send(payload: Record<string, unknown>, idem: string) {
  const r = await fetch('https://api.resend.com/emails', {method: 'POST', headers: {Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json', 'Idempotency-Key': idem}, body: JSON.stringify(payload)});
  if (!r.ok) throw new Error('resend ' + r.status + ' ' + (await r.text()).slice(0, 300));
  return r.json();
}

function itemsTable(items: any[], total: number) {
  const rows = items.map(i => `<tr><td style="padding:8px 0;border-bottom:1px solid #e7ecee">${esc(i.product_name)}${i.is_upsell ? '<br><span style="color:#1f8a4c;font-size:12px">Added at checkout</span>' : ''}</td><td style="padding:8px;border-bottom:1px solid #e7ecee;text-align:center">${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #e7ecee;text-align:right;white-space:nowrap">${ksh(Number(i.unit_price) * i.quantity)}</td></tr>`).join('');
  return `<table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr><th style="text-align:left;color:#6b7b7e;font-size:12px">Item</th><th style="color:#6b7b7e;font-size:12px">Qty</th><th style="text-align:right;color:#6b7b7e;font-size:12px">Amount</th></tr></thead><tbody>${rows}<tr><td colspan="2" style="padding:10px 0;font-weight:800">Total</td><td style="padding:10px 0;text-align:right;font-weight:800;font-size:16px">${ksh(total)}</td></tr></tbody></table>`;
}
const shell = (title: string, body: string) => `<!doctype html><html><body style="margin:0;background:#f2f6f7;font-family:Arial,Helvetica,sans-serif;color:#12353a"><div style="max-width:600px;margin:0 auto;padding:20px"><div style="background:#0098A0;color:#fff;padding:16px 20px;border-radius:12px 12px 0 0;font-weight:800;font-size:18px">Magies Power Tools &amp; Machines</div><div style="background:#fff;padding:20px;border-radius:0 0 12px 12px"><h1 style="font-size:20px;margin:0 0 12px">${title}</h1>${body}</div><p style="color:#6b7b7e;font-size:12px;text-align:center;margin-top:14px">River Road, Nairobi · +254 728 901605 · ${SITE.replace('https://', '')}</p></div></body></html>`;

Deno.serve(async req => {
  if (req.method !== 'POST') return new Response('method not allowed', {status: 405});
  const tok = await rest('ops_tokens?select=token&name=eq.order-notify&limit=1') as {token: string}[];
  if (!tok[0]?.token || req.headers.get('x-notify-token') !== tok[0].token) return new Response('forbidden', {status: 403});
  if (!RESEND) return Response.json({error: 'RESEND_API_KEY is not set'}, {status: 500});
  const {reference} = await req.json().catch(() => ({}));
  if (!/^MAG-\d{6}-[A-F0-9]{6}$/.test(String(reference || ''))) return Response.json({error: 'bad reference'}, {status: 400});
  const [o] = await rest('orders?select=*&reference=eq.' + reference + '&limit=1') as any[];
  if (!o) return Response.json({error: 'unknown order'}, {status: 404});
  const items = await rest('order_items?select=product_name,quantity,unit_price,is_upsell&order_id=eq.' + o.id + '&order=is_upsell.asc') as any[];
  const [pay] = await rest('payments?select=method,channel,status&order_id=eq.' + o.id + '&limit=1') as any[];
  const paid = o.payment_status === 'paid';
  const via = o.source === 'whatsapp-checkout' ? 'WhatsApp checkout' : 'Website checkout';
  const method = pay?.method === 'mpesa' ? 'M-Pesa' : pay?.method === 'card' ? 'Card' : pay?.method === 'bank' ? 'Bank' : 'Paystack';
  const where = o.delivery_method === 'pickup' ? 'Pickup at River Road' : `Delivery to ${esc(o.delivery_area)}${o.delivery_address ? ', ' + esc(o.delivery_address) : ''}`;
  const phone = String(o.phone || '');
  const sent: string[] = [];

  // 1. Alert to the shop
  const subject = paid ? `New paid order ${o.reference}: ${ksh(o.total)} (${method})` : `New WhatsApp order ${o.reference}: ${ksh(o.total)} (not paid yet)`;
  const status = paid ? `<p style="background:#e8f8ee;color:#1f8a4c;padding:10px 12px;border-radius:8px;font-weight:800;margin:0 0 14px">PAID ${ksh(o.total)} by ${method}${o.paid_at ? ' on ' + esc(when(o.paid_at)) : ''}</p>`
    : `<p style="background:#fff6e0;color:#92400e;padding:10px 12px;border-radius:8px;font-weight:800;margin:0 0 14px">NOT PAID YET. The customer was sent to WhatsApp to confirm and pay.</p>`;
  const shopHtml = shell(paid ? 'New paid order' : 'New order from WhatsApp checkout', `${status}
    <p style="margin:0 0 4px"><strong>Order:</strong> ${esc(o.reference)} · ${esc(via)} · ${esc(when(o.created_at))}</p>
    <p style="margin:0 0 4px"><strong>Customer:</strong> ${esc(o.customer_name)}</p>
    <p style="margin:0 0 4px"><strong>Phone:</strong> <a href="tel:+${esc(phone)}">+${esc(phone)}</a> · <a href="https://wa.me/${esc(phone)}?text=${encodeURIComponent('Hello ' + (o.customer_name || '') + ', this is Magies Power Tools & Machines about your order ' + o.reference + '.')}">WhatsApp the customer</a></p>
    ${o.email && realEmail(o.email) ? `<p style="margin:0 0 4px"><strong>Email:</strong> ${esc(o.email)}</p>` : ''}
    <p style="margin:0 0 4px"><strong>${o.delivery_method === 'pickup' ? 'Pickup' : 'Delivery'}:</strong> ${where}</p>
    ${o.notes ? `<p style="margin:0 0 4px"><strong>Note:</strong> ${esc(o.notes)}</p>` : ''}
    <div style="margin:16px 0">${itemsTable(items, o.total)}</div>
    <p style="margin:16px 0 0"><a href="${SITE}/admin/" style="display:inline-block;background:#D82820;color:#fff;padding:10px 16px;border-radius:8px;font-weight:800;text-decoration:none">Open the admin (Sales, Orders)</a></p>`);
  const shopText = [subject, '', `Customer: ${o.customer_name}`, `Phone: +${phone}`, o.delivery_method === 'pickup' ? 'Pickup at River Road' : `Delivery to ${o.delivery_area}${o.delivery_address ? ', ' + o.delivery_address : ''}`, o.notes ? `Note: ${o.notes}` : '', '', ...items.map(i => `${i.product_name} x ${i.quantity}: ${ksh(Number(i.unit_price) * i.quantity)}`), `Total: ${ksh(o.total)}`].filter(x => x !== null).join('\n');
  await send({from: FROM, to: SHOP_TO, subject, html: shopHtml, text: shopText, ...(realEmail(o.email) ? {reply_to: o.email} : {})}, `order-${o.reference}-shop-${paid ? 'paid' : 'new'}`);
  sent.push('shop');

  // 2. Receipt to the customer, when they gave an email
  if (realEmail(o.email)) {
    const cs = paid ? `Payment received for order ${o.reference}` : `We received your order ${o.reference}`;
    const custHtml = shell(paid ? 'Thank you, your order is paid' : 'Thank you, we received your order', `
      <p style="margin:0 0 12px">Hello ${esc(String(o.customer_name || '').split(' ')[0])},</p>
      <p style="margin:0 0 12px">${paid ? `We have received your payment of <strong>${ksh(o.total)}</strong> by ${method}.` : 'Your order is saved. If you have not sent it yet, please send the WhatsApp message so we can confirm stock, the delivery cost and how to pay.'}</p>
      <p style="margin:0 0 4px"><strong>Order number:</strong> ${esc(o.reference)} (keep it as your receipt and warranty reference)</p>
      <p style="margin:0 0 4px"><strong>${o.delivery_method === 'pickup' ? 'Pickup' : 'Delivery'}:</strong> ${where}</p>
      <div style="margin:16px 0">${itemsTable(items, o.total)}</div>
      <p style="margin:0 0 8px"><strong>What happens next:</strong> we call you on +${esc(phone)} to confirm ${o.delivery_method === 'pickup' ? 'when your order is ready for pickup' : 'delivery and its cost'}. Nairobi orders usually arrive the same or next day, upcountry in 1 to 3 working days.</p>
      <p style="margin:0">Questions? Call or WhatsApp us on <a href="https://wa.me/254728901605">+254 728 901605</a>.</p>`);
    await send({from: FROM, to: [o.email], subject: cs, html: custHtml, reply_to: 'magiespowertoolsandmachines@gmail.com'}, `order-${o.reference}-customer-${paid ? 'paid' : 'new'}`);
    sent.push('customer');
  }
  return Response.json({reference: o.reference, sent});
});
