// "Buy now" on a piece page, or "Check out" in the bag, posts here with one
// or more piece slugs. We look each piece up in our own data (so prices
// can't be changed in the browser), make sure none has sold or is in someone
// else's checkout, then send the buyer to one Stripe Checkout page for all of
// them. Each piece is one of one, so every quantity is 1.
import shop from '../../src/data/shop.json' with { type: 'json' };
import { shippingOptions } from '../../src/lib/shipping.mjs';
import { alert } from './alert.mjs';
import { findPiece, HOLD_SECONDS, piecePages, releaseStale, stock, stripe, stripeKey } from './stripe.mjs';

// Stripe's shortest checkout window is 30 minutes, so the page stays open
// that long, but it only keeps the pieces from other buyers for
// HOLD_SECONDS (4 minutes, in stripe.mjs). After that, the next buyer closes it.
const HOLD_MINUTES = 31;
const MAX_PIECES = 10;
const COOKIE = 'mc_checkout';

const redirect = (to, cookie) =>
  new Response(null, { status: 303, headers: { Location: to, ...(cookie ? { 'Set-Cookie': cookie } : {}) } });

// Where to send someone back to: the page they came from, on this site only.
function backTo(origin, from) {
  try {
    const url = new URL(from || '/collection/', origin);
    return url.origin === origin ? url : new URL('/collection/', origin);
  } catch {
    return new URL('/collection/', origin);
  }
}

// True when the browser says the form was on another website. Browsers
// that send no Origin (or "null") are let through.
function fromOtherSite(req) {
  try {
    return new URL(req.headers.get('origin')).host !== new URL(req.url).host;
  } catch {
    return false;
  }
}

