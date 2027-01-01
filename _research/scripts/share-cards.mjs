import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import satori from 'satori';

const project = fileURLToPath(new URL('..', import.meta.url));
const fonts = path.join(project, 'node_modules/katex/dist/fonts');
const fontData = [
  { name: 'Research Serif', data: readFileSync(path.join(fonts, 'KaTeX_Main-Regular.ttf')), weight: 400, style: 'normal' },
  { name: 'Research Sans', data: readFileSync(path.join(fonts, 'KaTeX_SansSerif-Regular.ttf')), weight: 400, style: 'normal' },
];

async function label(text, size, width, serif = false, align = 'left') {
  // Satori converts bundled font glyphs into SVG paths. Rasterization therefore
  // does not depend on Fontconfig, CoreText, installed OS fonts or font caches.
  const svg = await satori({ type: 'div', props: {
    children: text,
    style: { color: '#252c29', fontFamily: serif ? 'Research Serif' : 'Research Sans', fontSize: size, lineHeight: 1.12, textAlign: align, width },
  } }, {
    width, fonts: fontData,
    loadAdditionalAsset: async (_language, text) => { throw new Error(`Share font is missing glyphs for: ${text}`); },
  });
  return sharp(Buffer.from(svg)).png().toBuffer({ resolveWithObject: true });
}

export async function buildShareCards(content, publicDir, generated) {
  const output = path.join(publicDir, 'assets/images/social');
  mkdirSync(output, { recursive: true });
  const manifest = {};
  // Sequential rendering keeps peak memory bounded in CI. No runtime service,
  // remote fonts, browser automation or user-specific data is involved.
  for (const post of content.posts.filter(post => post.layout !== 'deviations')) {
    const topic = content.data.sequences.find(sequence => sequence.posts.includes(post.slug));
    const artTopic = topic?.slug ?? 'standalone';
    const sizes = content.data.sequence_tile_art[artTopic]?.[post.slug];
    const index = topic?.posts.slice(0, 8).indexOf(post.slug) ?? -1;
    const art = sizes
      ? `assets/images/sequences/tiles/${artTopic}/${post.slug}-${sizes.at(-1)}.webp`
      : `assets/images/sequences/provisional/composition-${index >= 0 ? index : topic?.panel ?? 0}.webp`;
    const hero = await sharp(readFileSync(path.join(publicDir, art)))
      .resize(1200, 190, { fit: 'cover', position: 'centre' }).png().toBuffer();
    const eyebrow = await label((topic?.title ?? 'Research essays').toUpperCase(), 22, 1072);
    let title;
    let titleSize = 62;
    for (; titleSize >= 36; titleSize -= 2) {
      title = await label(post.title, titleSize, 1072, true);
      if (title.info.height <= 210) break;
    }
    if (titleSize < 36 || title.info.width > 1072 || title.info.height > 210) {
      throw new Error(`Share title exceeds its safe area: ${post.slug}`);
    }
    const author = await label(content.site.author.name, 26, 600);
    const domain = await label('sid-verma.github.io', 21, 400, false, 'right');
    const date = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(post.date));
    const published = await label(`${date} / ${post.minutes} minute read`, 20, 600);
    const line = await sharp({ create: { width: 1072, height: 1, channels: 3, background: '#d1d1c3' } }).png().toBuffer();
    const image = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#f7f5ee' } })
      .composite([
        { input: hero, left: 0, top: 0 },
        { input: eyebrow.data, left: 64, top: 226 },
        { input: title.data, left: 64, top: 280 },
        { input: line, left: 64, top: 520 },
        { input: author.data, left: 64, top: 547 },
        { input: published.data, left: 64, top: 585 },
        { input: domain.data, left: 1136 - domain.info.width, top: 554 },
      ])
      // An opaque, indexed PNG avoids a redundant alpha channel and keeps the
      // artwork small enough for preview fetches without shrinking its pixels.
      .removeAlpha().png({ palette: true, quality: 100, colours: 256, compressionLevel: 9, dither: 1 }).toBuffer();
    if (image.length > 5_000_000) throw new Error(`Share image exceeds LinkedIn's size limit: ${post.slug}`);
    const hash = createHash('sha256').update(image).digest('hex').slice(0, 12);
    const filename = `${post.slug}-${hash}.png`;
    writeFileSync(path.join(output, filename), image);
    manifest[post.path] = { path: `/assets/images/social/${filename}`, alt: `${post.title} — ${content.site.author.name}`, version: hash };
  }
  writeFileSync(path.join(generated, 'share-cards.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Rendered ${Object.keys(manifest).length} article share images (1200 × 630 PNG).`);
}
