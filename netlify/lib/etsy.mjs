// Keeps the site and the Etsy shop from selling the same piece twice.
//
//   Sold on the site  -> its Etsy listing is turned off (made inactive).
//   Gone from Etsy    -> the piece shows as sold on the site.
//
// Needs ETSY_API_KEY (the app's keystring) and ETSY_SHARED_SECRET in Netlify,
// and a one-time "Connect Etsy" at /api/etsy/connect so the site may edit
// listings. Tokens and the sync results live in Netlify Blobs.
import { getStore } from '@netlify/blobs';
import pieces from '../../src/data/pieces.json' with { type: 'json' };
import { alert } from './alert.mjs';

const API = 'https://api.etsy.com/v3';
const SHOP_NAME = 'MilzyCeramics';
const SCOPES = 'listings_r listings_w shops_r';

export const etsyConfigured = () => !!(process.env.ETSY_API_KEY && process.env.ETSY_SHARED_SECRET);
const apiKey = () => `${process.env.ETSY_API_KEY}:${process.env.ETSY_SHARED_SECRET}`;
const store = () => globalThis.__etsyTestStore ?? getStore('etsy-sync'); // test hook

export const listingId = (piece) => (String(piece.etsy ?? '').match(/listing\/(\d+)/) ?? [])[1];

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const callbackUrl = (req) => `${new URL(req.url).origin}/api/etsy/callback`;

// Etsy's servers sometimes answer with a brief "Server Error" (a 5xx) or
// "slow down" (429). Those pass in seconds, so try again a couple of times
// before giving up. Any other answer comes back straight away.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const retryDelays = () => globalThis.__etsyTestRetryDelays ?? [2000, 5000]; // test hook

async function fetchWithRetry(url, init) {
  const delays = retryDelays();
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, init);
    } catch (err) {
      if (attempt >= delays.length) throw err; // network hiccup
    }
    if (res && res.status < 500 && res.status !== 429) return res;
    if (attempt >= delays.length) return res;
    await wait(delays[attempt]);
  }
}

