// Every 10 minutes: email the studio about any new sale on the site (with
// the piece's photo, see lib/sale-email.mjs), turn off Etsy listings for pieces sold on the site, and
// note pieces that sold on Etsy so the site shows them as sold. Anything
// that goes wrong is emailed to the studio (see lib/alert.mjs), but only once
// it has failed 3 runs in a row (about 30 minutes): Etsy has short outages
// that fix themselves, and those aren't worth an email. A lost Etsy
// connection is emailed straight away, since only Miles can fix it.
//
// When the list of sold pieces changes, it also asks Netlify to rebuild the
// site, so pages, article captions and Google's data show the piece as sold
// (needs NETLIFY_BUILD_HOOK in Netlify's environment variables; without it
// the pages still mark sold pieces in the browser).
import { getStore } from '@netlify/blobs';
import { alert } from '../lib/alert.mjs';
import { etsyConfigured, sync } from '../lib/etsy.mjs';
import { notifyRecentSales } from '../lib/sale-email.mjs';
import { siteStock, stripeKey } from '../lib/stripe.mjs';

export default async () => {
  // Sale emails first, and on their own: an Etsy problem must not stop them.
  try {
    const sent = await notifyRecentSales();
    if (sent) console.log(`Sale emails sent: ${sent}`);
  } catch (err) {
    console.error('Sale emails failed', err);
  }
  if (!etsyConfigured()) return;
  try {
    const { sold } = stripeKey() ? await siteStock() : { sold: [] };
    const result = await sync(sold);
    console.log(JSON.stringify(result));
    await getStore('etsy-sync').delete('failures');
    await rebuildIfSoldChanged([...sold, ...(result.etsySold ?? [])]);
    if (!result.connected && result.log.length) {
      await alert(
        'etsy-disconnected',
        'A piece sold on the website but its Etsy listing could not be turned off, because Etsy is no longer connected. Turn the listing off on Etsy by hand, then reconnect at https://milzyceramics.com/api/etsy/connect.',
        result.log.join('; '),
      );
    }
  } catch (err) {
    if (err?.disconnected) {
      await alert(
        'etsy-disconnected',
        'Etsy is no longer connected to the website. Until you reconnect, a piece sold on the website stays listed on Etsy. To fix it, sign in to Etsy, then open https://milzyceramics.com/api/etsy/connect and press Allow.',
        err,
      );
      return;
    }
    const failures = await countFailure();
    console.error(`Etsy sync failed (${failures} in a row)`, err);
    if (failures < ALERT_AFTER) return;
    await alert(
      'etsy-sync',
      'The Etsy sync has been failing for over 30 minutes. Until it works again, a piece sold on the website stays listed on Etsy, and an Etsy sale does not show as sold on the website.',
      err,
    );
  }
};

const ALERT_AFTER = 3; // failed runs in a row before emailing

async function countFailure() {
  try {
    const store = getStore('etsy-sync');
    const n = ((await store.get('failures', { type: 'json' })) ?? 0) + 1;
    await store.setJSON('failures', n);
    return n;
  } catch {
    return ALERT_AFTER; // can't keep count, so don't stay quiet
  }
}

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
