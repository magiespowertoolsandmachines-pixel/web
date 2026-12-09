// Magies order email templates (shop alert + customer receipt).
// Table-based layout with inline styles so it renders the same in Gmail, Outlook, Apple Mail and phones.
const SITE = 'https://www.magiespowertoolsandmachines.co.ke';
const LOGO = SITE + '/brand/magies-logo.png';
const C = {teal: '#0098A0', tealDark: '#006b70', ink: '#12353a', muted: '#5d7477', line: '#e3eaec', bg: '#eef3f4', red: '#D82820', green: '#1f8a4c', greenBg: '#e9f7ef', amber: '#9a5b00', amberBg: '#fff4dc', soft: '#f6f9f9'};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const ksh = n => 'KSh ' + Math.round(Number(n) || 0).toLocaleString('en-KE');
const when = d => new Date(d).toLocaleString('en-KE', {timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit'});
const nicePhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 12 ? `+${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}` : (d ? '+' + d : ''); };
const first = n => esc(String(n || '').trim().split(/\s+/)[0] || 'there');

function button(href, label, bg, color = '#ffffff', border = bg, full = false) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${full ? 'width="100%" ' : ''}style="border-collapse:separate"><tr><td align="center" bgcolor="${bg}" style="border-radius:10px;background:${bg};border:2px solid ${border}">
  <a href="${href}" target="_blank" style="display:${full ? 'block' : 'inline-block'};padding:13px 22px;font-family:${FONT};font-size:15px;font-weight:700;color:${color};text-decoration:none;border-radius:10px">${label}</a></td></tr></table>`;
}
function twoButtons(a, b) { // a and b: [href,label,bg,color,border]
  a = button(...a.concat(Array(5 - a.length).fill(undefined)), true); b = button(...b.concat(Array(5 - b.length).fill(undefined)), true);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
  <td class="stack" width="50%" valign="top" style="padding:0 6px 10px 0">${a}</td><td class="stack" width="50%" valign="top" style="padding:0 0 10px 6px">${b}</td></tr></table>`;
}

function itemRows(items) {
  return items.map(i => {
    const img = i.image ? `<img src="${esc(i.image)}" width="64" height="64" alt="${esc(i.product_name)}" style="display:block;width:64px;height:64px;object-fit:contain;border-radius:10px;background:${C.soft};border:1px solid ${C.line}">`
      : `<div style="width:64px;height:64px;border-radius:10px;background:${C.soft};border:1px solid ${C.line}"></div>`;
    const was = i.list_price && Number(i.list_price) > Number(i.unit_price) ? `<div style="font-size:12px;color:${C.muted};text-decoration:line-through">${ksh(Number(i.list_price) * i.quantity)}</div>` : '';
    return `<tr><td width="76" valign="top" style="padding:14px 12px 14px 0;border-bottom:1px solid ${C.line}">${img}</td>
    <td valign="top" style="padding:14px 8px 14px 0;border-bottom:1px solid ${C.line};font-family:${FONT}">
      <div style="font-size:15px;font-weight:700;color:${C.ink};line-height:1.35">${esc(i.product_name)}</div>
      <div style="font-size:13px;color:${C.muted};margin-top:4px">Qty ${i.quantity}${i.quantity > 1 ? ' × ' + ksh(i.unit_price) : ''}</div>
      ${i.is_upsell ? `<div style="display:inline-block;margin-top:6px;font-size:11px;font-weight:700;color:${C.green};background:${C.greenBg};border-radius:999px;padding:3px 9px">Added at checkout</div>` : ''}
    </td>
    <td valign="top" align="right" style="padding:14px 0;border-bottom:1px solid ${C.line};font-family:${FONT};white-space:nowrap">
      <div style="font-size:15px;font-weight:700;color:${C.ink}">${ksh(Number(i.unit_price) * i.quantity)}</div>${was}</td></tr>`;
  }).join('');
}