export async function checkout(req) {
  const origin = new URL(req.url).origin;
  // Only the site's own Buy and Check out buttons may start a checkout. A
  // plain link (GET), a bot, or a form on another website would otherwise
  // open Stripe sessions and keep pieces from real buyers for a while.
  if (req.method !== 'POST' || fromOtherSite(req)) {
    const slug = new URL(req.url).searchParams.get('slug');
    const piece = slug && findPiece(slug);
    return redirect(new URL(piece ? `/collection/${piece.slug}/` : '/collection/', origin).href);
  }
  const form = await req.formData();
  const fromBag = form.get('from_bag') === '1';
  const slugs = [...new Set(form.getAll('slug').map(String))].slice(0, MAX_PIECES);
  const pieces = slugs.map(findPiece).filter(Boolean);
  const back = backTo(origin, form.get('from') ? String(form.get('from')) : pieces[0] && `/collection/${pieces[0].slug}/`);

  // Tell the page what happened. From the bag, name the pieces affected.
  const bounce = (status, affected = []) => {
    const url = new URL(back);
    if (fromBag) {
      url.searchParams.set('bag', status);
      if (affected.length) url.searchParams.set('items', affected.join(','));
    } else {
      url.searchParams.set('checkout', status);
    }
    return redirect(url.href);
  };

  if (!pieces.length) return bounce('empty');
  const soldInData = pieces.filter((p) => p.sold).map((p) => p.slug);
  if (soldInData.length) return bounce('sold', soldInData);

  // Until Stripe is switched on in Netlify, keep selling through Etsy.
  if (!stripeKey()) return redirect(pieces[0].etsy);

  try {
    const mine = (req.headers.get('cookie') ?? '').match(new RegExp(`${COOKIE}=([^;]+)`))?.[1];
    const names = pieces.map((p) => `${p.name} No. ${p.number}`);
    const create = () => stripe('POST', '/v1/checkout/sessions', {
      mode: 'payment',
      line_items: pieces.map((p) => {
        // Our own JPEG card photo (Stripe shows it at checkout and on receipts).
        const src = p.cards[0] ?? p.images[0];
        const image = src ? new URL(src, origin).href : undefined;
        return {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: Math.round(p.price * 100),
            tax_behavior: 'exclusive',
            product_data: {
              name: `${p.name}, No. ${p.number}`,
              description: `${p.finish}. Soda fired stoneware, one of one.`,
              images: image ? [image] : undefined,
              metadata: { slug: p.slug, etsy: p.etsy },
            },
          },
        };
      }),
      shipping_address_collection: { allowed_countries: shop.countries },
      // Free ground and paid Priority, or only free Priority on bigger orders.
      shipping_options: shippingOptions(shop, pieces.reduce((t, p) => t + p.price, 0)).map((o) => ({
        shipping_rate_data: {
          type: 'fixed_amount',
          display_name: o.name,
          fixed_amount: { amount: Math.round(o.price * 100), currency: 'usd' },
          tax_behavior: 'exclusive',
          metadata: { method: o.id },
          delivery_estimate: {
            minimum: { unit: 'business_day', value: o.minDays },
            maximum: { unit: 'business_day', value: o.maxDays },
          },
        },
      })),
      phone_number_collection: { enabled: true },
      automatic_tax: shop.automaticTax || process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { enabled: true } : undefined,
      custom_text: {
        submit: {
          message:
            pieces.length > 1
              ? 'Every piece is one of one: you receive the exact pots photographed.'
              : 'This is a one of one piece: you receive the exact pot photographed.',
        },
      },
      metadata: {
        source: 'milzy-site',
        slug: pieces[0].slug,
        slugs: pieces.map((p) => p.slug).join(','),
        numbers: pieces.map((p) => p.number).join(','),
      },
      payment_intent_data: {
        description: names.join(', ').slice(0, 1000),
        metadata: {
          slugs: pieces.map((p) => p.slug).join(','),
          numbers: pieces.map((p) => p.number).join(','),
          // A link to each piece's page (with its photos), shown in Stripe.
          ...piecePages(pieces, origin),
        },
      },
      expires_at: Math.floor(Date.now() / 1000) + HOLD_MINUTES * 60,
      success_url: `${origin}/thank-you/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: back.href,
    });


    // Speed: when this buyer has no checkout open already (nearly always),
    // ask Stripe for the new checkout page while we check stock, instead of
    // one after the other. If a piece turns out to be taken, the new page
    // is closed straight away and nobody ever sees it.
    const early = mine ? null : create();
    const [checked, made] = await Promise.allSettled([stock(), early]);
    const fresh = made.status === 'fulfilled' ? made.value : null;
    const drop = () => fresh && stripe('POST', `/v1/checkout/sessions/${fresh.id}/expire`).catch(() => {});
    if (checked.status === 'rejected') {
      await drop();
      throw checked.reason;
    }
    if (made.status === 'rejected') throw made.reason;
    const { sold, open, stale } = checked.value;

    const soldNow = pieces.filter((p) => sold.includes(p.slug)).map((p) => p.slug);
    if (soldNow.length) {
      await drop();
      return bounce('sold', soldNow);
    }

    const pending = open.filter((s) => s.id !== fresh?.id && s.slugs.some((x) => slugs.includes(x)));
    const others = pending.filter((s) => s.id !== mine);
    if (others.length) {
      await drop();
      const held = slugs.filter((x) => others.some((s) => s.slugs.includes(x)));
      return bounce('held', held);
    }
    // Older checkout pages for these pieces (past the 4 minute hold) are
    // closed now, so the buyer who didn't finish can't pay later. If one was
    // paid just now, the piece has sold.
    const lapsed = stale.filter((s) => s.id !== fresh?.id);
    if (!(await releaseStale(lapsed, slugs))) {
      await drop();
      return bounce('sold', slugs.filter((x) => lapsed.some((s) => s.slugs.includes(x))));
    }
    const own = pending[0];
    if (own) {
      // The same buyer came back. Same pieces: reopen their checkout.
      // Different pieces: close the old checkout and start a new one.
      const same = own.slugs.length === slugs.length && own.slugs.every((x) => slugs.includes(x));
      if (same && own.url) return redirect(own.url);
      await stripe('POST', `/v1/checkout/sessions/${own.id}/expire`).catch(() => {});
    }

    const session = fresh ?? (await create());
    return redirect(session.url, `${COOKIE}=${session.id}; Path=/; Max-Age=${HOLD_SECONDS}; HttpOnly; Secure; SameSite=Lax`);
  } catch (err) {
    await alert('checkout', 'A shopper pressed Buy now or Check out and the Stripe checkout page could not be opened. They saw a "try again" message.', err);
    return bounce('error');
  }
}
