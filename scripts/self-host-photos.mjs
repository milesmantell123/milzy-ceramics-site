// Copies every piece photo that still points at Etsy (i.etsystatic.com) into
// public/pieces/photos/, so the site serves its own images, and rewrites
// src/data/pieces.json to use the copies.
//
//   node scripts/self-host-photos.mjs
//
// It takes Etsy's original upload (il_fullxfull), the best copy Etsy keeps,
// and writes two WebP files per photo:
//   <slug>-<etsy photo id>.webp       1200px wide, for the big gallery photo
//   <slug>-<etsy photo id>-600.webp   600px wide, for phones and thumbnails
// Photos already copied are skipped, so it is safe to run again. Where each
// copy came from is kept in src/data/photo-sources.json.
//
// Needs `sharp` (npm install --no-save sharp) and a network that can reach
// Etsy. The container Claude works in can't, so the GitHub Action
// .github/workflows/self-host-photos.yml runs this whenever pieces.json
// changes on a branch (for example after scripts/import-etsy.mjs adds new
// pieces) and commits the photos back to that branch.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const piecesPath = path.join(root, 'src/data/pieces.json');
const sourcesPath = path.join(root, 'src/data/photo-sources.json');
const outDir = path.join(root, 'public/pieces/photos');
fs.mkdirSync(outDir, { recursive: true });

const pieces = JSON.parse(fs.readFileSync(piecesPath, 'utf8'));
const sources = fs.existsSync(sourcesPath) ? JSON.parse(fs.readFileSync(sourcesPath, 'utf8')) : {};

const isRemote = (src) => /^https?:\/\//.test(src);
const photoId = (url) => url.match(/\/il\/[0-9a-f]+\/(\d+)\//)?.[1] ?? path.basename(new URL(url).pathname).replace(/\W+/g, '-');

async function download(url) {
  const tries = [url.replace(/il_\d+x\w+\./, 'il_fullxfull.'), url];
  let last;
  for (const u of [...new Set(tries)]) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (photo copy for milzyceramics.com)' } });
        if (!res.ok) throw new Error(`${res.status} ${u}`);
        return Buffer.from(await res.arrayBuffer());
      } catch (err) {
        last = err;
        await new Promise((r) => setTimeout(r, 500 * attempt));
      }
    }
  }
  throw last;
}

async function copy(slug, url) {
  const base = `/pieces/photos/${slug}-${photoId(url)}`;
  const big = path.join(root, 'public', `${base}.webp`);
  const small = path.join(root, 'public', `${base}-600.webp`);
  if (!fs.existsSync(big) || !fs.existsSync(small)) {
    const input = await download(url);
    const img = sharp(input).rotate();
    await img.clone().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80, effort: 6 }).toFile(big);
    await img.clone().resize({ width: 600, withoutEnlargement: true }).webp({ quality: 78, effort: 6 }).toFile(small);
  }
  sources[`${base}.webp`] = url;
  return `${base}.webp`;
}

// Work through the photos a few at a time.
const jobs = [];
for (const p of pieces) p.images.forEach((src, i) => isRemote(src) && jobs.push({ p, i, src }));
console.log(`${jobs.length} photos to copy`);

let done = 0;
const failed = [];
async function worker() {
  while (jobs.length) {
    const { p, i, src } = jobs.shift();
    try {
      p.images[i] = await copy(p.slug, src);
      if (++done % 25 === 0) console.log(`${done} copied`);
    } catch (err) {
      failed.push(`${p.slug} photo ${i + 1}: ${err.message}`);
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));

fs.writeFileSync(piecesPath, JSON.stringify(pieces, null, 2) + '\n');
const sorted = Object.fromEntries(Object.entries(sources).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(sourcesPath, JSON.stringify(sorted, null, 1) + '\n');
console.log(`${done} copied, ${failed.length} failed`);
if (failed.length) {
  console.log(failed.join('\n'));
  process.exitCode = 1;
}
