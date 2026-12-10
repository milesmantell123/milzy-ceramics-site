// The thank-you page asks here for the buyer's order details, using the
// checkout id Stripe adds to the link. Only finished checkouts from the
// last week are shown, and only to someone holding that long random id.
import { findPiece, stripe, stripeKey } from '../lib/stripe.mjs';

const WEEK = 7 * 24 * 60 * 60;
const none = () => Response.json({ found: false }, { status: 404, headers: { 'Cache-Control': 'no-store' } });

export default async (req) => {
  const id = new URL(req.url).searchParams.get('session_id') ?? '';
  if (!stripeKey() || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return none();
  try {
    const s = await stripe('GET', `/v1/checkout/sessions/${id}`);
    if (s.status !== 'complete' || s.metadata?.source !== 'milzy-site') return none();
    if (Date.now() / 1000 - s.created > WEEK) return none();
    const piece = findPiece(s.metadata.slug);
    const ship = s.shipping_details ?? s.collected_information?.shipping_details;
    const a = ship?.address ?? {};
    return Response.json(
      {
        found: true,
        order: `MC-${s.created.toString(36).toUpperCase()}-${piece?.number ?? ''}`.replace(/-$/, ''),
        email: s.customer_details?.email ?? '',
        paid: s.payment_status === 'paid',
        piece: piece
          ? {
              name: piece.name,
              number: piece.number,
              finish: piece.finish,
              image: piece.cards[0] ?? piece.images[0],
              url: `/collection/${piece.slug}/`,
            }
          : null,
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
    console.error(err);
    return none();
  }
};

export const config = { path: '/api/order' };
