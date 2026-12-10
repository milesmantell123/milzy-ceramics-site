// Every review from the MilzyCeramics Etsy shop (all five stars), copied from
// https://www.etsy.com/shop/MilzyCeramics/reviews on 2026-12-10. Add new ones at the top.
// `kind` matches the site's categories so product pages can show reviews of similar pieces.
export const ETSY_REVIEWS_URL = 'https://www.etsy.com/shop/MilzyCeramics/reviews';
export const reviewStats = { rating: 5.0, count: 11, sales: 31 };

export type Review = {
  quote: string;
  name: string;
  date: string;
  item: string;
  kind: 'Mugs' | 'Cups & Tea' | 'Bowls' | 'Vases & Jars' | 'Objects';
  featured?: boolean;
};

export const reviews: Review[] = [
  { name: 'Mathew', date: 'December 2026', item: 'Faceted cup, Rust Orange and Green (12 oz)', kind: 'Cups & Tea', quote: 'Beautiful, unique piece. Incredibly kind owner.' },
  { name: 'Jake', date: 'December 2026', item: 'Tea cup, 5 oz', kind: 'Cups & Tea', featured: true, quote: 'I’m beyond satisfied with my order, the finish and style is even better once you see it in person. Will absolutely be getting more for my collection.' },
  { name: 'Mordecai', date: 'November 2026', item: 'Tall vase, Orange and Speckled Ash', kind: 'Vases & Jars', featured: true, quote: 'These pieces have an even better glow in person than in the photos. The workmanship and taste of palette is superb!' },
  { name: 'Paula', date: 'October 2026', item: 'Faceted lidded jar, Rust Orange', kind: 'Vases & Jars', quote: 'I have a love of hand thrown pottery and am pleased to have beautiful work from a variety of potters. This is my second piece from this seller and I hope to buy more!' },
  { name: 'Paula', date: 'September 2026', item: 'Faceted mug, Rust Orange and Oribe Green (12 oz)', kind: 'Mugs', quote: 'Very handsome and well built mug! Love the textures and glazes!' },
  { name: 'Mark', date: 'September 2026', item: 'Small flower vase, Rust Orange and Green', kind: 'Vases & Jars', quote: 'Beautiful work. Thank you so much!' },
  { name: 'Stacey', date: 'September 2026', item: 'Ashtray, Rust Orange and Green', kind: 'Objects', featured: true, quote: 'The colors are even more vibrant in person, and the style is truly unique. Reminds me of hot springs I visited when I was young and adventurous.' },
  { name: 'James', date: 'September 2026', item: 'Faceted cup, Rust Orange and Black (8 oz)', kind: 'Cups & Tea', quote: 'The 2nd one is as beautiful as the 1st one.' },
  { name: 'James', date: 'September 2026', item: 'Faceted tea cup, Rust Orange and Black (10 oz)', kind: 'Cups & Tea', quote: 'The tumbler is super; quality as usual from Milzy.' },
  { name: 'James', date: 'September 2026', item: 'Faceted mug, Rust Orange and Blue (12 oz)', kind: 'Mugs', quote: 'Mug is exactly as I expected, beautiful creation!' },
  { name: 'Etsy buyer', date: 'August 2026', item: 'Faceted mug, Rust Orange and Blue (12 oz)', kind: 'Mugs', quote: 'Absolutely beautiful work and the fastest shipping I’ve ever experienced.' },
];

// Reviews for a product page: same kind first, then the longest of the rest.
export const reviewsFor = (kind: string, n = 3) =>
  [...reviews.filter((r) => r.kind === kind), ...reviews.filter((r) => r.kind !== kind).sort((a, b) => b.quote.length - a.quote.length)].slice(0, n);
