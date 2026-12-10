// A small Stripe client for the checkout functions. It talks to the Stripe
// API directly, so the site needs no extra packages. The secret key lives
// only in Netlify's environment settings (STRIPE_SECRET_KEY), never in code.
import pieces from '../../src/data/pieces.json' with { type: 'json' };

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
export async function stock() {
  const [complete, open] = await Promise.all([sessions('complete'), sessions('open', 300)]);
  return {
    sold: [...new Set(complete.flatMap((s) => s.slugs))],
    open,
  };
}
