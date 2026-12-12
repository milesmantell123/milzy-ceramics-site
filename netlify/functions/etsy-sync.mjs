// Every 10 minutes: turn off Etsy listings for pieces sold on the site, and
// note pieces that sold on Etsy so the site shows them as sold.
import { etsyConfigured, sync } from '../lib/etsy.mjs';
import { siteStock, stripeKey } from '../lib/stripe.mjs';

export default async () => {
  if (!etsyConfigured()) return;
  const { sold } = stripeKey() ? await siteStock() : { sold: [] };
  const result = await sync(sold);
  console.log(JSON.stringify(result));
};

export const config = { schedule: '*/10 * * * *' };
