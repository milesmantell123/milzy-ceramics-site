// Emails the studio when a piece sells on the site, with its photo, so it's
// clear at a glance which pot to pack. Stripe's own payment page shows only
// the piece's name (and Apple Pay / Google Pay orders have no product at all),
// so this email is where the picture lives.
//
// Sent through Resend, the same free account as the welcome email and the
// site alerts (RESEND_API_KEY in Netlify). Two things send it, whichever
// comes first, and each order is emailed once:
//   - the thank-you page, the moment the buyer lands on it (lib/order.mjs);
//   - the scheduled Etsy sync, every few minutes, for buyers who closed the
//     tab before the thank-you page loaded (functions/etsy-sync.mjs).
import { getStore } from '@netlify/blobs';
import { findPiece, sessionSlugs, stripe, stripeKey } from './stripe.mjs';

const STUDIO_EMAIL = 'milzyceramics@gmail.com';
const SITE = 'https://milzyceramics.com';
// Orders older than this are never emailed (so the first run doesn't send
// one for every order since launch).
const LOOKBACK_DAYS = 3;

const store = () => globalThis.__saleTestStore ?? getStore('sale-emails'); // test hook
const site = () => process.env.URL || SITE;

const dollars = (n) => `$${(Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '')}`;
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The Stripe app/dashboard page for this payment.
function dashboardLink(paymentIntent) {
  if (!paymentIntent) return 'https://dashboard.stripe.com/payments';
  const test = /^(sk|rk)_test_/.test(stripeKey());
  return `https://dashboard.stripe.com/${test ? 'test/' : ''}payments/${paymentIntent}`;
}

// A finished Stripe checkout page, as a sale.
export function saleFromSession(s) {
  const ship = s.shipping_details ?? s.collected_information?.shipping_details;
  const rate = s.shipping_cost?.shipping_rate;
  return {
    id: s.id,
    created: s.created,
    paid: s.payment_status === 'paid',
    slugs: sessionSlugs(s),
    method: (typeof rate === 'object' && rate?.metadata?.method) || 'ground',
    ship,
    email: s.customer_details?.email ?? '',
    phone: s.customer_details?.phone ?? '',
    shipping: (s.total_details?.amount_shipping ?? 0) / 100,
    tax: (s.total_details?.amount_tax ?? 0) / 100,
    total: s.amount_total / 100,
    paymentIntent: typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id,
  };
}

// An Apple Pay / Google Pay payment, as a sale.
export function saleFromIntent(p) {
  const slugs = (p.metadata?.slugs ?? '').split(',').filter(Boolean);
  const tax = Number(p.metadata?.tax ?? 0) / 100;
  const subtotal = slugs.map(findPiece).filter(Boolean).reduce((t, x) => t + x.price, 0);
  return {
    id: p.id,
    created: p.created,
    paid: p.status === 'succeeded',
    slugs,
    method: p.metadata?.shipping === 'priority' ? 'priority' : 'ground',
    ship: p.shipping,
    email: p.receipt_email ?? p.metadata?.email ?? '',
    phone: p.shipping?.phone ?? p.metadata?.phone ?? '',
    shipping: Math.max(0, Math.round((p.amount / 100 - subtotal - tax) * 100) / 100),
    tax,
    total: p.amount / 100,
    paymentIntent: p.id,
  };
}

