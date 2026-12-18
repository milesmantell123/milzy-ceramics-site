import shop from '../data/shop.json';
import { shippingOptions } from '../lib/shipping.mjs';
import { track } from './analytics';

// Apple Pay and Google Pay buttons (Stripe's Express Checkout Element), on a
// piece page and in the bag. The buyer pays in their phone's own payment
// sheet and never sees Stripe's checkout page:
//   1. the sheet opens with the pieces and the shipping choices (free
//      ground first, Priority Mail for a charge or free on bigger orders);
//   2. when they pick an address or a shipping choice, /api/express/quote
//      works out sales tax and the total;
//   3. when they approve, /api/express/pay checks the pieces are still free
//      and creates the payment, and Stripe.js finishes it here;
//   4. the thank-you page shows the order.
// Buttons only appear on devices that have Apple Pay or Google Pay set up.
// Without a publishable key in Netlify (PUBLIC_STRIPE_PUBLISHABLE_KEY) the
// site simply shows no buttons.

export type ExpressPiece = { slug: string; name: string; price: number };

type Options = {
  // Where the buttons go. Must be visible (not hidden) while Stripe loads;
  // it is hidden again if this device has no wallet.
  mount: HTMLElement;
  // The pieces being bought, read fresh each time (the bag can change).
  pieces: () => ExpressPiece[];
  // Show a short message to the buyer.
  say: (text: string) => void;
  // Some pieces just sold or are in someone else's checkout.
  onTaken?: (kind: 'sold' | 'held', slugs: string[]) => void;
  // Buttons appeared (true) or none are available here (false).
  onReady?: (shown: boolean) => void;
};

const KEY: string = import.meta.env.PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';
const TEST = KEY.startsWith('pk_test_');
const cents = (n: number) => Math.round(n * 100);

// The shipping choices for these pieces, in the sheet's own format.
type Rate = ReturnType<typeof shippingOptions>[number];
const sheetRate = (r: Rate) => ({
  id: r.id,
  displayName: r.label,
  amount: cents(r.price),
  deliveryEstimate: {
    minimum: { unit: 'business_day', value: r.minDays },
    maximum: { unit: 'business_day', value: r.maxDays },
  },
});

let loading: Promise<any> | null = null;
function loadStripe(): Promise<any> | null {
  if (!KEY) return null;
  loading ??= new Promise((resolve, reject) => {
    const w = window as any;
    if (w.Stripe) return resolve(w.Stripe(KEY));
    const s = document.createElement('script');
    s.src = 'https://js.stripe.com/v3/';
    s.async = true;
    s.onload = () => resolve(w.Stripe(KEY));
    s.onerror = reject;
    document.head.append(s);
  });
  return loading;
}

export const expressAvailable = () => !!KEY;

// Test previews only: a small line under the buttons that shows what the
// wallet is doing, so a problem on a phone can be read off the screen.
function debugLine(mount: HTMLElement) {
  if (!TEST) return (_: string) => {};
  const p = document.createElement('p');
  p.className = 'express-debug';
  p.style.cssText = 'margin:.4rem 0 0;font:12px/1.4 ui-monospace,monospace;color:#675f56;text-align:center';
  mount.after(p);
  const t0 = performance.now();
  const log = (msg: string) => {
    p.textContent = `${p.textContent ? p.textContent + ' · ' : 'test: '}${msg} ${((performance.now() - t0) / 1000).toFixed(1)}s`;
  };
  addEventListener('error', (e) => log(`error ${e.message}`));
  addEventListener('unhandledrejection', (e) => log(`rejected ${String((e as PromiseRejectionEvent).reason?.message ?? e.reason)}`));
  return log;
}

