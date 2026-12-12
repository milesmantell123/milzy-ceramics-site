# Milzy Ceramics

The website for Milzy Ceramics: soda fired stoneware, handmade in Southern California.

Built with [Astro](https://astro.build) as a fast static site. Every page is plain HTML and CSS, with a few lines of JavaScript for the menu and fade-ins.

## Run it locally

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs the finished site to dist/
```

## Where things live

| What | File |
|---|---|
| Every piece (names, prices, sizes, Etsy links) | `src/data/pieces.json` |
| Named surfaces, categories and helpers | `src/data/products.ts` |
| Reviews shown on the home page | `src/data/reviews.ts` |
| Learn essays | `src/data/articles.ts` and `src/pages/learn/` |
| Colours and type | `src/styles/global.css` |
| Card photos for each piece | `public/pieces/` |
| Studio photos (home page, story) | `public/images/studio/` |

### Updating pieces from Etsy

`src/data/pieces.json` is made from an export of the Etsy shop:

```sh
node scripts/import-etsy.mjs path/to/listings-full.json path/to/photo-folder
```

It keeps active and sold listings, gives each a short website name ("Tall Mug", "Matcha Bowl") and a named surface (Ember, Bone, Char, Ash, Oribe, Cobalt, Tidepool), and copies the first two photos of each into `public/pieces/`. To rename a piece by hand, add it to `src/data/name-overrides.json`, keyed by Etsy listing id, for example `{ "4605252088": { "name": "Footed Mug" } }`, then run the import again.

Card photos are served from the site. The larger gallery photos on each piece page come from Etsy's image server.

### Newsletter

Paste a signup form address (Buttondown, Kit or Mailchimp) into `NEWSLETTER_ACTION` in `src/components/Footer.astro` and the footer shows an email signup. Until then it links to the Etsy shop.

## Hosting

The `dist/` folder can be hosted on Netlify, Cloudflare Pages or Vercel for free. Connect this repository, use `npm run build` as the build command and `dist` as the output folder. Then update `site` in `astro.config.mjs` and the sitemap line in `public/robots.txt` to the real domain.

## Previews and hosting

The site is connected to Netlify (settings in `netlify.toml`). Every pull request gets a Deploy Preview link, posted as a comment on the pull request, that works on any phone. Merging to `main` updates the main Netlify site.

## Checkout (Stripe)

"Add to bag" keeps pieces in a bag in the browser (`src/components/Bag.astro`).
"Check out" in the bag, or "Buy now" on a piece page, posts to `/api/checkout`,
which opens one Stripe Checkout page for those pieces at the prices in
`src/data/pieces.json`. All shop endpoints are one Netlify function
(`netlify/functions/shop.mjs`, code in `netlify/lib/`), and piece pages ping
`/api/warm` so it is ready when someone buys. Shipping price, label and countries are in `src/data/shop.json`.

- **Turn it on:** add `STRIPE_SECRET_KEY` in Netlify (Site configuration > Environment
  variables), then redeploy. Until then the button sends buyers to the Etsy listing.
- **Sales tax:** set `"automaticTax": true` in `src/data/shop.json` (or `STRIPE_AUTOMATIC_TAX=true` in Netlify) once Stripe Tax is set up in the Stripe dashboard.
- **One of one:** a piece is held while someone is in checkout (30 minutes), and
  `/api/stock` reports pieces sold through the site so pages show them as sold right away.
  After a sale, deactivate the Etsy listing and mark the piece sold in `pieces.json`.

## Keeping sold pieces in step with Etsy

`"sold": true` in `src/data/pieces.json` is the one switch: the piece shows Sold, loses
its Buy button, sorts last, and checkout refuses it. When something sells on Etsy, set
it there. A listing whose Etsy page says "sold out" or "This item is unavailable" should
be marked sold here, so nobody can buy it twice. Last full check against Etsy: Dec 10, 2026.

## Facebook and Instagram Shop

The site publishes a product feed for Meta Commerce Manager at
`https://milzyceramics.com/api/meta-feed.csv` (code in `netlify/lib/feed.mjs`).
It lists every piece in `pieces.json` with its price, photos and a link to its
piece page. A piece shows as "out of stock" as soon as it is marked
`"sold": true` here or sells through the site's Stripe checkout, so Facebook
stops showing it. Buyers on Facebook or Instagram tap through to the piece page
and pay with the site's own checkout.

Setup in Meta, once:

1. **Verify the domain.** Meta Business Settings > Brand safety > Domains: add
   `milzyceramics.com`, choose Meta-tag verification, paste the `content` value
   into `FACEBOOK_DOMAIN_VERIFICATION` in `src/data/site.ts`, merge, then press
   Verify in Meta.
2. **Add the catalog.** Commerce Manager > Catalog > Data sources > Data feed:
   use the feed URL above with a scheduled update (hourly or daily).
3. **Create the Shop** on the Milzy Ceramics Facebook Page with that catalog,
   and choose checkout on your website.
