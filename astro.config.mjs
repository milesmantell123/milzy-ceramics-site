import { defineConfig } from 'astro/config';

// Change this to the real domain once it is connected.
export default defineConfig({
  site: 'https://milzyceramics.com',
  // Off, so the space before a link at the start of a line is kept ("the <a>care page</a>").
  compressHTML: false,
});
