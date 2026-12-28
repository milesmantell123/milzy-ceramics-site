// Apple Pay and Google Pay straight from a piece page or the bag, without
// Stripe's checkout page. The buttons are Stripe's Express Checkout Element
// (see src/scripts/express.ts). Two steps run here:
//
//   /api/express/quote  the buyer picked a shipping address (or changed
//                       between ground and Priority) in the Apple Pay or
//                       Google Pay sheet: work out sales tax and the total.
//   /api/express/pay    the buyer approved the payment: check every piece is
//                       still free, then create the payment for the browser
//                       to finish.
//
// Prices always come from our own data, never from the browser. Sales tax
// uses Stripe Tax, only for states where the studio is registered (taxStates
// in shop.json); Stripe records the tax for filing on its own once paid.
// Sold pieces and the Etsy sync see these payments through stock() in
// stripe.mjs (metadata source=milzy-site, express=1).
import shop from '../../src/data/shop.json' with { type: 'json' };
import { shippingOption } from '../../src/lib/shipping.mjs';
import { alert } from './alert.mjs';
import { findPiece, piecePages, releaseStale, stock, stripe, stripeKey } from './stripe.mjs';

// The Stripe API version that can link a tax calculation to a payment.
const TAX_HOOKS_VERSION = '2025-11-17.clover';
const MAX_PIECES = 10;
const COOKIE = 'mc_checkout';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const cents = (dollars) => Math.round(dollars * 100);
const zip5 = (z) => String(z ?? '').trim().slice(0, 5);

// Apple Pay and Google Pay can give the state as a name ("California") or a
// code ("CA"), and not always the same way twice. Compare codes only.
const STATES = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA', colorado: 'CO', connecticut: 'CT',
  delaware: 'DE', 'district of columbia': 'DC', florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL',
  indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD',
  massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO', montana: 'MT',
  nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY',
  'north carolina': 'NC', 'north dakota': 'ND', ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA',
  'rhode island': 'RI', 'south carolina': 'SC', 'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT',
  vermont: 'VT', virginia: 'VA', washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY',
  'puerto rico': 'PR', guam: 'GU', 'virgin islands': 'VI', 'american samoa': 'AS', 'northern mariana islands': 'MP',
};
const stateCode = (s) => {
  const v = String(s ?? '').trim().replace(/\./g, '');
  return STATES[v.toLowerCase()] ?? v.toUpperCase();
};
const country = (c) => String(c ?? '').trim().toUpperCase();

const taxStates = () => (shop.automaticTax || process.env.STRIPE_AUTOMATIC_TAX === 'true' ? shop.taxStates ?? [] : []);

