// One function for the whole shop, so a visit to any piece keeps it warm
// and Buy now doesn't wait for a cold start.
//   /api/checkout  start a Stripe checkout for one piece or a whole bag
//   /api/stock     which pieces have sold, or are in someone's checkout
//   /api/order     order details for the thank-you page
//   /api/express/quote, /api/express/pay  Apple Pay / Google Pay (express.mjs)
//   /api/warm      does nothing; pages call it so the function is ready
//   /feeds/google.xml  the product feed for Google Shopping (feed.mjs)
//   /api/etsy/...  connect the Etsy shop once, and check the sync (etsy.mjs)
import { checkout } from '../lib/checkout.mjs';
import { order } from '../lib/order.mjs';
import { pay, quote } from '../lib/express.mjs';
import { stock, stripeKey } from '../lib/stripe.mjs';
import { callback, connect, status } from '../lib/etsy.mjs';
import { googleFeed } from '../lib/feed.mjs';
import { alert } from '../lib/alert.mjs';

async function stockResponse() {
  let body = { sold: [], held: [] };
  if (stripeKey()) {
    try {
      const { sold, open } = await stock();
      body = { sold, held: [...new Set(open.flatMap((s) => s.slugs))] };
    } catch (err) {
      await alert('stock', 'The website could not ask Stripe which pieces have sold. Until this works, a piece sold in the last few days may still look available on the website.', err);
    }
  }
  return Response.json(body, {
    headers: {
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=20, stale-while-revalidate=40',
    },
  });
}

export default async (req) => {
  const path = new URL(req.url).pathname.replace(/\/$/, '');
  if (path === '/api/checkout') return checkout(req);
  if (path === '/api/order') return order(req);
  if (path === '/api/express/quote' && req.method === 'POST') return quote(req);
  if (path === '/api/express/pay' && req.method === 'POST') return pay(req);
  if (path === '/api/stock') return stockResponse();
  if (path === '/feeds/google.xml') return googleFeed();
  if (path === '/api/etsy/connect') return connect(req);
  if (path === '/api/etsy/callback') return callback(req);
  if (path === '/api/etsy/status') return Response.json(await status(), { headers: { 'Cache-Control': 'no-store' } });
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
};

export const config = {
  path: ['/api/checkout', '/api/stock', '/api/order', '/api/warm', '/api/express/quote', '/api/express/pay', '/api/etsy/connect', '/api/etsy/callback', '/api/etsy/status', '/feeds/google.xml'],
};
