const assert = require('node:assert/strict');
const path = require('node:path');
const { mkdirSync, readFileSync } = require('node:fs');
const { chromium } = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');

const base = process.env.BLOG_URL || 'http://127.0.0.1:4418';
const out = process.env.QA_OUTPUT || path.resolve(__dirname, '../qa/pixels');
const route = base + '/pixels/';
const photos = readFileSync(path.resolve(__dirname, '../_data/pixels.yml'), 'utf8').split('\n- src: ').length - 1;

const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const frameBoxes = page => page.evaluate(() => [...document.querySelectorAll('.pixels__frame')].map(li => {
  const r = li.querySelector('img').getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) };
}));
const decodeAll = page => page.evaluate(() => Promise.all([...document.querySelectorAll('.pixels__frame img')].map(img => { img.loading = 'eager'; return img.decode().catch(() => {}); })));

(async () => {
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  mkdirSync(out, { recursive: true });
  try {
    assert(photos >= 6, 'the data file lists the gallery photographs');

    // Static, no-JavaScript rendering
    const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    await plain.goto(route);
    const kicker = plain.locator('.pixels__kicker');
    assert.equal((await kicker.textContent()).trim(), 'Photographed by Sid');
    assert.equal((await plain.locator('h1#pixels-title').textContent()).trim(), 'Pixels');
    assert.equal((await plain.locator('.lw-header__subtitle').textContent()).trim(), 'Random Deviations', 'Pixels belongs to Random Deviations in the masthead');
    assert.equal(await plain.locator('.lw-top-nav a[aria-current="location"]').textContent(), 'Random Deviations');
    const type = await plain.evaluate(() => {
      const k = getComputedStyle(document.querySelector('.pixels__kicker'));
      const h = getComputedStyle(document.querySelector('#pixels-title'));
      const c = getComputedStyle(document.querySelector('.pixels__caption'));
      return { k: [k.textTransform, parseFloat(k.letterSpacing) / parseFloat(k.fontSize), k.fontFamily], h: [h.textTransform, h.fontFamily, h.fontWeight], c: [c.textTransform, parseFloat(c.letterSpacing) / parseFloat(c.fontSize), parseFloat(c.fontSize), c.fontFamily] };
    });
    assert.equal(type.k[0], 'uppercase'); assert(type.k[1] >= .25, 'kicker is widely tracked'); assert.match(type.k[2], /Source Sans 3/);
    assert.equal(type.h[0], 'uppercase'); assert.match(type.h[1], /Libertinus Serif/); assert.equal(type.h[2], '400');
    assert.equal(type.c[0], 'uppercase'); assert(type.c[1] >= .2, 'captions are tracked'); assert(type.c[2] >= 10 && type.c[2] <= 12, 'captions are small but legible'); assert.match(type.c[3], /Source Sans 3/);
    assert.equal(await plain.locator('.pixels__frame').count(), photos, 'every photograph is rendered without JavaScript');
    assert.equal(await plain.locator('[data-pixels-views]').isVisible(), false, 'view controls need JavaScript');
    assert.match(await plain.locator('.pixels__frame').first().locator('.pixels__caption').textContent(), /Frame 01, Place, Year/);
    assert.equal(await plain.locator('.pixels__frame a').first().getAttribute('href'), '/assets/images/pixels/placeholder-01.webp');
    await decodeAll(plain);
    const plainBoxes = await frameBoxes(plain);
    assert.equal(new Set(plainBoxes.map(b => b.x)).size, 3, 'no-JavaScript fallback is a three-column grid');
    assert(await plain.locator('.pixels__draft').isVisible(), 'placeholder frames are labelled as such');
    await plain.close();

    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(route);
    await decodeAll(page);
    const views = page.locator('[data-pixels-views]');
    assert(await views.isVisible());
    assert.deepEqual((await views.locator('button').allTextContents()).map(s => s.trim()), ['Carousel', 'Grid', 'List', 'Fullscreen']);
    const button = name => views.getByRole('button', { name, exact: true });
    assert.equal(await button('Carousel').getAttribute('aria-pressed'), 'true', 'opens on Carousel');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.pixels__frame')).opacity === '1');
    await page.screenshot({ path: path.join(out, 'carousel-1440.png') });

    // Carousel
    const scroller = page.locator('.pixels__frames');
    let boxes = await frameBoxes(page);
    assert.equal(new Set(boxes.map(b => b.y)).size, 1, 'carousel frames share one row');
    const expectedHeight = Math.min(900 * .62, 600);
    assert(boxes.every(b => Math.abs(b.h - expectedHeight) <= 1), `carousel frames are ${expectedHeight}px tall: ${boxes.map(b => b.h)}`);
    const car = await scroller.evaluate(el => { const r = el.getBoundingClientRect(); const c = getComputedStyle(el); return { left: r.left, right: r.right, snap: c.scrollSnapType, over: el.scrollWidth > el.clientWidth, vw: document.documentElement.clientWidth }; });
    assert(Math.abs(car.left) <= 1 && Math.abs(car.right - car.vw) <= 1, 'carousel bleeds to both viewport edges');
    assert.match(car.snap, /x mandatory/); assert(car.over, 'carousel scrolls horizontally');
    assert(await noOverflow(page), 'carousel does not widen the document');
    const before = await scroller.evaluate(el => el.scrollLeft);
    await page.getByRole('button', { name: 'Next photograph' }).click();
    await page.waitForFunction(b => document.querySelector('.pixels__frames').scrollLeft > b + 100, before);
    await page.getByRole('button', { name: 'Previous photograph' }).click();
    await page.waitForFunction(() => document.querySelector('.pixels__frames').scrollLeft < 5);
    await scroller.focus(); await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('.pixels__frames').scrollLeft > 100);

    // Grid
    await button('Grid').click();
    assert.equal(await button('Grid').getAttribute('aria-pressed'), 'true');
    assert.equal(await button('Carousel').getAttribute('aria-pressed'), 'false');
    assert.equal(new URL(page.url()).searchParams.get('view'), 'grid', 'the selected view is shareable');
    boxes = await frameBoxes(page);
    assert.equal(new Set(boxes.map(b => b.x)).size, 3, 'desktop grid has three columns');
    const firstRow = boxes.slice(0, 3);
    assert(Math.max(...firstRow.map(b => b.bottom)) - Math.min(...firstRow.map(b => b.bottom)) <= 1, 'grid rows share a bottom edge');
    assert(new Set(boxes.map(b => b.h)).size >= 3, 'grid frames keep their own proportions');
    assert.equal(await page.locator('.pixels__frame img').first().evaluate(img => getComputedStyle(img).borderRadius), '0px', 'photographs have square corners');
    assert(await noOverflow(page));
    await page.evaluate(async () => { for (const li of document.querySelectorAll('.pixels__frame')) { li.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); });
    await page.waitForFunction(() => [...document.querySelectorAll('.pixels__frame')].every(li => getComputedStyle(li).opacity === '1'));
    await page.locator('.pixels').screenshot({ path: path.join(out, 'grid-1440.png') });
    await page.reload(); await decodeAll(page);
    assert.equal(await button('Grid').getAttribute('aria-pressed'), 'true', 'reload keeps the shared view');

    // List
    await button('List').click();
    const list = await page.evaluate(() => {
      const main = document.querySelector('.pixels').getBoundingClientRect();
      return [...document.querySelectorAll('.pixels__frame')].map(li => {
        const r = li.getBoundingClientRect(); const d = li.querySelector('.pixels__description');
        const below = li.querySelector('figcaption').getBoundingClientRect().top >= li.querySelector('img').getBoundingClientRect().bottom;
        return { below, center: r.left + r.width / 2, mainCenter: main.left + main.width / 2, width: r.width, desc: d && d.getBoundingClientRect().height > 0 ? d.textContent.trim() : '' };
      });
    });
    assert(list.every(f => f.below), 'list captions sit beneath their photographs');
    assert(list.every(f => Math.abs(f.center - f.mainCenter) <= 1 && f.width <= 980), 'list frames are centered and at most 980px wide');
    assert(list.every(f => f.desc === 'Description to come.'), 'list shows each description');
    assert(await noOverflow(page));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.pixels__frame')).opacity === '1');
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(out, 'list-1440.png') });

    // Fullscreen
    await button('Fullscreen').click();
    const dialog = page.getByRole('dialog', { name: 'Photograph viewer' });
    await dialog.waitFor();
    assert.equal((await dialog.locator('.pixels-viewer__count').textContent()).trim(), `1 / ${photos}`);
    assert.match(await dialog.locator('img').getAttribute('src'), /placeholder-01\.webp$/);
    assert.match(await dialog.locator('.pixels-viewer__caption').textContent(), /Frame 01, Place, Year/);
    await page.keyboard.press('ArrowRight');
    assert.equal((await dialog.locator('.pixels-viewer__count').textContent()).trim(), `2 / ${photos}`);
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
    assert.equal((await dialog.locator('.pixels-viewer__count').textContent()).trim(), `${photos} / ${photos}`, 'viewer wraps around');
    assert.equal(await page.evaluate(() => document.activeElement.matches('dialog')), true, 'the viewer takes focus itself, not its Close button');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.pixels-viewer')).opacity === '1');
    await page.screenshot({ path: path.join(out, 'fullscreen-1440.png') });
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Fullscreen', 'focus returns to the trigger');
    assert.equal(await button('List').getAttribute('aria-pressed'), 'true', 'fullscreen keeps the underlying view');
    await button('Grid').click();
    await page.locator('.pixels__frame a').nth(2).click();
    await dialog.waitFor();
    assert.equal((await dialog.locator('.pixels-viewer__count').textContent()).trim(), `3 / ${photos}`, 'opening a frame starts at that frame');
    assert.equal(await page.locator('.mfp-wrap').count(), 0, 'the theme lightbox does not open on top of the viewer');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await dialog.waitFor({ state: 'hidden' });

    // Dark mode tokens
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.waitForTimeout(400);
    const dark = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const probe = v => { const s = document.createElement('span'); s.style.color = `var(${v})`; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
      return { title: getComputedStyle(document.querySelector('#pixels-title')).color, caption: getComputedStyle(document.querySelector('.pixels__caption')).color, primary: probe('--text-primary'), secondary: probe('--text-secondary'), _: root.colorScheme };
    });
    assert.equal(dark.title, dark.primary); assert.equal(dark.caption, dark.secondary);
    await page.screenshot({ path: path.join(out, 'grid-1440-dark.png') });
    await page.close();

    // Responsive widths, all views
    for (const width of [320, 390, 768, 1024]) {
      const p = await browser.newPage({ viewport: { width, height: 844 } });
      await p.goto(route); await decodeAll(p);
      for (const name of ['Carousel', 'Grid', 'List']) {
        await p.locator('[data-pixels-views]').getByRole('button', { name, exact: true }).click();
        assert(await noOverflow(p), `${name} fits ${width}px`);
        const b = await frameBoxes(p);
        if (name === 'Grid') assert.equal(new Set(b.map(x => x.x)).size, width <= 760 ? 2 : 3, `${width}px grid columns`);
        if (name === 'List') assert(b.every(x => x.x >= 0 && x.right <= width), `${width}px list frames fit`);
        if (width === 390) {
          await p.evaluate(async () => { for (const li of document.querySelectorAll('.pixels__frame')) { li.scrollIntoView({ block: 'center', inline: 'nearest' }); await new Promise(r => setTimeout(r, 100)); } scrollTo(0, 0); document.querySelector('.pixels__frames').scrollLeft = 0; });
          await p.waitForTimeout(1300);
          await p.screenshot({ path: path.join(out, `${name.toLowerCase()}-390.png`), fullPage: name !== 'Carousel' });
        }
      }
      const views = await p.locator('[data-pixels-views] button').evaluateAll(bs => bs.map(b => b.getBoundingClientRect().height));
      assert(views.every(h => h >= 44) || width > 760, 'view buttons are touch-sized on phones');
      await p.close();
    }

    // Reduced motion
    const calm = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await calm.goto(route + '?view=grid');
    const motion = await calm.evaluate(() => [...document.querySelectorAll('.pixels__frame, .pixels__frame img')].map(el => getComputedStyle(el).transitionDuration));
    assert(motion.every(d => d.split(',').every(v => parseFloat(v) === 0)), 'reduced motion removes transitions');
    await calm.close();

    console.log(`Verified Pixels: ${photos} frames; no-JS grid; carousel, grid, list and fullscreen views; shareable view; keyboard; dark mode; 320–1440px; reduced motion.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
