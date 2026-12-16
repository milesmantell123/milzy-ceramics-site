// Miles's own photographs, for the Learn articles.
// `photo('mug-bone-3')` gives the full-size studio shot of a piece, with a
// credit that links to it while it is for sale, and to similar pieces once
// it has sold.
import fullPhotos from './full-photos.json';
import { products, formatPrice, fullName, categorySlug } from './products';

export interface Photo {
  src: string;
  alt: string;
  width: number;
  height: number;
  credit: { slug: string; name: string; price: string | null; href: string; similar: string } | null;
}

const photos = fullPhotos as Record<string, Record<string, string>>;

/** Other photos from the studio, with their sizes. */
const studio: Record<string, { width: number; height: number; alt: string }> = {
  '/images/studio/learn-soda.jpg': { width: 900, height: 1125, alt: 'A soda fired mug, grey where the soda hit and orange where the clay flashed' },
  '/images/studio/soda-vs-flashing.jpg': { width: 800, height: 1000, alt: 'Close up of a soda fired mug: grey speckled soda at the top left, orange flashing lower down and on the right' },
  '/images/studio/learn-facet.jpg': { width: 900, height: 1125, alt: 'A faceted mug, its cut planes catching the glaze' },
  '/images/studio/learn-stoneware.jpg': { width: 900, height: 1125, alt: 'A shallow stoneware dish with a pale rim' },
  '/images/studio/hero-mug.jpg': { width: 1000, height: 1250, alt: 'A carved stoneware mug' },
  '/images/studio/hero-tea-bowl.jpg': { width: 1000, height: 1250, alt: 'A tea bowl with a black interior and blue rim' },
  '/images/studio/hero-bowl.jpg': { width: 1000, height: 1250, alt: 'A wide bowl with a black interior' },
  '/images/studio/studio-tilt.jpg': { width: 900, height: 1125, alt: 'A carved bowl with a green interior, tilted on its side' },
  '/images/studio/stamp.jpg': { width: 1600, height: 1280, alt: 'The foot of a piece, bare clay with the MM signed by hand' },
  '/images/macro/soda.jpg': { width: 800, height: 800, alt: 'Close up of a speckled soda fired surface' },
  '/images/macro/drip.jpg': { width: 800, height: 800, alt: 'Close up of glaze running down over bare clay' },
  '/images/macro/carved.jpg': { width: 800, height: 800, alt: 'Close up of carved lines and rust flashing' },
  '/images/macro/black.jpg': { width: 800, height: 800, alt: 'Close up of a carved edge meeting black glaze' },
  '/video/throwing.jpg': { width: 720, height: 1280, alt: 'Miles throwing a pot on the wheel' },
};

export const photo = (ref: string, n = 1, alt?: string): Photo => {
  if (ref.startsWith('/')) {
    const s = studio[ref];
    if (!s) throw new Error(`Unknown studio photo ${ref}`);
    return { src: ref, alt: alt ?? s.alt, width: s.width, height: s.height, credit: null };
  }
  const src = photos[ref]?.[String(n)] ?? photos[ref]?.['1'];
  if (!src) throw new Error(`No full-size photo for "${ref}"`);
  const p = products.find((x) => x.slug === ref);
  return {
    src,
    alt: alt ?? (p ? `${fullName(p)}, soda fired stoneware by Milzy Ceramics` : ''),
    width: 1200,
    height: 1800,
    credit: p
      ? {
          slug: p.slug,
          name: fullName(p),
          price: p.sold ? null : formatPrice(p.price),
          href: `/collection/${p.slug}/`,
          similar: `/collection/?category=${categorySlug(p.category)}`,
        }
      : null,
  };
};
