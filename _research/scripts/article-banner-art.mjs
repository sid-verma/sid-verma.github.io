import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export async function buildArticleBannerArt(root, publicDir, { posts, data }) {
  const banners = {};
  for (const { slug } of posts) {
    const topic = data.sequences.find(sequence => sequence.posts.includes(slug));
    const artTopic = topic?.slug ?? 'standalone';
    const tileWidths = data.sequence_tile_art[artTopic]?.[slug] ?? [];
    const tilePaths = [...new Set(tileWidths)].map(width =>
      `/assets/images/sequences/tiles/${artTopic}/${slug}-${width}.webp`);
    const tiles = await describeImages(publicDir, tilePaths);
    const mapping = path.join(root, 'script/sequence-banners', `${slug}.json`);

    if (existsSync(mapping)) {
      const { source } = JSON.parse(await readFile(mapping, 'utf8'));
      const master = sharp(path.join(root, 'docs/assets/images', source)).autoOrient();
      const { autoOrient: { width, height } } = await master.metadata();
      // Existing derivatives already preserve the whole frame when their aspect ratio matches.
      banners[slug] = tiles.length && tiles.every(tile => tile.height === Math.round(tile.width * height / width))
        ? tiles : await renderUncropped(master, width, slug, publicDir);
    } else if (tiles.length) {
      banners[slug] = tiles;
    } else if (topic) {
      const position = topic.posts.indexOf(slug);
      const fallback = position < 8 ? position : topic.panel;
      banners[slug] = await describeImages(publicDir, [`/assets/images/sequences/provisional/composition-${fallback}.webp`]);
    }
  }
  return banners;
}

async function describeImages(publicDir, paths) {
  return Promise.all(paths.map(async src => {
    const { width, height } = await sharp(path.join(publicDir, src)).metadata();
    return { src, width, height };
  }));
}

async function renderUncropped(master, masterWidth, slug, publicDir) {
  const assetPath = '/assets/images/article-banners';
  const destination = path.join(publicDir, assetPath);
  await mkdir(destination, { recursive: true });
  const widths = new Set([768, 1728].map(width => Math.min(width, masterWidth)));
  return Promise.all([...widths].map(async width => {
    const filename = `${slug}-${width}.webp`;
    const info = await master.clone().resize({ width })
      .webp({ quality: 84, smartSubsample: true })
      .toFile(path.join(destination, filename));
    return { src: `${assetPath}/${filename}`, width: info.width, height: info.height };
  }));
}
