// Pieces that have sold since pieces.json was last edited: bought on the
// site through Stripe, or sold on Etsy (found by the Etsy sync). The live
// shop answers at /api/stock. Read once per build on Netlify, so every
// rebuild bakes sold pieces into the pages (and their Google data) without
// anyone editing pieces.json. Local builds skip it and use pieces.json alone.
const SITE = 'https://milzyceramics.com';

async function load() {
  if (process.env.NETLIFY !== 'true' && process.env.LIVE_STOCK !== 'true') return [];
  try {
    const res = await fetch(`${SITE}/api/stock`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { sold } = await res.json();
    console.log(`[live-sold] ${sold.length} piece(s) sold since pieces.json was edited`);
    return Array.isArray(sold) ? sold : [];
  } catch (err) {
    // Never fail a build over this: the pages still mark sold pieces in the browser.
    console.warn(`[live-sold] could not read ${SITE}/api/stock (${err.message}); using pieces.json only`);
    return [];
  }
}

export const liveSold = new Set(await load());
