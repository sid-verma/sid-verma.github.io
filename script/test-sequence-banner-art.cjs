// Each mapped banner master is both the essay banner and its sequence tile, at exactly 3:1.
// Mappings: script/sequence-banners/<slug>.json -> { "source": "banner_*.jpg", "topic": "<sequence>" }
const path = require('node:path');
const { readFileSync, readdirSync, existsSync } = require('node:fs');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '..');
const sharp = createRequire(path.join(root, '_research/package.json'))('sharp');
const { chromium } = createRequire(process.env.REA_ENTRY)('playwright-core');
const WIDTHS = [768, 1728];
const RATIO = 3;
const base = process.env.BLOG_URL || 'http://127.0.0.1:4341';
const only = new Set((process.env.ONLY || '').split(',').filter(Boolean));
const mapDir = path.join(__dirname, 'sequence-banners');
const banners = readdirSync(mapDir).filter(name => name.endsWith('.json')).sort()
  .map(name => ({ slug: path.basename(name, '.json'), ...JSON.parse(readFileSync(path.join(mapDir, name), 'utf8')) }))
  .filter(b => !only.size || only.has(b.slug));

// Mean absolute difference (0-255) between two images at a shared thumbnail size.
async function difference(a, b) {
  const thumb = input => sharp(input).resize(96, 32, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const [x, y] = await Promise.all([thumb(a), thumb(b)]);
  let total = 0;
  for (let i = 0; i < x.length; i++) total += Math.abs(x[i] - y[i]);
  return total / x.length;
}

(async () => {
  const failures = [];
  const check = (ok, message) => { if (!ok) failures.push(message); };
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.route(/responsivevoice\.org/, route => route.abort());
    page.on('pageerror', error => failures.push(`page error: ${error.message}`));
    for (const { source, topic, slug } of banners) {
      const master = path.join(root, 'docs/assets/images', source);
      check(existsSync(master), `${source}: master missing`);
      // Files: exact 3:1 sizes, same picture as the master.
      for (const width of WIDTHS) {
        const file = path.join(root, `assets/images/sequences/tiles/${topic}/${slug}-${width}.webp`);
        if (!existsSync(file)) { check(false, `${slug}-${width}.webp missing`); continue; }
        const meta = await sharp(file).metadata();
        check(meta.width === width && meta.height === width / RATIO, `${slug}-${width}.webp is ${meta.width}x${meta.height}, expected ${width}x${width / RATIO}`);
        if (existsSync(master)) {
          const diff = await difference(file, master);
          check(diff < 12, `${slug}-${width}.webp does not match ${source} (difference ${diff.toFixed(1)})`);
        }
      }
      // Banner on the essay.
      await page.goto(`${base}/posts/${slug}/`, { waitUntil: 'load' });
      const hero = page.locator('[data-sequence-hero]');
      check(await hero.count() === 1, `${slug}: no banner`);
      if (await hero.count()) {
        const h = await hero.evaluate(async img => { await img.decode(); return { src: img.currentSrc, w: img.naturalWidth, h: img.naturalHeight, srcset: img.getAttribute('srcset') }; });
        check(h.src.includes(`/tiles/${topic}/${slug}-`), `${slug}: banner shows ${h.src}`);
        check(h.w === RATIO * h.h, `${slug}: banner is ${h.w}x${h.h}, not 3:1`);
        for (const width of WIDTHS) check(h.srcset?.includes(`${slug}-${width}.webp ${width}w`), `${slug}: srcset lacks ${width}w`);
      }
      // Tile on the Sequences page uses the same image, filling the 3:1 mosaic exactly.
      await page.goto(`${base}/sequences/#sequence-${topic}`, { waitUntil: 'load' });
      const tile = page.locator(`#sequence-${topic} [data-mosaic-tile][href="/posts/${slug}/"]`);
      check(await tile.count() === 1, `${slug}: tile missing from ${topic}`);
      if (await tile.count()) {
        const art = await tile.getAttribute('data-art-src');
        check(art === `/assets/images/sequences/tiles/${topic}/${slug}-${WIDTHS.at(-1)}.webp`, `${slug}: tile art ${art}`);
        const fit = await page.evaluate(async ({ topic, art }) => {
          const mosaic = document.querySelector(`#sequence-${topic} [data-mosaic]`);
          const img = new Image(); img.src = art; await img.decode();
          const r = mosaic.getBoundingClientRect();
          return { image: img.naturalWidth / img.naturalHeight, frame: r.width / r.height };
        }, { topic, art });
        check(Math.abs(fit.image - fit.frame) < 0.02, `${slug}: tile image ${fit.image.toFixed(2)}:1 vs mosaic ${fit.frame.toFixed(2)}:1`);
      }
    }
  } finally { await browser.close(); }
  if (failures.length) {
    console.error(`${failures.length} failures:\n${failures.join('\n')}`);
    process.exitCode = 1;
  } else console.log(`Verified ${banners.length} banner(s) as 3:1 essay banners and matching sequence tiles.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
