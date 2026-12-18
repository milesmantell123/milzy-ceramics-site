// After each build, make WebP copies of the site's JPG photos (same name,
// .webp), plus a 600px wide copy (-600.webp) of the large studio and close-up
// photos. Pages offer the WebP to browsers and keep the JPG as a fallback,
// so a missing copy never breaks a photo. Free: it runs inside the build.
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const FOLDERS = [
  { dir: 'pieces', small: false, recurse: false },
  { dir: 'pieces/full', small: false, recurse: false },
  { dir: 'images/studio', small: true, recurse: false },
  { dir: 'images/macro', small: true, recurse: false },
  { dir: 'video', small: true, recurse: false },
];

async function convert(root, { dir, small }) {
  const folder = join(root, dir);
  if (!existsSync(folder)) return 0;
  const files = (await readdir(folder)).filter((f) => /\.jpe?g$/i.test(f));
  let n = 0;
  await Promise.all(
    files.map(async (f) => {
      const src = join(folder, f);
      const base = src.replace(/\.jpe?g$/i, '');
      await sharp(src).webp({ quality: 78 }).toFile(`${base}.webp`);
      if (small) await sharp(src).resize({ width: 600, withoutEnlargement: true }).webp({ quality: 76 }).toFile(`${base}-600.webp`);
      n++;
    }),
  );
  return n;
}

export default function webp() {
  return {
    name: 'milzy-webp',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let total = 0;
        for (const f of FOLDERS) total += await convert(root, f);
        logger.info(`made WebP copies of ${total} photos`);
      },
    },
  };
}
