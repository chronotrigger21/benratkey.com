// The posts' images as published: WebP copies at the widths writing.mjs chose
// (/writing/<slug>/<name>-<width>.webp). The originals stay in content/writing/<slug>/ as the
// record. Copies are cached by the source's hash, so a local rebuild only redoes changed images.

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const CACHE = join(import.meta.dirname, '..', '..', 'node_modules', '.cache', 'benratkey-images');
const QUALITY = 80;

/** Every image copy the posts need: [{ from, url, width }]. */
export function imageJobs(posts) {
  const jobs = new Map();
  for (const p of posts) {
    for (const img of p.images) for (const v of img.variants) jobs.set(v.file, { from: img.path, url: v.file, width: v.width });
  }
  return [...jobs.values()];
}

/** One copy as WebP bytes. */
export async function imageCopy(from, width) {
  return sharp(readFileSync(from)).resize({ width, withoutEnlargement: true }).webp({ quality: QUALITY }).toBuffer();
}

/** Writes every copy into dist/. Returns how many were made fresh (the rest came from the cache). */
export async function writeImages(posts, dist) {
  let made = 0;
  mkdirSync(CACHE, { recursive: true });
  await Promise.all(imageJobs(posts).map(async (job) => {
    const hash = createHash('sha256').update(readFileSync(job.from)).update(`${job.width}:${QUALITY}`).digest('hex').slice(0, 24);
    const cached = join(CACHE, `${hash}.webp`);
    if (!existsSync(cached)) {
      await sharp(readFileSync(job.from)).resize({ width: job.width, withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(cached);
      made++;
    }
    const out = join(dist, job.url);
    mkdirSync(dirname(out), { recursive: true });
    copyFileSync(cached, out);
  }));
  return made;
}