function totals(o, paid) {
  const row = (l, v, strong = false, color = C.ink) => `<tr><td style="padding:5px 0;font-family:${FONT};font-size:${strong ? 16 : 14}px;color:${strong ? C.ink : C.muted};font-weight:${strong ? 800 : 400}">${l}</td><td align="right" style="padding:5px 0;font-family:${FONT};font-size:${strong ? 20 : 14}px;font-weight:${strong ? 800 : 600};color:${color}">${v}</td></tr>`;
  const delivery = o.delivery_method === 'pickup' ? 'Free pickup' : 'Confirmed by phone';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px">
  ${row('Subtotal', ksh(o.subtotal || o.total))}
  ${Number(o.discount_total) > 0 ? row('Checkout savings', '− ' + ksh(o.discount_total), false, C.green) : ''}
  ${row(o.delivery_method === 'pickup' ? 'Pickup at River Road' : 'Delivery', delivery)}
  <tr><td colspan="2" style="padding-top:8px;border-bottom:2px solid ${C.ink}"></td></tr>
  ${row(paid ? 'Total paid' : 'Order total', ksh(o.total), true)}</table>`;
}

function tracker(steps) {
  // steps: [{label, done}]
  const cells = steps.map((s, i) => `<td align="center" valign="top" width="${Math.floor(100 / steps.length)}%" style="font-family:${FONT};padding:0 4px">
    <div style="width:30px;height:30px;line-height:30px;border-radius:50%;margin:0 auto;font-size:15px;font-weight:800;color:#fff;background:${s.done ? C.green : '#c8d4d6'}">${s.done ? '✓' : i + 1}</div>
    <div style="font-size:12px;font-weight:700;color:${s.done ? C.ink : C.muted};margin-top:6px;line-height:1.3">${s.label}</div></td>`).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.soft};border-radius:14px"><tr><td style="padding:16px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table></td></tr></table>`;
}

function infoCards(cards) {
  const td = c => `<td class="stack" valign="top" width="50%" style="padding:0 6px 12px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.line};border-radius:14px"><tr><td style="padding:14px 16px;font-family:${FONT}">
    <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:800;color:${C.muted};margin-bottom:6px">${c.title}</div>
    <div style="font-size:14px;line-height:1.55;color:${C.ink}">${c.body}</div></td></tr></table></td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cards.map(td).join('')}</tr></table>`;
}

function layout({preheader, badge, title, intro, body}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(title)}</title>
<style>body{margin:0;padding:0}a{color:${C.tealDark}}@media (max-width:620px){.container{width:100%!important}.px{padding-left:20px!important;padding-right:20px!important}.stack{display:block!important;width:100%!important;padding:0 0 10px 0!important}.h1{font-size:24px!important}.badge{display:block!important;width:100%!important;text-align:left!important;padding:2px 0 0 0!important}}</style></head>
<body style="margin:0;padding:0;background:${C.bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px">
  <tr><td style="background:${C.teal};height:6px;border-radius:16px 16px 0 0;font-size:0;line-height:0">&nbsp;</td></tr>
  <tr><td class="px" bgcolor="#ffffff" style="background:#ffffff;padding:22px 32px 8px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td class="stack" valign="middle"><a href="${SITE}/" target="_blank"><img src="${LOGO}" width="150" height="56" alt="Magies Power Tools &amp; Machines" style="display:block;width:150px;height:auto;border:0"></a></td>
      <td class="badge" valign="middle" align="right" style="font-family:${FONT};font-size:13px;color:${C.muted};white-space:nowrap">${badge || ''}</td></tr></table></td></tr>
  <tr><td class="px" bgcolor="#ffffff" style="background:#ffffff;padding:18px 32px 6px;font-family:${FONT}">
    <h1 class="h1" style="margin:0 0 10px;font-size:28px;line-height:1.2;font-weight:800;color:${C.ink}">${title}</h1>
    <p style="margin:0;font-size:16px;line-height:1.6;color:${C.muted}">${intro}</p></td></tr>
  <tr><td class="px" bgcolor="#ffffff" style="background:#ffffff;padding:20px 32px 30px;border-radius:0 0 16px 16px">${body}</td></tr>
  <tr><td align="center" style="padding:22px 20px 8px;font-family:${FONT};font-size:12px;line-height:1.7;color:${C.muted}">
    <strong style="color:${C.ink}">Magies Power Tools &amp; Machines</strong><br>River Road, Nairobi, Kenya · <a href="tel:+254728901605" style="color:${C.muted}">+254 728 901605</a><br>
    <a href="${SITE}/" style="color:${C.tealDark};font-weight:700;text-decoration:none">magiespowertoolsandmachines.co.ke</a> · <a href="${SITE}/warranty-policy/" style="color:${C.muted}">Warranty</a> · <a href="${SITE}/returns-refunds/" style="color:${C.muted}">Returns</a></td></tr>
