// Product feed for the Facebook and Instagram Shop (Meta Commerce Manager).
// Meta fetches /api/meta-feed.csv on a schedule and keeps the Shop in step
// with the site: every piece in pieces.json is listed, and a piece shows as
// "out of stock" once it is marked sold in pieces.json or has sold through
// the site's Stripe checkout. Buyers tap through to the piece page and pay
// with the site's own checkout.
import pieces from '../../src/data/pieces.json' with { type: 'json' };
import fullPhotos from '../../src/data/full-photos.json' with { type: 'json' };
import { stock, stripeKey } from './stripe.mjs';

const BRAND = 'Milzy Ceramics';

const SURFACES = {
  ember: 'Ember',
  bone: 'Bone',
  char: 'Char',
  ash: 'Ash',
  oribe: 'Oribe',
  cobalt: 'Cobalt',
  tidepool: 'Tidepool',
};

// Google product categories, which Meta also reads.
const GOOGLE_CATEGORY = {
  Mugs: 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Mugs',
  'Cups & Tea': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware',
  Bowls: 'Home & Garden > Kitchen & Dining > Tableware > Dinnerware > Bowls',
  'Vases & Jars': 'Home & Garden > Decor > Vases',
  Objects: 'Home & Garden > Decor',
};

const COLUMNS = [
  'id',
  'title',
  'description',
  'availability',
  'condition',
  'price',
  'link',
  'image_link',
  'additional_image_link',
  'brand',
  'google_product_category',
  'product_type',
  'custom_label_0',
  'custom_label_1',
];

// Meta wants the feed on the shop's own domain, not a preview link.
const siteOrigin = () => (process.env.URL || 'https://milzyceramics.com').replace(/\/$/, '');

const cell = (v) => `"${String(v ?? '').replace(/\s*\n+\s*/g, ' ').replace(/"/g, '""').trim()}"`;

// The largest copy of each photo: the full-size studio photo when there is
// one, then Etsy's 1080px copy, then the site's smaller card photo.
function photos(p, origin) {
  const full = fullPhotos[p.slug] ?? {};
  const abs = (src) => (src.startsWith('/') ? `${origin}${src}` : src);
  const count = Math.max(p.images.length, p.cards.length, Object.keys(full).length);
  const list = [];
  for (let i = 0; i < count; i++) {
    const src = full[String(i + 1)] ?? p.images[i] ?? p.cards[i];
    if (src) list.push(abs(src));
  }
  return [...new Set(list)];
}

function row(p, soldOnSite, origin) {
  const surface = SURFACES[p.surface] ?? p.surface;
  const [image, ...more] = photos(p, origin);
  const sentence = (t) => (t ? (/[.!?]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`) : '');
  const details = [sentence(p.size), sentence(p.finish), 'One of one: you receive the exact piece photographed.', p.care]
    .filter(Boolean)
    .join(' ');
  return {
    id: p.slug,
    title: `${p.name} in ${surface}, Handmade Soda Fired Stoneware`.slice(0, 150),
    description: `${p.description} ${details}`.slice(0, 5000),
    availability: p.sold || soldOnSite.has(p.slug) ? 'out of stock' : 'in stock',
    condition: 'new',
    price: `${Number(p.price).toFixed(2)} USD`,
    link: `${origin}/collection/${p.slug}/`,
    image_link: image,
    additional_image_link: more.slice(0, 10).join(','),
    brand: BRAND,
    google_product_category: GOOGLE_CATEGORY[p.category] ?? 'Home & Garden',
    product_type: `Ceramics > ${p.category}`,
    custom_label_0: surface,
    custom_label_1: p.number ? `No. ${p.number}` : '',
  };
}

export async function metaFeed() {
  const origin = siteOrigin();
  let soldOnSite = new Set();
  if (stripeKey()) {
    try {
      soldOnSite = new Set((await stock()).sold);
    } catch (err) {
      // If Stripe can't be reached, fall back to pieces.json alone.
      console.error(err);
    }
  }
  const rows = pieces.filter((p) => p.slug && p.price).map((p) => row(p, soldOnSite, origin));
  const body = [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(','))].join('\n') + '\n';
  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="milzy-ceramics-meta-feed.csv"',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
