import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildArticleBannerArt } from './article-banner-art.mjs';
import { buildShareCards } from './share-cards.mjs';
import { sequenceTileArt } from './sequence-tile-art.mjs';

const project = fileURLToPath(new URL('..', import.meta.url));
const root = path.dirname(project);
const fixtures = process.argv.includes('--fixtures');

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: process.env });
  if (result.status !== 0) process.exit(result.status || 1);
}

if (!fixtures) {
  run('bundle', ['exec', 'ruby', 'script/export-research-content.rb'], root);
  const contentPath = path.join(project, '.generated/content.json');
  const exported = JSON.parse(readFileSync(contentPath, 'utf8'));
  exported.data.sequence_tile_art = sequenceTileArt(path.join(root, 'assets/images/sequences/tiles'));
  const generated = path.join(project, '.generated');
  const publicDir = path.join(generated, 'public');
  rmSync(publicDir, { recursive: true, force: true });
  mkdirSync(path.join(publicDir, 'assets'), { recursive: true });
  for (const directory of ['css', 'images', 'diagrams', 'math', 'vendor']) {
    cpSync(path.join(generated, 'legacy/assets', directory), path.join(publicDir, 'assets', directory), { recursive: true });
  }
  mkdirSync(path.join(publicDir, 'assets/vendor/katex-mdx'), { recursive: true });
  cpSync(path.join(project, 'node_modules/katex/dist/katex.min.css'), path.join(publicDir, 'assets/vendor/katex-mdx/katex.min.css'));
  cpSync(path.join(project, 'node_modules/katex/dist/fonts'), path.join(publicDir, 'assets/vendor/katex-mdx/fonts'), { recursive: true });
  cpSync(path.join(project, 'node_modules/katex/LICENSE'), path.join(publicDir, 'assets/vendor/katex-mdx/LICENSE'));
  cpSync(path.join(generated, 'legacy/random-deviations/trivia'), path.join(publicDir, 'random-deviations/trivia'), { recursive: true });
  cpSync(path.join(root, 'robots.txt'), path.join(publicDir, 'robots.txt'));
  exported.data.article_banner_art = await buildArticleBannerArt(root, publicDir, exported);
  writeFileSync(contentPath, JSON.stringify(exported, null, 2));
  run(process.execPath, ['scripts/check-content.mjs'], project);
  await buildShareCards(exported, publicDir, generated);
  writeFileSync(path.join(publicDir, 'assets/search.json'), JSON.stringify(
    exported.posts.filter(post => !post.hidden).map(({ title, path, tags, excerpt }) => ({ title, path, tags, excerpt })),
  ));
  const customHead = readFileSync(path.join(root, '_includes/head/custom.html'), 'utf8');
  writeFileSync(path.join(generated, 'head.css'), customHead.match(/<style>([\s\S]*?)<\/style>/)[1]);
}

process.env.RESEARCH_FIXTURES = fixtures ? '1' : '0';
process.env.ASTRO_TELEMETRY_DISABLED = '1';
run(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], project);