</table></td></tr></table></body></html>`;
}

const sectionTitle = t => `<div style="font-family:${FONT};font-size:13px;letter-spacing:.08em;text-transform:uppercase;font-weight:800;color:${C.muted};margin:26px 0 4px">${t}</div>`;
const pill = (text, color, bg) => `<span style="display:inline-block;font-family:${FONT};font-size:12px;font-weight:800;color:${color};background:${bg};border-radius:999px;padding:5px 11px">${text}</span>`;

function deliveryBody(o) {
  return o.delivery_method === 'pickup' ? `<strong>Pickup</strong> at our shop<br>River Road, Nairobi`
    : `<strong>Delivery</strong> to ${esc(o.delivery_area)}${o.delivery_address ? `<br>${esc(o.delivery_address)}` : ''}`;
}

/** Receipt for the customer. ctx: {method, paid} */
export function customerEmail(o, items, {method, paid}) {
  const subject = paid ? `Your Magies order ${o.reference} is confirmed` : `We received your order ${o.reference}`;
  const body = `${tracker(paid ? [{label: 'Order placed', done: true}, {label: 'Payment received', done: true}, {label: 'We call you', done: false}, {label: o.delivery_method === 'pickup' ? 'Ready for pickup' : 'Delivered', done: false}]
      : [{label: 'Order saved', done: true}, {label: 'Confirm on WhatsApp', done: false}, {label: 'Payment', done: false}, {label: o.delivery_method === 'pickup' ? 'Pickup' : 'Delivery', done: false}])}
    ${sectionTitle('Order summary')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${itemRows(items)}</table>
    ${totals(o, paid)}
    <div style="height:22px"></div>
    ${infoCards([{title: o.delivery_method === 'pickup' ? 'Pickup' : 'Delivery', body: deliveryBody(o) + `<br><span style="color:${C.muted}">We call you on ${nicePhone(o.phone)} before dispatch.</span>`},
      {title: 'Payment', body: paid ? `${pill('Paid', C.green, C.greenBg)}<br><span style="display:inline-block;margin-top:6px">${esc(method)} · ${esc(when(o.paid_at || o.created_at))}</span>` : `${pill('Not paid yet', C.amber, C.amberBg)}<br><span style="display:inline-block;margin-top:6px">Pay by M-Pesa once we confirm your order.</span>`}])}
    <div style="background:${C.soft};border-radius:14px;padding:16px 18px;margin:8px 0 22px;font-family:${FONT};font-size:14px;line-height:1.6;color:${C.ink}">
      <strong>What happens next</strong><br>${paid ? `We call you to confirm ${o.delivery_method === 'pickup' ? 'when your order is ready to collect' : 'the delivery cost and time'}. Nairobi orders usually arrive the same or next day; upcountry in 1 to 3 working days.` : 'If you have not sent the WhatsApp message yet, send it now so we can confirm stock, the delivery cost and how to pay.'}</div>
    ${twoButtons(['https://wa.me/254728901605?text=' + encodeURIComponent('Hello Magies, about my order ' + o.reference + '.'), 'Chat on WhatsApp', '#1fa855'], ['tel:+254728901605', 'Call 0728 901 605', '#ffffff', C.ink, C.line])}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;border-top:1px solid ${C.line}"><tr>
      ${['Genuine products', 'Brand warranty', '7-day returns'].map(t => `<td align="center" style="padding-top:14px;font-family:${FONT};font-size:12px;font-weight:700;color:${C.tealDark}">✓ ${t}</td>`).join('')}</tr></table>
    <p style="font-family:${FONT};font-size:12px;color:${C.muted};margin:16px 0 0;line-height:1.6">Keep this email: your order number <strong>${esc(o.reference)}</strong> is your receipt and warranty reference.</p>`;
  return {subject, html: layout({preheader: paid ? `${ksh(o.total)} paid by ${method}. Here is your receipt and what happens next.` : 'Your order is saved. Confirm it on WhatsApp to finish.',
    badge: `Order <strong style="color:${C.ink}">${esc(o.reference)}</strong>`,
    title: paid ? `Thank you, ${first(o.customer_name)}! Your order is confirmed.` : `Thank you, ${first(o.customer_name)}! We have your order.`,
    intro: paid ? `We have received your payment of <strong style="color:${C.ink}">${ksh(o.total)}</strong>. Our team is getting your order ready.` : 'Your order is saved with us. Finish it on WhatsApp and we will confirm stock, delivery and payment.', body}),
    text: [subject, '', ...items.map(i => `${i.product_name} x ${i.quantity}: ${ksh(Number(i.unit_price) * i.quantity)}`), `Total: ${ksh(o.total)}${paid ? ' (paid by ' + method + ')' : ''}`, '', o.delivery_method === 'pickup' ? 'Pickup at River Road, Nairobi' : `Delivery to ${o.delivery_area}${o.delivery_address ? ', ' + o.delivery_address : ''}`, '', 'Questions? Call or WhatsApp +254 728 901605'].join('\n')};
}

/** Alert for the shop. ctx: {method, paid, realEmail} */
export function shopEmail(o, items, {method, paid, realEmail}) {
  const phone = String(o.phone || '');
  const subject = paid ? `💰 Paid order ${o.reference}: ${ksh(o.total)} by ${method}` : `🟡 WhatsApp order ${o.reference}: ${ksh(o.total)} (not paid yet)`;
  const waCustomer = `https://wa.me/${phone}?text=` + encodeURIComponent(`Hello ${String(o.customer_name || '').split(' ')[0]}, this is Magies Power Tools & Machines about your order ${o.reference}.`);
  const banner = paid ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.greenBg};border-radius:14px"><tr><td style="padding:16px 18px;font-family:${FONT}">
      <div style="font-size:13px;font-weight:800;color:${C.green};letter-spacing:.06em;text-transform:uppercase">Payment received</div>
      <div style="font-size:30px;font-weight:800;color:${C.ink};margin-top:2px">${ksh(o.total)}</div>
      <div style="font-size:14px;color:${C.muted}">${esc(method)} via Paystack · ${esc(when(o.paid_at || o.created_at))}</div></td></tr></table>`
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.amberBg};border-radius:14px"><tr><td style="padding:16px 18px;font-family:${FONT}">
      <div style="font-size:13px;font-weight:800;color:${C.amber};letter-spacing:.06em;text-transform:uppercase">Not paid yet · WhatsApp checkout</div>
      <div style="font-size:30px;font-weight:800;color:${C.ink};margin-top:2px">${ksh(o.total)}</div>
      <div style="font-size:14px;color:${C.muted}">The customer was sent to WhatsApp. Confirm stock and collect payment.</div></td></tr></table>`;
  const body = `${banner}
    ${sectionTitle('Customer')}
    ${infoCards([{title: 'Contact', body: `<strong style="font-size:16px">${esc(o.customer_name)}</strong><br><a href="tel:+${esc(phone)}" style="color:${C.tealDark};font-weight:700;text-decoration:none">${nicePhone(phone)}</a>${realEmail ? `<br><a href="mailto:${esc(o.email)}" style="color:${C.tealDark};text-decoration:none">${esc(o.email)}</a>` : ''}`},
      {title: o.delivery_method === 'pickup' ? 'Pickup' : 'Delivery', body: deliveryBody(o) + (o.notes ? `<br><span style="color:${C.muted}">Note: ${esc(o.notes)}</span>` : '')}])}
    ${twoButtons([waCustomer, 'WhatsApp customer', '#1fa855'], [`tel:+${esc(phone)}`, 'Call ' + nicePhone(phone), '#ffffff', C.ink, C.line])}
    ${sectionTitle(`Items (${items.reduce((n, i) => n + i.quantity, 0)})`)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${itemRows(items)}</table>
    ${totals(o, paid)}
    <div style="height:24px"></div>
    ${button(SITE + '/admin/', 'Open order in admin', C.red)}
    <p style="font-family:${FONT};font-size:12px;color:${C.muted};margin:14px 0 0">Order ${esc(o.reference)} · placed ${esc(when(o.created_at))} through ${o.source === 'whatsapp-checkout' ? 'WhatsApp checkout' : 'website checkout'}.${realEmail ? ' Reply to this email to write to the customer.' : ''}</p>`;
  return {subject, html: layout({preheader: `${o.customer_name}, ${nicePhone(phone)}: ${items.map(i => i.product_name).join(', ')}`.slice(0, 140),
    badge: pill(paid ? 'PAID' : 'NOT PAID', paid ? C.green : C.amber, paid ? C.greenBg : C.amberBg),
    title: paid ? 'New paid order' : 'New WhatsApp order', intro: `Order <strong style="color:${C.ink}">${esc(o.reference)}</strong> from ${esc(o.customer_name)}.`, body}),
    text: [subject, '', `Customer: ${o.customer_name}`, `Phone: +${phone}`, realEmail ? `Email: ${o.email}` : '', o.delivery_method === 'pickup' ? 'Pickup at River Road' : `Delivery to ${o.delivery_area}${o.delivery_address ? ', ' + o.delivery_address : ''}`, o.notes ? `Note: ${o.notes}` : '', '', ...items.map(i => `${i.product_name} x ${i.quantity}: ${ksh(Number(i.unit_price) * i.quantity)}`), `Total: ${ksh(o.total)}`, '', SITE + '/admin/'].filter(Boolean).join('\n')};
}
