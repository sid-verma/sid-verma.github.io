// Converts banner masters (docs/assets/images/banner_*.jpg) into the 3:1 WebP art shared by an essay
// banner and its sequence tile, deleting the essay's previous artwork. One mapping file per essay lives in
// script/sequence-banners/<slug>.json. The Astro build derives the tile manifest from the files on disk.
// Usage: node script/import-sequence-banner-art.mjs [slug ...]   (no slugs = every mapped banner)
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WIDTHS = [768, 1728];
const RATIO = 3;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sharp = createRequire(path.join(root, '_research/package.json'))('sharp');
const mapDir = path.join(root, 'script/sequence-banners');
const only = new Set(process.argv.slice(2));

for (const file of readdirSync(mapDir).filter(name => name.endsWith('.json')).sort()) {
  const slug = path.basename(file, '.json');
  if (only.size && !only.has(slug)) continue;
  const { source, topic } = JSON.parse(readFileSync(path.join(mapDir, file), 'utf8'));
  const dir = path.join(root, 'assets/images/sequences/tiles', topic);
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    if (new RegExp(`^${slug}-\\d+\\.webp$`).test(name)) { unlinkSync(path.join(dir, name)); console.log(`deleted ${topic}/${name}`); }
  }
  const master = sharp(path.join(root, 'docs/assets/images', source));
  for (const width of WIDTHS) {
    const info = await master.clone()
      .resize(width, width / RATIO, { fit: 'cover', position: 'centre', kernel: 'lanczos3' })
      .webp({ quality: 84, effort: 6, smartSubsample: true })
      .toFile(path.join(dir, `${slug}-${width}.webp`));
    console.log(`wrote ${topic}/${slug}-${width}.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
  }
}
