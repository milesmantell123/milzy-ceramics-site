// The product feed Google Merchant Center reads (free Shopping listings).
// Served live at /feeds/google.xml, so a piece that sells on the site or on
// Etsy drops out of the feed straight away; Google picks that up on its next
// daily fetch. Every piece is one of a kind, so sold pieces are left out
// rather than listed as out of stock.
import pieces from '../../src/data/pieces.json' with { type: 'json' };
import fullPhotos from '../../src/data/full-photos.json' with { type: 'json' };
import shop from '../../src/data/shop.json' with { type: 'json' };
import { sizeNote } from '../../src/data/seo.mjs';
import { stock, stripeKey } from './stripe.mjs';
import { alert } from './alert.mjs';

const SITE = 'https://milzyceramics.com';

// Google's product categories (google_product_category), by piece name.
const CATEGORY = {
  Mug: 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Mugs',
  'Faceted Mug': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Mugs',
  'Cappuccino Mug': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Mugs',
  'Tall Mug': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Mugs',
  'Short Mug': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Mugs',
  'Faceted Cup': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Coffee & Tea Cups',
  'Handleless Cup': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Coffee & Tea Cups',
  'Tea Cup': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Coffee & Tea Cups',
  Yunomi: 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Coffee & Tea Cups',
  'Matcha Bowl': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Coffee & Tea Cups',
  'Tea Bowl': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Coffee & Tea Cups',
  Tumbler: 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Tumblers',
  'Shot Cup': 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Shot Glasses',
  Bowl: 'Home & Garden > Kitchen & Dining > Tableware > Dinnerware > Bowls',
  'Small Bowl': 'Home & Garden > Kitchen & Dining > Tableware > Dinnerware > Bowls',
  'Serving Bowl': 'Home & Garden > Kitchen & Dining > Tableware > Dinnerware > Bowls',
  'Shallow Dish': 'Home & Garden > Kitchen & Dining > Tableware > Dinnerware > Bowls',
  'Fruit Platter': 'Home & Garden > Kitchen & Dining > Tableware > Serveware > Serving Platters',
  'Flower Vase': 'Home & Garden > Decor > Vases',
  'Small Vase': 'Home & Garden > Decor > Vases',
  'Tall Vase': 'Home & Garden > Decor > Vases',
  'Bud Vase': 'Home & Garden > Decor > Vases',
  'Lidded Jar': 'Home & Garden > Decor > Decorative Jars',
  Canister: 'Home & Garden > Decor > Decorative Jars',
  Ashtray: 'Home & Garden > Smoking Accessories > Ashtrays',
};
const FALLBACK = { Mugs: CATEGORY.Mug, 'Cups & Tea': CATEGORY['Tea Cup'], Bowls: CATEGORY.Bowl, 'Vases & Jars': CATEGORY['Flower Vase'], Objects: 'Home & Garden > Decor' };

const SURFACES = { ember: 'Ember', bone: 'Bone', char: 'Char', ash: 'Ash', oribe: 'Oribe', cobalt: 'Cobalt', tidepool: 'Tidepool' };

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const abs = (src) => (src.startsWith('http') ? src : SITE + src);
const tidy = (s) => s.replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();

// Photos, best first: Miles's own full-size shots, then Etsy's large copies.
function photos(p) {
  const full = fullPhotos[p.slug] ?? {};
  const list = p.images.map((src, i) => full[String(i + 1)] ?? src);
  if (!list.length) list.push(...p.cards);
  return [...new Set(list)].map(abs);
}

export function title(p) {
  const base = tidy(p.etsyTitle || [`Handmade Ceramic ${p.name}`, p.finish, sizeNote(p.size)].filter(Boolean).join(', '));
  return `${base}, No. ${p.number}`.slice(0, 150);
}

// Plain colour words for Google's colour field (up to three, "Orange/Grey/Blue"),
// picked out of the finish text ("Rust orange and oribe green" -> Orange/Green).
const COLOURS = [
  ['orange', 'Orange'], ['rust', 'Orange'], ['copper', 'Orange'], ['peach', 'Peach'], ['amber', 'Amber'],
  ['grey', 'Grey'], ['gray', 'Grey'], ['ash', 'Grey'], ['white', 'White'], ['cream', 'Cream'], ['bone', 'White'],
  ['black', 'Black'], ['char', 'Black'], ['brown', 'Brown'], ['blue', 'Blue'], ['cobalt', 'Blue'],
  ['turquoise', 'Turquoise'], ['teal', 'Teal'], ['green', 'Green'], ['olive', 'Olive'], ['sage', 'Green'], ['oribe', 'Green'],
];
export function colours(p) {
  const text = `${p.finish ?? ''}`.toLowerCase().replace(/cream white/g, 'cream');
  const found = [];
  for (const word of text.match(/[a-z]+/g) ?? []) {
    const hit = COLOURS.find(([w]) => w === word);
    if (hit && !found.includes(hit[1])) found.push(hit[1]);
  }
  if (!found.length && SURFACES[p.surface]) found.push(...colours({ finish: SURFACES[p.surface] }));
  return found.slice(0, 3);
}