async function readBody(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

// The shipping the buyer picked in the sheet, priced from our own rules
// (src/lib/shipping.mjs), never from the browser.
function shippingFor(pieces, id) {
  const subtotal = pieces.reduce((t, p) => t + p.price, 0);
  return shippingOption(shop, subtotal, String(id ?? 'ground')) ?? null;
}

// The pieces asked for, checked against our own data.
function piecesFrom(body) {
  const slugs = [...new Set((Array.isArray(body.slugs) ? body.slugs : []).map(String))].slice(0, MAX_PIECES);
  const pieces = slugs.map(findPiece).filter(Boolean);
  if (!pieces.length || pieces.length !== slugs.length) return { error: 'empty' };
  const sold = pieces.filter((p) => p.sold).map((p) => p.slug);
  if (sold.length) return { error: 'sold', slugs: sold };
  return { pieces };
}

// Sales tax for these pieces shipped to this address. Only states where the
// studio is registered are asked of Stripe Tax (each ask costs a few cents);
// everywhere else the tax is zero.
async function taxFor(pieces, address, ship) {
  const subtotal = pieces.reduce((t, p) => t + cents(p.price), 0);
  const shipping = cents(ship.price);
  const state = stateCode(address?.state);
  if (!taxStates().includes(state)) return { subtotal, shipping, tax: 0, total: subtotal + shipping, calculation: null };
  const calc = await stripe('POST', '/v1/tax/calculations', {
    currency: 'usd',
    line_items: pieces.map((p) => ({ amount: cents(p.price), reference: p.slug, tax_behavior: 'exclusive' })),
    // Stripe Tax knows when shipping is taxed (in California a separately
    // charged postage cost is not).
    shipping_cost: { amount: shipping },
    customer_details: {
      address: {
        line1: address.line1 || undefined,
        city: address.city || undefined,
        state,
        postal_code: address.postal_code || undefined,
        country: 'US',
      },
      address_source: 'shipping',
    },
  });
  return { subtotal, shipping, tax: calc.tax_amount_exclusive, total: calc.amount_total, calculation: calc.id };
}

export async function quote(req) {
  if (!stripeKey()) return json({ error: 'off' }, 503);
  const body = await readBody(req);
  const { pieces, error } = piecesFrom(body);
  if (error) return json({ error }, 409);
  const address = body.address ?? {};
  if (address.country && !shop.countries.includes(country(address.country))) return json({ error: 'country' }, 422);
  const ship = shippingFor(pieces, body.rate);
  if (!ship) return json({ error: 'rate' }, 422);
  try {
    return json(await taxFor(pieces, address, ship));
  } catch (err) {
    await alert('express-quote', 'A shopper chose an address in Apple Pay or Google Pay and the site could not work out sales tax, so the payment sheet showed an error. Card checkout still works.', err);
    return json({ error: 'error' }, 502);
  }
}

// The tax the buyer saw must be for these exact pieces and this address.
async function checkCalculation(id, pieces, address, shipping) {
  if (!/^taxcalc_[A-Za-z0-9]+$/.test(id)) return null;
  const [calc, items] = await Promise.all([
    stripe('GET', `/v1/tax/calculations/${id}`),
    stripe('GET', `/v1/tax/calculations/${id}/line_items`, { limit: 100 }),
  ]);
  const want = pieces.map((p) => `${p.slug}:${cents(p.price)}`).sort().join(',');
  const have = items.data.map((l) => `${l.reference}:${l.amount}`).sort().join(',');
  const where = calc.customer_details?.address ?? {};
  const ok =
    want === have &&
    calc.currency === 'usd' &&
    (calc.shipping_cost?.amount ?? 0) === shipping &&
    stateCode(where.state) === stateCode(address.state) &&
    zip5(where.postal_code) === zip5(address.postal_code);
  return ok ? calc : null;
}

export async function pay(req) {
  if (!stripeKey()) return json({ error: 'off' }, 503);
  const body = await readBody(req);
  const { pieces, error, slugs: soldSlugs } = piecesFrom(body);
  if (error) return json({ error, slugs: soldSlugs ?? [] }, 409);
  const slugs = pieces.map((p) => p.slug);
  const ship = body.shipping ?? {};
  const address = { ...(ship.address ?? {}) };
  address.state = stateCode(address.state);
  address.country = country(address.country);
  if (!address.line1 || !address.postal_code || !shop.countries.includes(address.country)) {
    return json({ error: 'address' }, 422);
  }
  const method = shippingFor(pieces, body.rate);
  if (!method) return json({ error: 'total' }, 409);
  const shipping = cents(method.price);

  try {
    // Is every piece still free? Same rules as Buy now.
    const { sold, open, stale } = await stock();
    const soldNow = slugs.filter((s) => sold.includes(s));
    if (soldNow.length) return json({ error: 'sold', slugs: soldNow }, 409);
    const mine = (req.headers.get('cookie') ?? '').match(new RegExp(`${COOKIE}=([^;]+)`))?.[1];
    const pending = open.filter((s) => s.slugs.some((x) => slugs.includes(x)));
    const others = pending.filter((s) => s.id !== mine);
    if (others.length) {
      return json({ error: 'held', slugs: slugs.filter((x) => others.some((s) => s.slugs.includes(x))) }, 409);
    }
    // This buyer also had a Stripe checkout page open for these pieces:
    // close it, so the same pieces can't be paid for twice.
    for (const own of pending) await stripe('POST', `/v1/checkout/sessions/${own.id}/expire`).catch(() => {});
    // Older checkout pages past the 4 minute hold: close them (first come,
    // first served). If one was paid just now, the piece has sold.
    if (!(await releaseStale(stale, slugs))) {
      return json({ error: 'sold', slugs: slugs.filter((x) => stale.some((s) => s.slugs.includes(x))) }, 409);
    }

    // Sales tax: use the amount the buyer saw in the sheet, after checking
    // it was worked out for these pieces and this address.
    const taxable = taxStates().includes(address.state);
    let amount = pieces.reduce((t, p) => t + cents(p.price), 0) + shipping;
    let calc = null;
    if (taxable) {
      calc = await checkCalculation(String(body.calculation ?? ''), pieces, address, shipping);
      if (!calc) return json({ error: 'total' }, 409);
      amount = calc.amount_total;
    }
    if (Number(body.total) !== amount) return json({ error: 'total', total: amount }, 409);

    const names = pieces.map((p) => `${p.name} No. ${p.number}`);
    // Priority orders say so first, so they stand out in the Stripe app.
    const description = (method.id === 'priority' ? 'PRIORITY MAIL: ' : '') + names.join(', ');
    // No shipping address here: Stripe.js adds the one from Apple Pay or
    // Google Pay when the payment is confirmed, and refuses to change one
    // that the server already set.
    const intent = await stripe(
      'POST',
      '/v1/payment_intents',
      {
        amount,
        currency: 'usd',
        automatic_payment_methods: { enabled: true },
        receipt_email: body.email || undefined,
        description: description.slice(0, 1000),
        metadata: {
          source: 'milzy-site',
          express: '1',
          shipping: method.id,
          shipping_label: method.name,
          shipping_amount: String(shipping),
          slug: slugs[0],
          slugs: slugs.join(','),
          numbers: pieces.map((p) => p.number).join(','),
          tax: String(calc ? calc.tax_amount_exclusive : 0),
          email: body.email || undefined,
          phone: body.phone || undefined,
          // A link to each piece's page (with its photos), shown in Stripe.
          ...piecePages(pieces, new URL(req.url).origin),
        },
        hooks: calc ? { inputs: { tax: { calculation: calc.id } } } : undefined,
      },
      TAX_HOOKS_VERSION,
    );
    return json({ clientSecret: intent.client_secret, id: intent.id });
  } catch (err) {
    await alert('express-pay', 'A shopper approved an Apple Pay or Google Pay payment but the site could not start it, so they were not charged and saw a "try again" message.', err);
    return json({ error: 'error' }, 502);
  }
}