export async function mountExpress(o: Options) {
  const debug = debugLine(o.mount);
  debug('loading');
  const stripe = await loadStripe()?.catch(() => null);
  debug(stripe ? 'stripe' : 'no stripe');
  if (!stripe) return o.onReady?.(false), null;

  // The pieces only. The first shipping choice is always free, so this is
  // also the opening total of the sheet.
  const total = () => o.pieces().reduce((t, p) => t + cents(p.price), 0);
  const rates = () => shippingOptions(shop, total() / 100);
  const elements = stripe.elements({
    mode: 'payment',
    amount: Math.max(total(), 50),
    currency: 'usd',
    appearance: { variables: { borderRadius: '999px' } },
  });
  const ece = elements.create('expressCheckout', {
    buttonHeight: 52,
    buttonType: { applePay: 'buy', googlePay: 'buy' },
    buttonTheme: { applePay: 'black', googlePay: 'black' },
    layout: { maxColumns: 1, overflow: 'never' },
    // Only the two wallets on the live site. Test previews also show Link,
    // so a payment can be tried on a computer with no wallet set up.
    paymentMethods: {
      applePay: 'auto',
      googlePay: 'auto',
      link: TEST ? 'auto' : 'never',
      paypal: 'never',
      amazonPay: 'never',
      klarna: 'never',
    },
    // The name shown in the Apple Pay sheet. Stripe only accepts this here,
    // not when the button is tapped.
    business: { name: 'Milzy Ceramics' },
    emailRequired: true,
    phoneNumberRequired: true,
    shippingAddressRequired: true,
    allowedShippingCountries: ['US'],
    shippingRates: rates().map(sheetRate),
  });

  // The latest tax quote for the address picked in the sheet.
  let quote: { total: number; tax: number; calculation: string | null } | null = null;
  // The shipping choice and address picked in the sheet so far.
  let rate = 'ground';
  let address: any = null;
  const lines = () => o.pieces().map((p) => ({ name: p.name, amount: cents(p.price) }));
  const slugs = () => o.pieces().map((p) => p.slug);

  ece.on('loaderror', (e: any) => debug(`loaderror ${e?.error?.message ?? ''}`));
  ece.on('ready', ({ availablePaymentMethods }: any) => {
    debug(`ready ${Object.keys(availablePaymentMethods ?? {}).filter((k) => availablePaymentMethods[k]).join('+') || 'none'}`);
    const shown = !!availablePaymentMethods && Object.values(availablePaymentMethods).some(Boolean);
    o.mount.hidden = !shown;
    o.mount.classList.toggle('is-shown', shown);
    o.mount.classList.remove('is-expected');
    o.onReady?.(shown);
  });

  ece.on('click', (event: any) => {
    // Apple Pay only opens if this answers at once, inside the tap: no
    // other work here (the amount is kept current by update()).
    quote = null;
    address = null;
    const list = rates();
    rate = list[0].id;
    debug(`click ${event.expressPaymentType ?? ''}`);
    event.resolve({ lineItems: lines(), shippingRates: list.map(sheetRate) });
    debug('resolved');
    // After the sheet is open, so Apple Pay isn't held up.
    track('begin_checkout', o.pieces(), { payment_type: event.expressPaymentType ?? 'wallet' });
  });

  // Ask the server for tax and the total for the address and shipping
  // choice picked so far. Returns the line items to show, or null.
  const requote = async () => {
    const r = await fetch('/api/express/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slugs: slugs(), address, rate }),
    });
    if (!r.ok) return debug(`quote ${r.status}`), null;
    quote = await r.json();
    elements.update({ amount: quote!.total });
    return [...lines(), ...(quote!.tax ? [{ name: 'Sales tax', amount: quote!.tax }] : [])];
  };

  ece.on('shippingaddresschange', async (event: any) => {
    debug(`address ${event.address?.state ?? ''}`);
    address = event.address;
    try {
      const lineItems = await requote();
      if (!lineItems) return event.reject();
      event.resolve({ lineItems });
    } catch {
      event.reject();
    }
  });

  ece.on('shippingratechange', async (event: any) => {
    rate = event.shippingRate?.id ?? 'ground';
    debug(`rate ${rate}`);
    try {
      if (!address) {
        // No address yet (tax needs one): pieces plus shipping for now.
        const pick = rates().find((r) => r.id === rate);
        quote = null;
        elements.update({ amount: total() + cents(pick?.price ?? 0) });
        return event.resolve({ lineItems: lines() });
      }
      const lineItems = await requote();
      if (!lineItems) return event.reject();
      event.resolve({ lineItems });
    } catch {
      event.reject();
    }
  });

  ece.on('cancel', () => {
    debug('cancel');
    quote = null;
    address = null;
    rate = rates()[0].id;
    elements.update({ amount: Math.max(total(), 50) });
  });

  ece.on('confirm', async (event: any) => {
    debug('confirm');
    const fail = (text: string) => {
      event.paymentFailed({ reason: 'fail' });
      o.say(text);
    };
    const { error: submitError } = await elements.submit();
    if (submitError) return o.say(submitError.message ?? 'Payment couldn’t start. Please try again.');

    const ship = event.shippingAddress ?? {};
    const r = await fetch('/api/express/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slugs: slugs(),
        total: quote?.total ?? total() + cents(rates().find((r) => r.id === rate)?.price ?? 0),
        calculation: quote?.calculation ?? null,
        rate,
        email: event.billingDetails?.email ?? '',
        phone: event.billingDetails?.phone ?? '',
        shipping: { name: ship.name ?? event.billingDetails?.name ?? '', address: ship.address ?? {} },
      }),
    }).catch(() => null);
    const res = r ? await r.json().catch(() => ({})) : {};
    if (!r || !r.ok) {
      debug(`pay ${r?.status ?? 'network'} ${res.error ?? ''}`);
      if (res.error === 'sold' || res.error === 'held') {
        o.onTaken?.(res.error, res.slugs ?? []);
        return fail(
          res.error === 'sold'
            ? 'That piece has just found a home, so you were not charged.'
            : 'Someone is checking out with that piece right now, so you were not charged. If they don’t finish, it will be free again shortly.',
        );
      }
      if (res.error === 'total') return fail('The total changed while you were paying, so you were not charged. Please try again.');
      if (res.error === 'address') return fail('We ship within the US only. You were not charged.');
      return fail('Payment couldn’t start just now, so you were not charged. Please try again, or pay by card below.');
    }

    // Remember the order for the thank-you page (kept out of the address).
    try {
      sessionStorage.setItem('milzy-express', JSON.stringify({ id: res.id, secret: res.clientSecret }));
    } catch {}
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      clientSecret: res.clientSecret,
      confirmParams: { return_url: `${location.origin}/thank-you/` },
      redirect: 'if_required',
    });
    if (error) return debug(`confirmPayment ${error.code ?? error.message}`), o.say(error.message ?? 'The payment didn’t go through. You were not charged.');
    location.href = `/thank-you/?paid=${paymentIntent?.status === 'processing' ? 'processing' : 'express'}`;
  });

  ece.mount(o.mount);

  return {
    // Call when the pieces change (the bag).
    update() {
      const n = total();
      if (n > 0) elements.update({ amount: n });
    },
  };
}