// The key facts Google asks to see in the description: material, color, size.
export function detailsLine(p) {
  const list = colours(p);
  const colourText = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0];
  return [
    `Material: handmade stoneware ceramic, wheel thrown and soda fired.`,
    colourText ? `Color: ${colourText.toLowerCase()}.` : '',
    p.size ? `Size: ${p.size.replace(/\.$/, '')}.` : '',
    'Made in Southern California, USA.',
  ]
    .filter(Boolean)
    .join(' ');
}

function details(p) {
  const list = [['Material', 'Stoneware (handmade ceramic)']];
  const c = colours(p);
  if (c.length) list.push(['Color', c.join(', ')]);
  if (p.size) list.push([/oz/i.test(p.size) ? 'Capacity' : 'Size', tidy(p.size).slice(0, 1000)]);
  list.push(['Made in', 'Southern California, USA']);
  if (p.care) list.push(['Care', tidy(p.care).slice(0, 1000)]);
  return list;
}

function highlights(p) {
  const list = [
    'Wheel thrown by hand in Southern California',
    'One of a kind, signed by hand with the MM mark',
  ];
  if (/^food/i.test(p.care)) list.push('Food, microwave and dishwasher safe');
  else list.push(p.care.split('.')[0]);
  list.push('Free US shipping and free 14-day returns');
  return list;
}

function item(p) {
  const [image, ...more] = photos(p);
  const description = tidy(
    [detailsLine(p), p.description, p.care].filter(Boolean).join(' ').replace(/\s*\n+\s*/g, ' '),
  ).slice(0, 5000);
  const tags = [
    ['g:id', `MILZY-${p.number}`],
    ['g:title', title(p)],
    ['g:description', description],
    ['g:link', `${SITE}/collection/${p.slug}/`],
    ['g:image_link', image],
    ...more.slice(0, 10).map((src) => ['g:additional_image_link', src]),
    ['g:availability', 'in_stock'],
    ['g:price', `${Number(p.price).toFixed(2)} USD`],
    ['g:condition', 'new'],
    ['g:brand', 'Milzy Ceramics'],
    ['g:identifier_exists', 'no'],
    ['g:google_product_category', CATEGORY[p.name] ?? FALLBACK[p.category] ?? 'Home & Garden'],
    ['g:product_type', `Ceramics > ${p.category} > ${p.name}`],
    ['g:material', 'Stoneware'],
    ['g:color', colours(p).join('/') || tidy(p.finish).slice(0, 100)],
    ['g:custom_label_0', SURFACES[p.surface] ?? p.surface],
    ['g:custom_label_1', p.category],
    ...highlights(p).map((h) => ['g:product_highlight', h]),
    ...details(p).map((d) => ['g:product_detail', d]),
    ['g:shipping', null],
  ];
  const ship = shop.shipping ?? {};
  return [
    '  <item>',
    ...tags.map(([k, v]) =>
      k === 'g:product_detail'
        ? `    <g:product_detail><g:section_name>Details</g:section_name><g:attribute_name>${esc(v[0])}</g:attribute_name><g:attribute_value>${esc(v[1])}</g:attribute_value></g:product_detail>`
        : k === 'g:shipping'
        ? `    <g:shipping><g:country>US</g:country><g:service>${esc(ship.label ?? 'Ground')}</g:service><g:price>${Number(ship.price ?? 0).toFixed(2)} USD</g:price></g:shipping>`
        : `    <${k}>${esc(v)}</${k}>`,
    ),
    '  </item>',
  ].join('\n');
}

// Pieces for sale right now: not marked sold in the data, and not sold
// since (on the site through Stripe, or on Etsy, as found by the sync).
export async function forSale() {
  let sold = [];
  if (stripeKey()) {
    try {
      ({ sold } = await stock());
    } catch (err) {
      await alert('feed', 'The Google Shopping feed could not check Stripe for sold pieces, so Google may briefly list a piece that has sold.', err);
    }
  }
  const gone = new Set(sold);
  return pieces.filter((p) => !p.sold && !gone.has(p.slug) && p.price > 0);
}

export function feedXml(list) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
  <title>Milzy Ceramics</title>
  <link>${SITE}/</link>
  <description>Handmade, one-of-a-kind stoneware from Southern California.</description>
${list.map(item).join('\n')}
</channel>
</rss>
`;
}

export async function googleFeed() {
  return new Response(feedXml(await forSale()), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
