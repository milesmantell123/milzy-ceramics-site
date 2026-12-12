// Every 10 minutes: turn off Etsy listings for pieces sold on the site, and
// note pieces that sold on Etsy so the site shows them as sold. Anything
// that goes wrong is emailed to the studio (see lib/alert.mjs).
//
// When the list of sold pieces changes, it also asks Netlify to rebuild the
// site, so pages, article captions and Google's data show the piece as sold
// (needs NETLIFY_BUILD_HOOK in Netlify's environment variables; without it
// the pages still mark sold pieces in the browser).
import { getStore } from '@netlify/blobs';
import { alert } from '../lib/alert.mjs';
import { etsyConfigured, sync } from '../lib/etsy.mjs';
import { siteStock, stripeKey } from '../lib/stripe.mjs';

export default async () => {
  if (!etsyConfigured()) return;
  try {
    const { sold } = stripeKey() ? await siteStock() : { sold: [] };
    const result = await sync(sold);
    console.log(JSON.stringify(result));
    await rebuildIfSoldChanged([...sold, ...(result.etsySold ?? [])]);
    if (!result.connected && result.log.length) {
      await alert(
        'etsy-disconnected',
        'A piece sold on the website but its Etsy listing could not be turned off, because Etsy is no longer connected. Turn the listing off on Etsy by hand, then reconnect at https://milzyceramics.com/api/etsy/connect.',
        result.log.join('; '),
      );
    }
  } catch (err) {
    await alert(
      'etsy-sync',
      'The Etsy sync failed. Until it works again, a piece sold on the website stays listed on Etsy, and an Etsy sale does not show as sold on the website.',
      err,
    );
  }
};

async function rebuildIfSoldChanged(list) {
  const hook = process.env.NETLIFY_BUILD_HOOK;
  if (!hook) return;
  const now = [...new Set(list)].sort().join(',');
  const store = getStore('site-rebuild');
  const before = await store.get('sold');
  await store.set('sold', now);
  if (before === null || before === now) return; // first run, or nothing new
  try {
    const res = await fetch(hook, { method: 'POST', body: '{}' });
    console.log(`Sold pieces changed, rebuild requested (${res.status})`);
  } catch (err) {
    console.error('Rebuild request failed', err);
  }
}

export const config = { schedule: '*/10 * * * *' };
