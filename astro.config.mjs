import { defineConfig } from 'astro/config';
import webp from './scripts/webp-integration.mjs';

export default defineConfig({
  site: 'https://milzyceramics.com',
  // Off, so the space before a link at the start of a line is kept ("the <a>care page</a>").
  compressHTML: false,
  // The site's CSS is small, so put it in the page itself: the first paint
  // no longer waits for a separate stylesheet download.
  build: { inlineStylesheets: 'always' },
  integrations: [webp()],
});
