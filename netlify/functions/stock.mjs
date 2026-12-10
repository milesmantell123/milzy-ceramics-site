// The site's pages are built ahead of time, so they ask here which pieces
// have sold on the site since. Answers are cached for 20 seconds.
import { stock, stripeKey } from '../lib/stripe.mjs';

export default async () => {
  let body = { sold: [], held: [] };
  if (stripeKey()) {
    try {
      const { sold, open } = await stock();
      body = { sold, held: [...new Set(open.map((s) => s.metadata.slug))] };
    } catch (err) {
      console.error(err);
    }
  }
  return Response.json(body, {
    headers: {
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=20, stale-while-revalidate=40',
    },
  });
};

export const config = { path: '/api/stock' };
