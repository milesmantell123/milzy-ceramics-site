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


### Newsletter

Signups go to Kit (form id in `src/data/site.ts`) with a backup copy in Netlify Forms. New subscribers get the welcome email from `netlify/functions/submission-created.mjs` through Resend.

## Alerts and automatic updates

- **Alerts:** if the Etsy sync, the Stripe stock check, a checkout or the Google feed fails, `netlify/lib/alert.mjs` emails the studio through Resend (needs `RESEND_API_KEY`; at most one email per problem every 12 hours).
- **Sold pieces:** every Netlify build reads `/api/stock` (`src/data/live-sold.mjs`), so pieces sold on the site or on Etsy show as sold in the built pages. The Etsy sync asks for a rebuild when the sold list changes, if `NETLIFY_BUILD_HOOK` is set in Netlify's environment variables. Between builds, pages mark sold pieces in the browser.
- **Etsy connection:** `/api/etsy/connect` only works while the shop isn't connected, and only the shop owner's Etsy account is accepted.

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
