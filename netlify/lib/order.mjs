// The thank-you page asks here for the buyer's order details, using the
// checkout id Stripe adds to the link. Only finished checkouts from the
// last week are shown, and only to someone holding that long random id.
import { alert } from './alert.mjs';
import { notifySale, saleFromIntent, saleFromSession } from './sale-email.mjs';
import { findPiece, sessionSlugs, stripe, stripeKey } from './stripe.mjs';

const WEEK = 7 * 24 * 60 * 60;
const none = () => Response.json({ found: false }, { status: 404, headers: { 'Cache-Control': 'no-store' } });

// The order as the thank-you page shows it.
const details = ({ created, email, paid, slugs, amounts, ship, method }) => {
  const pieces = slugs.map(findPiece).filter(Boolean);
  const a = ship?.address ?? {};
  return Response.json(
    {
      found: true,
      order: `MC-${created.toString(36).toUpperCase()}`,
      email,
      paid,
      pieces: pieces.map((p) => ({
        slug: p.slug,
        name: p.name,
        number: p.number,
        finish: p.finish,
        price: p.price,
        image: p.cards[0] ?? p.images[0],
        url: `/collection/${p.slug}/`,
      })),
      amounts,
      // 'priority' or 'ground': the thank-you page names Priority orders.
      method: method === 'priority' ? 'priority' : 'ground',
      shipTo: ship
        ? {
            name: ship.name ?? '',
            lines: [
              a.line1,
              a.line2,
              [a.city, [a.state, a.postal_code].filter(Boolean).join(' ')].filter(Boolean).join(', '),
            ].filter(Boolean),
          }
        : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
};

// Apple Pay / Google Pay orders are payments, not checkouts. Only someone
// holding the payment's secret (the buyer's browser) can see the order.
async function expressOrder(id, secret) {
  const p = await stripe('GET', `/v1/payment_intents/${id}`);
  if (p.client_secret !== secret || p.metadata?.source !== 'milzy-site' || p.metadata?.express !== '1') return none();
  if (!['succeeded', 'processing'].includes(p.status)) return none();
  if (Date.now() / 1000 - p.created > WEEK) return none();
  const slugs = (p.metadata.slugs ?? '').split(',').filter(Boolean);
  const subtotal = slugs.map(findPiece).filter(Boolean).reduce((t, x) => t + x.price, 0);
  const tax = Number(p.metadata.tax ?? 0) / 100;
  await notifySale(saleFromIntent(p)); // the studio's "sold" email with the photo, once
  return details({
    created: p.created,
    email: p.receipt_email ?? p.metadata.email ?? '',
    paid: p.status === 'succeeded',
    slugs,
    amounts: { subtotal, shipping: Math.max(0, Math.round((p.amount / 100 - subtotal - tax) * 100) / 100), tax, total: p.amount / 100 },
    ship: p.shipping,
    method: p.metadata.shipping,
  });
}

export async function order(req) {
  const params = new URL(req.url).searchParams;
  const pi = params.get('payment_intent') ?? '';
  const secret = params.get('payment_intent_client_secret') ?? '';
  if (pi) {
    if (!stripeKey() || !/^pi_[A-Za-z0-9]+$/.test(pi) || !secret) return none();
    try {
      return await expressOrder(pi, secret);
    } catch (err) {
      if (/^Stripe 404/.test(err?.message)) return none();
      await alert('order', 'A buyer paid with Apple Pay or Google Pay but the thank-you page could not load their order details from Stripe. The payment itself went through; check Stripe for the order.', err);
      return none();
    }
  }
  const id = params.get('session_id') ?? '';
  if (!stripeKey() || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return none();
  try {
    const s = await stripe('GET', `/v1/checkout/sessions/${id}`, { expand: ['shipping_cost.shipping_rate', 'payment_intent'] });
    if (s.status !== 'complete' || s.metadata?.source !== 'milzy-site') return none();
    if (Date.now() / 1000 - s.created > WEEK) return none();
    const method = s.shipping_cost?.shipping_rate?.metadata?.method;
    // Make Priority orders stand out in the Stripe app: the buyer only picks
    // Priority on Stripe's page, so the payment is marked here, once.
    const intent = s.payment_intent;
    if (method === 'priority' && intent?.id && !String(intent.description ?? '').startsWith('PRIORITY MAIL')) {
      await stripe('POST', `/v1/payment_intents/${intent.id}`, {
        description: `PRIORITY MAIL: ${intent.description ?? ''}`.slice(0, 1000),
        metadata: { shipping: 'priority' },
      }).catch(() => {});
    }
    await notifySale(saleFromSession(s)); // the studio's "sold" email with the photo, once
    return details({
      created: s.created,
      email: s.customer_details?.email ?? '',
      paid: s.payment_status === 'paid',
      slugs: sessionSlugs(s),
      amounts: {
        subtotal: s.amount_subtotal / 100,
        shipping: (s.total_details?.amount_shipping ?? 0) / 100,
        tax: (s.total_details?.amount_tax ?? 0) / 100,
        total: s.amount_total / 100,
      },
      ship: s.shipping_details ?? s.collected_information?.shipping_details,
      method,
    });
  } catch (err) {
    if (/^Stripe 404/.test(err?.message)) return none(); // a made-up or mistyped order link
    await alert('order', 'A buyer finished paying but the thank-you page could not load their order details from Stripe. The payment itself went through; check Stripe for the order.', err);
    return none();
  }
}
