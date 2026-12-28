// A small Stripe client for the checkout functions. It talks to the Stripe
// API directly, so the site needs no extra packages. The secret key lives
// only in Netlify's environment settings (STRIPE_SECRET_KEY), never in code.
import pieces from '../../src/data/pieces.json' with { type: 'json' };
import { etsySold } from './etsy.mjs';

const API = process.env.STRIPE_API_BASE || 'https://api.stripe.com';

export const stripeKey = () => process.env.STRIPE_SECRET_KEY || '';

export const findPiece = (slug) => pieces.find((p) => p.slug === slug);

// Payment metadata with a link to each piece's page, so the Stripe app shows
// where to see the photo: { piece_1: 'https://…/collection/<slug>/', … }.
export const piecePages = (list, origin) =>
  Object.fromEntries(list.map((p, i) => [`piece_${i + 1}`, new URL(`/collection/${p.slug}/`, origin).href]));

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

// version: only for calls that need a newer Stripe feature (Apple Pay /
// Google Pay payments use Stripe Tax hooks, added in 2025-11-17.clover).
export async function stripe(method, path, params, version = '2024-06-20') {
  const body = params ? encode(params).join('&') : undefined;
  const url = method === 'GET' && body ? `${API}${path}?${body}` : `${API}${path}`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${stripeKey()}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Stripe-Version': version,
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

// Apple Pay / Google Pay payments made straight from a piece page or the
// bag. They skip Stripe's checkout page, so they are payments, not checkouts.
async function expressPayments(max = 1000) {
  const all = [];
  let starting_after;
  while (all.length < max) {
    const page = await stripe('GET', '/v1/payment_intents', { limit: 100, starting_after });
    all.push(...page.data);
    if (!page.has_more || page.data.length === 0) break;
    starting_after = page.data[page.data.length - 1].id;
  }
  return all
    .filter((p) => p.metadata?.source === 'milzy-site' && p.metadata?.express === '1' && p.metadata?.slugs)
    .map((p) => ({ ...p, slugs: p.metadata.slugs.split(',').filter(Boolean) }));
}

// An express payment that is going through right now (a bank check or
// card approval in progress) holds its pieces for a few minutes.
const EXPRESS_HOLD_SECONDS = 10 * 60;
const inFlight = (p) =>
  ['processing', 'requires_action', 'requires_capture'].includes(p.status) &&
  Date.now() / 1000 - p.created < EXPRESS_HOLD_SECONDS;

// How long an open Stripe checkout page keeps its pieces from other buyers.
// Stripe keeps the page itself open for 30 minutes (its shortest), but after
// this the pieces are first come, first served again: the next buyer who
// checks out closes the older page (see releaseStale), so it can't be paid.
export const HOLD_SECONDS = 4 * 60;

// Pieces bought on the site (sold) and pieces someone is paying for right
// now (open: held for HOLD_SECONDS; stale: older checkout pages still open).
// Pieces that sold on Etsy (found by the Etsy sync) count as sold too.
export async function stock() {
  const [{ sold, open, stale }, onEtsy] = await Promise.all([siteStock(), etsySold()]);
  return { sold: [...new Set([...sold, ...onEtsy])], open, stale };
}

// Close older checkout pages (past the hold) that hold any of these pieces,
// so only the buyer checking out now can pay for them. Returns false if one
// of those pages was paid in the meantime (Stripe won't close a paid page):
// then the piece has just sold.
export async function releaseStale(stale, slugs) {
  const mine = stale.filter((s) => s.slugs.some((x) => slugs.includes(x)));
  const closed = await Promise.all(
    mine.map((s) =>
      stripe('POST', `/v1/checkout/sessions/${s.id}/expire`)
        .then(() => true)
        .catch(async () => {
          // Already closed is fine; paid is not.
          const now = await stripe('GET', `/v1/checkout/sessions/${s.id}`).catch(() => null);
          return now?.status !== 'complete';
        }),
    ),
  );
  return closed.every(Boolean);
}

// Only what happened on the site, from Stripe.
export async function siteStock() {
  const [complete, open, refunded, express] = await Promise.all([
    sessions('complete'),
    sessions('open', 300),
    refundedTotals(),
    expressPayments(),
  ]);
  // A fully refunded order puts its pieces back on sale.
  const kept = complete.filter((s) => !(s.payment_intent && (refunded.get(s.payment_intent) ?? 0) >= s.amount_total));
  const paid = express.filter((p) => p.status === 'succeeded' && (refunded.get(p.id) ?? 0) < p.amount_received);
  // Express payments in progress count as open checkouts (no url to reopen).
  const paying = express.filter(inFlight).map((p) => ({ id: p.id, slugs: p.slugs }));
  const now = Date.now() / 1000;
  const fresh = open.filter((s) => now - s.created < HOLD_SECONDS);
  return {
    sold: [...new Set([...kept, ...paid].flatMap((s) => s.slugs))],
    open: [...fresh, ...paying],
    stale: open.filter((s) => now - s.created >= HOLD_SECONDS).map((s) => ({ id: s.id, slugs: s.slugs })),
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