async function etsy(method, path, { token, body } = {}) {
  const headers = { 'x-api-key': apiKey() };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  const res = await fetchWithRetry(`${API}${path}`, { method, headers, body: body ? new URLSearchParams(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Etsy ${res.status} ${path}: ${data.error ?? JSON.stringify(data).slice(0, 200)}`);
  return data;
}

// Step 1 of connecting: send Miles to Etsy to approve the site.
// Anyone can open this address, so it only works while the shop is not
// connected (the first time, or after Etsy stops accepting the saved
// connection). Otherwise a stranger could swap in their own Etsy account.
export async function connect(req) {
  if (!etsyConfigured()) return page('Add ETSY_API_KEY and ETSY_SHARED_SECRET in Netlify first.', 500);
  const saved = await store().get('tokens', { type: 'json' });
  if (saved && !saved.broken) return page('Etsy is already connected, so there is nothing to do here.', 403);
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const state = b64url(crypto.getRandomValues(new Uint8Array(16)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  await store().setJSON('pkce', { verifier, state, at: Date.now() });
  const url = new URL('https://www.etsy.com/oauth/connect');
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.ETSY_API_KEY,
    redirect_uri: callbackUrl(req),
    scope: SCOPES,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  return Response.redirect(url, 302);
}

// Step 2: Etsy sends Miles back here with a code, which becomes tokens.
export async function callback(req) {
  const q = new URL(req.url).searchParams;
  const saved = await store().get('pkce', { type: 'json' });
  if (!saved || q.get('state') !== saved.state || Date.now() - saved.at > 15 * 60_000) {
    return page('That link expired. Open /api/etsy/connect and try again.', 400);
  }
  if (!q.get('code')) return page(`Etsy didn't connect: ${q.get('error_description') ?? q.get('error') ?? 'no code'}.`, 400);
  const res = await fetch(`${API}/public/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: process.env.ETSY_API_KEY,
      redirect_uri: callbackUrl(req),
      code: q.get('code'),
      code_verifier: saved.verifier,
    }),
  });
  const data = await res.json();
  if (!res.ok) return page(`Etsy refused the connection: ${data.error_description ?? data.error}.`, 400);
  // Only the Milzy Ceramics shop owner's Etsy account may connect. Etsy
  // access tokens start with the user's id.
  try {
    const shop = await etsy('GET', `/application/shops/${await shopId()}`);
    const userId = String(data.access_token).split('.')[0];
    if (String(shop.user_id) !== userId) {
      await alert('etsy-wrong-account', 'Someone tried to connect an Etsy account that does not own the Milzy Ceramics shop. It was refused and nothing changed.');
      return page('That Etsy account does not own the Milzy Ceramics shop, so it was not connected.', 403);
    }
  } catch (err) {
    return page(`Could not check the Etsy account: ${err.message}. Try again in a minute.`, 502);
  }
  await saveTokens(data);
  await store().delete('pkce');
  return page('Etsy is connected. The site and your Etsy shop now stay in sync every 10 minutes. You can close this page.');
}

async function saveTokens(t) {
  await store().setJSON('tokens', {
    access: t.access_token,
    refresh: t.refresh_token,
    expires: Date.now() + (t.expires_in - 120) * 1000,
  });
}

async function accessToken() {
  const t = await store().get('tokens', { type: 'json' });
  if (!t || t.broken) return null;
  if (Date.now() < t.expires) return t.access;
  const res = await fetchWithRetry(`${API}/public/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: process.env.ETSY_API_KEY, refresh_token: t.refresh }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // A refused refresh token means the connection is gone for good: let
    // /api/etsy/connect work again so Miles can reconnect.
    if (res.status === 400 || res.status === 401) {
      await store().setJSON('tokens', { ...t, broken: true });
      throw Object.assign(new Error(`Etsy refused the saved connection: ${data.error_description ?? data.error ?? res.status}`), { disconnected: true });
    }
    throw new Error(`Etsy token refresh failed: ${data.error_description ?? data.error ?? res.status}`);
  }
  await saveTokens(data);
  return data.access_token;
}

async function shopId() {
  if (process.env.ETSY_SHOP_ID) return process.env.ETSY_SHOP_ID;
  const cached = await store().get('shop-id');
  if (cached) return cached;
  const data = await etsy('GET', `/application/shops?shop_name=${SHOP_NAME}`);
  const shop = data.results?.find((s) => s.shop_name?.toLowerCase() === SHOP_NAME.toLowerCase());
  if (!shop) throw new Error('Etsy shop not found');
  await store().set('shop-id', String(shop.shop_id));
  return String(shop.shop_id);
}

async function activeListingIds(shop) {
  const ids = new Set();
  for (let offset = 0; offset < 2000; offset += 100) {
    const page = await etsy('GET', `/application/shops/${shop}/listings/active?limit=100&offset=${offset}`);
    for (const l of page.results ?? []) ids.add(String(l.listing_id));
    if (!page.results || page.results.length < 100) break;
  }
  return ids;
}

// Pieces that have left Etsy (sold there), as saved by the last sync.
export async function etsySold() {
  if (!etsyConfigured()) return [];
  try {
    return (await store().get('etsy-sold', { type: 'json' })) ?? [];
  } catch (err) {
    console.error(err);
    return [];
  }
}

// One pass, run every 10 minutes. siteSold is the list of slugs bought on
// the site (from Stripe); pass it in to avoid a circular import.
export async function sync(siteSold = []) {
  if (!etsyConfigured()) return { skipped: 'not configured' };
  const s = store();
  const shop = await shopId();
  const active = await activeListingIds(shop);
  const deactivated = new Set((await s.get('deactivated', { type: 'json' })) ?? []);
  const log = [];

  // Site sales: turn off the Etsy listing.
  const token = await accessToken();
  for (const slug of siteSold) {
    const piece = pieces.find((p) => p.slug === slug);
    const id = piece && listingId(piece);
    if (!id || !active.has(id)) continue;
    if (!token) {
      log.push(`needs Etsy connect to turn off ${id} (${slug})`);
      continue;
    }
    await etsy('PATCH', `/application/shops/${shop}/listings/${id}`, { token, body: { state: 'inactive' } });
    deactivated.add(id);
    active.delete(id);
    log.push(`turned off Etsy listing ${id} (${slug}, sold on the site)`);
  }

  // Etsy sales: a piece whose listing is no longer active has sold there.
  // Listings the site turned off itself don't count. If Etsy returns no
  // active listings at all, assume a hiccup and change nothing.
  let gone = (await s.get('etsy-sold', { type: 'json' })) ?? [];
  if (active.size > 0) {
    gone = pieces
      .filter((p) => !p.sold && !siteSold.includes(p.slug))
      .filter((p) => {
        const id = listingId(p);
        return id && !active.has(id) && !deactivated.has(id);
      })
      .map((p) => p.slug);
  }

  await s.setJSON('deactivated', [...deactivated]);
  await s.setJSON('etsy-sold', gone);
  const result = { at: new Date().toISOString(), active: active.size, etsySold: gone, log, connected: !!token };
  await s.setJSON('last-run', result);
  return result;
}

// A public health check: whether the sync is connected and when it last
// ran, without the details.
export async function status() {
  if (!etsyConfigured()) return { configured: false };
  const s = store();
  const tokens = await s.get('tokens', { type: 'json' });
  const last = await s.get('last-run', { type: 'json' });
  return {
    configured: true,
    connected: !!tokens && !tokens.broken,
    lastRun: last?.at ?? null,
  };
}

function page(message, status = 200) {
  const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Etsy sync</title>
<body style="font-family:Georgia,serif;background:#f4eee4;color:#241f1b;display:grid;place-items:center;min-height:90vh;margin:0;padding:24px">
<p style="max-width:32rem;font-size:1.25rem;line-height:1.5">${message.replace(/</g, '&lt;')}</p>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
