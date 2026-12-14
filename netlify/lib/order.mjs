// The thank-you page asks here for the buyer's order details, using the
// checkout id Stripe adds to the link. Only finished checkouts from the
// last week are shown, and only to someone holding that long random id.
import { alert } from './alert.mjs';
import { findPiece, sessionSlugs, stripe, stripeKey } from './stripe.mjs';

const WEEK = 7 * 24 * 60 * 60;
const none = () => Response.json({ found: false }, { status: 404, headers: { 'Cache-Control': 'no-store' } });

export async function order(req) {
  const id = new URL(req.url).searchParams.get('session_id') ?? '';
  if (!stripeKey() || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return none();
  try {
    const s = await stripe('GET', `/v1/checkout/sessions/${id}`);
    if (s.status !== 'complete' || s.metadata?.source !== 'milzy-site') return none();
    if (Date.now() / 1000 - s.created > WEEK) return none();
    const pieces = sessionSlugs(s).map(findPiece).filter(Boolean);
    const ship = s.shipping_details ?? s.collected_information?.shipping_details;
    const a = ship?.address ?? {};
    return Response.json(
      {
        found: true,
        order: `MC-${s.created.toString(36).toUpperCase()}`,
        email: s.customer_details?.email ?? '',
        paid: s.payment_status === 'paid',
        pieces: pieces.map((p) => ({
          slug: p.slug,
          name: p.name,
          number: p.number,
          finish: p.finish,
          price: p.price,
          image: p.cards[0] ?? p.images[0],
          url: `/collection/${p.slug}/`,
        })),
        amounts: {
          subtotal: s.amount_subtotal / 100,
          shipping: (s.total_details?.amount_shipping ?? 0) / 100,
          tax: (s.total_details?.amount_tax ?? 0) / 100,
          total: s.amount_total / 100,
        },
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
  } catch (err) {
    if (/^Stripe 404/.test(err?.message)) return none(); // a made-up or mistyped order link
    await alert('order', 'A buyer finished paying but the thank-you page could not load their order details from Stripe. The payment itself went through; check Stripe for the order.', err);
    return none();
  }
}
