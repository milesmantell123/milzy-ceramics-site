// A small Stripe client for the checkout functions. It talks to the Stripe
// API directly, so the site needs no extra packages. The secret key lives
// only in Netlify's environment settings (STRIPE_SECRET_KEY), never in code.
import pieces from '../../src/data/pieces.json' with { type: 'json' };
import { etsySold } from './etsy.mjs';

const API = process.env.STRIPE_API_BASE || 'https://api.stripe.com';

export const stripeKey = () => process.env.STRIPE_SECRET_KEY || '';

export const findPiece = (slug) => pieces.find((p) => p.slug === slug);

// Stripe wants form encoding with brackets for nested values.
function encode(obj, prefix, out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') encode(v, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out;
}

export async function stripe(method, path, params) {
  const body = params ? encode(params).join('&') : undefined;
  const url = method === 'GET' && body ? `${API}${path}?${body}` : `${API}${path}`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${stripeKey()}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Stripe-Version': '2024-06-20',
    },
    body: method === 'GET' ? undefined : body,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Stripe ${res.status}: ${data?.error?.message ?? 'error'}`);
  return data;
}

// Every checkout made through the site, in one status (open or complete).
async function sessions(status, max = 1000) {
  const all = [];
  let starting_after;
  while (all.length < max) {
    const page = await stripe('GET', '/v1/checkout/sessions', { status, limit: 100, starting_after });
    all.push(...page.data);
    if (!page.has_more || page.data.length === 0) break;
    starting_after = page.data[page.data.length - 1].id;
  }
  return all
    .filter((s) => s.metadata?.source === 'milzy-site' && (s.metadata?.slugs || s.metadata?.slug))
    .map((s) => ({ ...s, slugs: sessionSlugs(s) }));
}

// The pieces in a checkout: several when bought from the bag, one from Buy now.
export const sessionSlugs = (s) => (s.metadata?.slugs ? s.metadata.slugs.split(',') : [s.metadata?.slug]).filter(Boolean);

// Pieces bought on the site (sold) and pieces someone is paying for right
// now (held for up to 30 minutes, while their checkout page is open).
// Pieces that sold on Etsy (found by the Etsy sync) count as sold too.
export async function stock() {
  const [{ sold, open }, onEtsy] = await Promise.all([siteStock(), etsySold()]);
  return { sold: [...new Set([...sold, ...onEtsy])], open };
}

// Only what happened on the site, from Stripe.
export async function siteStock() {
  const [complete, open, refunded] = await Promise.all([sessions('complete'), sessions('open', 300), refundedTotals()]);
  // A fully refunded order puts its pieces back on sale.
  const kept = complete.filter((s) => !(s.payment_intent && (refunded.get(s.payment_intent) ?? 0) >= s.amount_total));
  return {
    sold: [...new Set(kept.flatMap((s) => s.slugs))],
    open,
  };
}

// How much has been refunded on each payment, from Stripe's list of refunds.
async function refundedTotals(max = 1000) {
  const totals = new Map();
  let starting_after;
  let seen = 0;
  while (seen < max) {
    const page = await stripe('GET', '/v1/refunds', { limit: 100, starting_after });
    for (const r of page.data) {
      if (r.status === 'failed' || r.status === 'canceled' || !r.payment_intent) continue;
      totals.set(r.payment_intent, (totals.get(r.payment_intent) ?? 0) + r.amount);
    }
    seen += page.data.length;
    if (!page.has_more || page.data.length === 0) break;
    starting_after = page.data[page.data.length - 1].id;
  }
  return totals;
}