// The email itself.
export function saleEmail(sale) {
  const origin = site();
  const pieces = sale.slugs.map(findPiece).filter(Boolean);
  const names = pieces.map((p) => `${p.name} No. ${p.number}`);
  const priority = sale.method === 'priority';
  const methodText = priority ? 'PRIORITY MAIL' : 'Ground shipping';
  const a = sale.ship?.address ?? {};
  const addressLines = [
    sale.ship?.name,
    a.line1,
    a.line2,
    [a.city, [a.state, a.postal_code].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    a.country && a.country !== 'US' ? a.country : '',
  ].filter(Boolean);
  const stripeLink = dashboardLink(sale.paymentIntent);

  const subject = `Sold: ${names.join(', ') || 'a piece'}${priority ? ' (PRIORITY MAIL)' : ''}`.slice(0, 200);

  const text = [
    `${names.length > 1 ? 'These pieces' : 'This piece'} just sold on the website:`,
    '',
    ...pieces.map((p) => `${p.name} No. ${p.number}, ${p.finish}, ${dollars(p.price)}\n${origin}/collection/${p.slug}/`),
    '',
    `Ship by: ${methodText}`,
    '',
    'Ship to:',
    ...(addressLines.length ? addressLines : ['(no address, check Stripe)']),
    sale.phone ? `Phone: ${sale.phone}` : '',
    sale.email ? `Buyer email: ${sale.email}` : '',
    '',
    `Paid: ${dollars(sale.total)} (shipping ${dollars(sale.shipping)}, tax ${dollars(sale.tax)})`,
    `Open in Stripe: ${stripeLink}`,
  ]
    .filter((l) => l !== null)
    .join('\n');

  const pieceRows = pieces
    .map((p) => {
      const src = p.cards[0] ?? p.images[0];
      const img = src ? new URL(src, origin).href : '';
      const page = `${origin}/collection/${p.slug}/`;
      return `<tr><td style="padding:0 0 24px">
  ${img ? `<a href="${esc(page)}"><img src="${esc(img)}" width="320" alt="${esc(p.name)} No. ${esc(p.number)}" style="display:block;width:100%;max-width:320px;height:auto;border-radius:4px;border:0"></a>` : ''}
  <p style="margin:12px 0 0;font:600 20px/1.3 Georgia,serif;color:#2b211a">${esc(p.name)} No. ${esc(p.number)}</p>
  <p style="margin:4px 0 0;font:15px/1.5 Arial,sans-serif;color:#5a4a3e">${esc(p.finish)} · ${esc(dollars(p.price))} · <a href="${esc(page)}" style="color:#9a4f2c">see the page</a></p>
</td></tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4eee4">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4eee4"><tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fffdf9;border-radius:6px"><tr><td style="padding:28px 24px">
  <p style="margin:0 0 20px;font:13px/1.4 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#9a4f2c">Sold on milzyceramics.com</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pieceRows}</table>
  <p style="margin:0 0 16px;padding:10px 12px;font:600 16px/1.4 Arial,sans-serif;color:${priority ? '#fff' : '#2b211a'};background:${priority ? '#9a4f2c' : '#efe6d8'};border-radius:4px">Ship by: ${esc(methodText)}</p>
  <p style="margin:0 0 4px;font:600 14px/1.5 Arial,sans-serif;color:#2b211a">Ship to</p>
  <p style="margin:0 0 16px;font:15px/1.5 Arial,sans-serif;color:#2b211a">${addressLines.length ? addressLines.map(esc).join('<br>') : '(no address, check Stripe)'}${sale.phone ? `<br>${esc(sale.phone)}` : ''}${sale.email ? `<br>${esc(sale.email)}` : ''}</p>
  <p style="margin:0 0 20px;font:14px/1.5 Arial,sans-serif;color:#5a4a3e">Paid ${esc(dollars(sale.total))} (shipping ${esc(dollars(sale.shipping))}, tax ${esc(dollars(sale.tax))})</p>
  <a href="${esc(stripeLink)}" style="display:inline-block;padding:12px 20px;background:#2b211a;color:#fff;text-decoration:none;font:600 15px/1 Arial,sans-serif;border-radius:4px">Open in Stripe</a>
</td></tr></table>
</td></tr></table>
</body></html>`;

  return { subject, text, html };
}

// Email one sale, once. Returns true if an email went out.
export async function notifySale(sale) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !sale?.paid || !sale.slugs.length) return false;
  if (Date.now() / 1000 - sale.created > LOOKBACK_DAYS * 86400) return false;
  const s = store();
  try {
    if (await s.get(sale.id)) return false;
    await s.set(sale.id, String(Date.now())); // claim it first, so two senders can't both send
    const { subject, text, html } = saleEmail(sale);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `sale-${sale.id}` },
      body: JSON.stringify({
        from: process.env.ALERT_FROM || 'Milzy Ceramics site <studio@milzyceramics.com>',
        to: [process.env.SALE_TO || process.env.ALERT_TO || STUDIO_EMAIL],
        reply_to: sale.email || undefined,
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      console.error('Sale email failed', res.status, await res.text());
      await s.delete(sale.id).catch(() => {}); // try again next run
      return false;
    }
    return true;
  } catch (err) {
    console.error('Sale email failed', err);
    await s.delete(sale.id).catch(() => {});
    return false;
  }
}

// Every recent site sale that hasn't been emailed yet (for the scheduled run).
export async function notifyRecentSales() {
  if (!stripeKey() || !process.env.RESEND_API_KEY) return 0;
  const since = Math.floor(Date.now() / 1000) - LOOKBACK_DAYS * 86400;
  const [sessions, intents] = await Promise.all([
    stripe('GET', '/v1/checkout/sessions', {
      status: 'complete',
      limit: 100,
      created: { gte: since },
      expand: ['data.shipping_cost.shipping_rate'],
    }),
    stripe('GET', '/v1/payment_intents', { limit: 100, created: { gte: since } }),
  ]);
  const sales = [
    ...sessions.data.filter((x) => x.metadata?.source === 'milzy-site').map(saleFromSession),
    ...intents.data.filter((p) => p.metadata?.source === 'milzy-site' && p.metadata?.express === '1').map(saleFromIntent),
  ];
  let sent = 0;
  for (const sale of sales) if (await notifySale(sale)) sent++;
  return sent;
}
