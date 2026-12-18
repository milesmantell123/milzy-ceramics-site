import type { APIRoute } from 'astro';
import { products, categories } from '../data/products';
import { liveArticles as articles } from '../data/articles';

export const GET: APIRoute = ({ site }) => {
  const paths = [
    '/',
    '/collection/',
    ...categories.map((c) => `/collection/${c.slug}/`),
    '/surfaces/',
    ...products.map((p) => `/collection/${p.slug}/`),
    '/learn/',
    ...articles.map((a) => `/learn/${a.slug}/`),
    '/studio/',
    '/tools/',
    '/care/',
    '/contact/',
    '/shipping-returns/',
    '/privacy/',
    '/terms/',
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${new URL(p, site)}</loc></url>`).join('\n')}
</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
