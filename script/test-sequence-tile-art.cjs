const assert = require('node:assert/strict');
const { chromium } = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(new URL('/sequences/', process.env.BLOG_URL || 'http://127.0.0.1:4407').href);
    const tabs = page.getByRole('tab');
    assert.equal(await tabs.count(), 6);
    const { data } = JSON.parse(require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../_research/.generated/content.json'), 'utf8'));
    const allSources = new Set();
    let newImages = 0;
    for (const tab of await tabs.all()) {
      await tab.click();
      const mosaic = page.locator('[data-mosaic]:visible');
      const tiles = mosaic.locator('[data-mosaic-tile]');
      const images = mosaic.locator('[data-mosaic-art]');
      assert.equal(await images.count(), 1, 'one full-matrix image behind nine links');
      assert.deepEqual(await images.boundingBox(), await mosaic.boundingBox());
      const defaultArt = await images.getAttribute('src');
      const topic = (await tab.getAttribute('href')).replace('#sequence-', '');
      const featured = data.sequences.find(sequence => sequence.slug === topic).posts.slice(0, 8);
      assert.equal(defaultArt.includes('/tiles/'), featured.some(slug => data.sequence_tile_art[topic]?.[slug]), 'show available essay artwork by default');
      assert.equal(await tiles.count(), 9);
      for (const [i, tile] of (await tiles.all()).entries()) {
        const src = await tile.getAttribute('data-art-src');
        const href = await tile.getAttribute('href');
        const expected = i === 8 ? '_overview' : href?.split('/').filter(Boolean).at(-1) || `_interlude-${i}`;
        if (src.includes('/tiles/')) {
          assert(src.includes(`/tiles/${topic}/${expected}-`), `art is tied to its topic and essay: ${src}`);
          newImages++;
        } else {
          assert(src.includes('/provisional/composition-'), `unfinished tiles retain full provisional art: ${src}`);
        }
        await tile.hover();
        await page.waitForFunction(({src, i}) => {
          const mosaic = document.querySelector('.sequence-panel:not([hidden]) [data-mosaic]');
          const image = mosaic.querySelector('[data-mosaic-art]');
          return mosaic.dataset.active === String(i) && image.getAttribute('src') === src && image.complete && image.naturalWidth > 0;
        }, {src, i});
        assert.deepEqual(await images.boundingBox(), await mosaic.boundingBox());
        allSources.add(`${topic}:${i}`);
      }
      await tiles.first().focus();
      await page.keyboard.press('ArrowRight');
      assert(await tiles.nth(1).evaluate(element => element === document.activeElement), 'keyboard navigation still works');
      await page.keyboard.press('Escape');
      await page.waitForFunction(src=>document.querySelector('.sequence-panel:not([hidden]) [data-mosaic-art]').getAttribute('src')===src, defaultArt);
    }
    assert.equal(allSources.size, 54);
    // Expected count comes from the tile-art manifest, so adding artwork never needs a test edit.
    const expectedImages = data.sequences.reduce((sum, topic) => sum + Array.from({ length: 9 }, (_, cell) => {
      const slug = topic.posts.slice(0, 8)[cell];
      return cell === 8 ? '_overview' : slug || `_interlude-${cell}`;
    }).filter(key => data.sequence_tile_art[topic.slug]?.[key]).length, 0);
    assert.equal(newImages, expectedImages, 'all available illustrations are integrated');
    assert.deepEqual(errors, []);
    console.log(`${newImages} new and ${allSources.size - newImages} provisional full-grid preview states verified.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
