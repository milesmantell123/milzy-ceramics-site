// "Buy now" on a piece page posts here. We look the piece up in our own
// data (so the price can't be changed in the browser), make sure it hasn't
// sold and isn't mid-checkout with someone else, then send the buyer to a
// Stripe Checkout page. Each piece is one of one, so quantity is always 1.
import shop from '../../src/data/shop.json' with { type: 'json' };
import { findPiece, stock, stripe, stripeKey } from '../lib/stripe.mjs';

const HOLD_MINUTES = 31; // Stripe's shortest checkout window is 30 minutes.

const redirect = (to, cookie) =>
  new Response(null, { status: 303, headers: { Location: to, ...(cookie ? { 'Set-Cookie': cookie } : {}) } });

export default async (req) => {
  const origin = new URL(req.url).origin;
  let slug = '';
  if (req.method === 'POST') slug = String((await req.formData()).get('slug') ?? '');
  else slug = new URL(req.url).searchParams.get('slug') ?? '';

  const piece = findPiece(slug);
  if (!piece) return redirect(`${origin}/collection/`);
  const page = `${origin}/collection/${piece.slug}/`;
  if (piece.sold) return redirect(`${page}?checkout=sold`);

  // Until Stripe is switched on in Netlify, keep selling through Etsy.
  if (!stripeKey()) return redirect(piece.etsy);

  try {
    const { sold, open } = await stock();
    if (sold.includes(piece.slug)) return redirect(`${page}?checkout=sold`);

    const cookieName = `mc_checkout_${piece.number}`;
    const mine = (req.headers.get('cookie') ?? '').match(new RegExp(`${cookieName}=([^;]+)`))?.[1];
    const pending = open.filter((s) => s.metadata.slug === piece.slug);
    if (pending.length) {
      // The same buyer came back: send them to the checkout they already started.
      const theirs = pending.find((s) => s.id === mine);
      if (theirs?.url) return redirect(theirs.url);
      return redirect(`${page}?checkout=held`);
    }

    const cents = Math.round(piece.price * 100);
    const image = piece.images[0] ?? (piece.cards[0] ? `${origin}${piece.cards[0]}` : undefined);
    const session = await stripe('POST', '/v1/checkout/sessions', {
      mode: 'payment',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: cents,
            tax_behavior: 'exclusive',
            product_data: {
              name: `${piece.name}, No. ${piece.number}`,
              description: `${piece.finish}. Soda fired stoneware, one of one.`,
              images: image ? [image] : undefined,
              metadata: { slug: piece.slug, etsy: piece.etsy },
            },
          },
        },
      ],
      shipping_address_collection: { allowed_countries: shop.countries },
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            display_name: shop.shipping.label,
            fixed_amount: { amount: Math.round(shop.shipping.price * 100), currency: 'usd' },
            tax_behavior: 'exclusive',
            delivery_estimate: {
              minimum: { unit: 'business_day', value: shop.shipping.minDays },
              maximum: { unit: 'business_day', value: shop.shipping.maxDays },
            },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      automatic_tax: shop.automaticTax || process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { enabled: true } : undefined,
      custom_text: {
        submit: { message: 'This is a one of one piece: you receive the exact pot photographed.' },
      },
      metadata: { source: 'milzy-site', slug: piece.slug, number: piece.number, etsy: piece.etsy },
      payment_intent_data: {
        description: `${piece.name} No. ${piece.number} (${piece.finish})`,
        metadata: { slug: piece.slug, number: piece.number, etsy: piece.etsy },
      },
      expires_at: Math.floor(Date.now() / 1000) + HOLD_MINUTES * 60,
      success_url: `${origin}/thank-you/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: page,
    });

    return redirect(
      session.url,
      `${cookieName}=${session.id}; Path=/; Max-Age=${HOLD_MINUTES * 60}; HttpOnly; Secure; SameSite=Lax`,
    );
  } catch (err) {
    console.error(err);
    return redirect(`${page}?checkout=error`);
  }
};

export const config = { path: '/api/checkout' };
