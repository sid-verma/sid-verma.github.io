import { test, expect } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { content } from '../src/lib/content.ts';
import figureManifest from '../../_data/article_figures.json' with { type: 'json' };

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4330') ? route.continue() : route.abort());
});

test('site migration share previews are crawler-readable, correctly sized and matched to each essay', async ({ page, request }) => {
  test.setTimeout(120000);
  const images = new Set();
  for (const post of content.posts.filter(post => post.layout !== 'deviations')) {
    const response = await request.get(post.path, { headers: { 'User-Agent': 'LinkedInBot/1.0' } });
    expect(response.status()).toBe(200);
    const metadata = await page.evaluate(html => {
      const document = new DOMParser().parseFromString(html, 'text/html');
      const meta = Object.fromEntries([...document.head.querySelectorAll('meta[property], meta[name]')].map(tag => [tag.getAttribute('property') || tag.getAttribute('name'), tag.getAttribute('content')]));
      return {
        meta, canonical: document.querySelector('link[rel="canonical"]').href,
        share: document.querySelector('[aria-label="Share on LinkedIn"]').href,
        image: document.querySelector('.article-share-preview img').getAttribute('src'),
        footer: document.querySelector('footer .page__footer-copyright').textContent,
        footerLinks: document.querySelectorAll('footer .page__footer-copyright a').length,
        plainCitation: document.querySelector('[data-citation-text]').value,
        bibtex: document.querySelector('[data-citation-bibtex]').value,
      };
    }, await response.text());
    const canonical = `https://sid-verma.github.io${post.path}`;
    expect(metadata.canonical).toBe(canonical);
    const sharedArticle = new URL(new URL(metadata.share).searchParams.get('url'));
    expect(sharedArticle.origin + sharedArticle.pathname).toBe(canonical);
    expect([...sharedArticle.searchParams.keys()]).toEqual(['share']);
    expect(metadata.plainCitation).toContain(canonical);
    expect(metadata.plainCitation).not.toContain('?share=');
    expect(metadata.meta['og:url']).toBe(canonical);
    expect(metadata.meta['og:title']).toBe(post.title);
    expect(metadata.meta.citation_author).toBe('Siddharth Verma');
    expect(metadata.plainCitation).toMatch(/^Siddharth Verma \(\d{4}\)/);
    expect(metadata.bibtex).toContain('author = {Siddharth Verma}');
    expect(metadata.meta['og:description'].length).toBeGreaterThan(0);
    expect(metadata.meta['og:description'].length).toBeLessThanOrEqual(200);
    expect(metadata.meta['og:description']).not.toMatch(/<[^>]+>|\n/);
    expect(metadata.meta['og:image']).toBe(`https://sid-verma.github.io${metadata.image}`);
    expect(metadata.meta['og:image:secure_url']).toBe(metadata.meta['og:image']);
    expect(metadata.meta['og:image:type']).toBe('image/png');
    expect(metadata.meta['og:image:width']).toBe('1200');
    expect(metadata.meta['og:image:height']).toBe('630');
    expect(metadata.meta['og:image:alt']).toContain(post.title);
    expect(metadata.meta['twitter:card']).toBe('summary_large_image');
    expect(metadata.meta['twitter:image']).toBe(metadata.meta['og:image']);
    const image = await request.get(metadata.image, { headers: { 'User-Agent': 'LinkedInBot/1.0' } });
    expect(image.status()).toBe(200);
    expect(image.headers()['content-type']).toContain('image/png');
    const body = await image.body();
    expect(sharedArticle.searchParams.get('share')).toBe(createHash('sha256').update(body).digest('hex').slice(0, 12));
    expect(body.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(body.readUInt32BE(16)).toBe(1200);
    expect(body.readUInt32BE(20)).toBe(630);
    expect(body[24]).toBe(8); // Eight-bit palette, with no full-frame alpha channel.
    expect(body[25]).toBe(3);
    expect(metadata.meta.robots).toContain('max-image-preview:large');
    expect(metadata.meta.robots).not.toContain('noimageindex');
    expect(metadata.meta.googlebot).toContain('noimageindex');
    expect(metadata.meta.bingbot).toContain('noimageindex');
    expect(body.length).toBeLessThan(5_000_000);
    images.add(metadata.image);
    expect(metadata.footer).toBe('© 2027 Siddharth Verma.');
    expect(metadata.footerLinks).toBe(0);
  }
  expect(images.size).toBe(50);
  await page.goto('/posts/deep-research-agents/');
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /search papers, manage evidence/);
  await page.setViewportSize({ width: 1512, height: 1000 });
  await page.getByText('Preview link card', { exact: true }).click();
  const preview = page.locator('.article-share-preview img');
  await expect(preview).toBeVisible();
  await expect(preview).toHaveJSProperty('naturalWidth', 1200);
  const bounds = await preview.boundingBox();
  expect(bounds.width / bounds.height).toBeCloseTo(1200 / 630, 1);
  await expect(page.locator('.article-share-preview__title')).toHaveText('Deep Research Agents: From Literature Search to Scientific Discovery');
  expect(await page.locator('.article-share-preview__title').evaluate(element => getComputedStyle(element).textAlign)).toBe('start');
});

test('site migration editorial template preserves the measured hierarchy and all figure replacements', async ({ page, request }) => {
  test.setTimeout(120000);
  const essays = content.posts.filter(post => post.layout !== 'deviations');
  let figureCount = 0;
  await page.setViewportSize({ width: 1512, height: 1000 });
  for (const post of essays) {
    await page.goto(post.path, { waitUntil: 'domcontentloaded' });
    const geometry = await page.locator('.page__content').evaluate(element => ({ width: element.querySelector('.article-columns__main').getBoundingClientRect().width, size: getComputedStyle(element).fontSize }));
    expect(geometry.width).toBeCloseTo(716, 0);
    expect(geometry.size).toBe('16px');
    await expect(page.getByRole('button', { name: 'Cite this essay', exact: true })).toBeVisible();
    await expect(page.locator('.article-tools time')).toHaveAttribute('datetime', post.date);
    const figures = page.locator('[data-article-figure]');
    figureCount += await figures.count();
    for (const figure of await figures.all()) {
      const image = figure.locator('img');
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveJSProperty('complete', true);
      expect(await image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
      await expect(image).toHaveAttribute('src', /\/assets\/diagrams\/editorial\/.*\.svg$/);
      const centers = await figure.evaluate(element => {
        const frame = element.getBoundingClientRect();
        const art = element.querySelector('img').getBoundingClientRect();
        return Math.abs(frame.left + frame.width / 2 - art.left - art.width / 2);
      });
      expect(centers).toBeLessThan(1);
      await expect(figure.locator('figcaption .figure-number')).toBeVisible();
    }
    await expect(page.locator('.page__content iframe')).toHaveCount(0);
  }
  expect(figureCount).toBe(Object.keys(figureManifest).length);
  for (const figure of Object.values(figureManifest)) {
    const response = await request.get(figure.path);
    expect(response.status()).toBe(200);
    const source = await response.text();
    expect(source).toContain('<svg');
    expect(source).toContain('<title');
    expect(source).not.toContain('<foreignObject');
    expect(source).not.toContain('<script');
    await page.goto(figure.path);
    const clipped = await page.locator('svg').evaluate(svg => {
      const bounds = svg.viewBox.baseVal;
      return [...svg.querySelectorAll('text')].filter(text => {
        const box = text.getBBox();
        return box.x < 0 || box.y < 0 || box.x + box.width > bounds.width || box.y + box.height > bounds.height;
      }).map(text => text.textContent);
    });
    expect(clipped, figure.path).toEqual([]);
  }
});

test('site migration editorial citations support copying, download and blocked clipboard access', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.__citationCopy = text; } } });
  });
  await page.goto('/posts/deep-research-agents/');
  await expect(page.locator('[data-scroll-rail] [aria-current]')).toHaveAttribute('href', '#page-title');
  const opener = page.getByRole('button', { name: 'Cite this essay', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Cite this essay', exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Copy BibTeX', exact: true }).click();
  expect(await page.evaluate(() => window.__citationCopy)).toContain('year = {2025}');
  expect(await page.evaluate(() => window.__citationCopy)).toContain('https://sid-verma.github.io/posts/deep-research-agents/');
  await expect(dialog.getByRole('status')).toHaveText('Copied to clipboard.');
  const download = dialog.getByRole('link', { name: 'Download .bib file ↓' });
  expect(decodeURIComponent(await download.getAttribute('href'))).toContain('@misc{verma2025deepresearchagents');
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await page.getByRole('button', { name: 'Copy article link' }).click();
  expect(await page.evaluate(() => window.__citationCopy)).toBe('https://sid-verma.github.io/posts/deep-research-agents/');
  await expect(page.getByRole('link', { name: 'Share on LinkedIn' })).toHaveAttribute('href', /url=https%3A%2F%2Fsid-verma.github.io/);
  await opener.click();
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('Clipboard blocked'); }; });
  await dialog.getByRole('button', { name: 'Copy citation', exact: true }).click();
  await expect(dialog.getByRole('status')).toHaveText('Select and copy the highlighted citation.');
  await expect(dialog.getByRole('textbox', { name: 'Plain text citation' })).toBeFocused();
});

test('site migration editorial figures zoom, pan, navigate and restore keyboard focus', async ({ page }) => {
  await page.goto('/posts/statistical-learning-theory/');
  const figure = page.locator('[data-article-figure] a').first();
  await figure.click();
  const dialog = page.getByRole('dialog', { name: 'Enlarged article figure' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-figure-counter]')).toHaveText('1 / 5');
  const fits = () => dialog.locator('.figure-viewer__viewport').evaluate(element => element.scrollHeight <= element.clientHeight + 2 && element.scrollWidth <= element.clientWidth + 2);
  expect(await fits()).toBe(true);
  await dialog.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(dialog.locator('[data-zoom-level]')).toHaveText('150%');
  expect(await dialog.locator('.figure-viewer__viewport').evaluate(element => element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight)).toBe(true);
  await dialog.getByRole('button', { name: 'Fit', exact: true }).click();
  expect(await fits()).toBe(true);
  await dialog.getByRole('button', { name: 'Next figure' }).click();
  await expect(dialog.locator('[data-figure-counter]')).toHaveText('2 / 5');
  await expect(dialog.getByRole('img')).toHaveAttribute('src', /statistical-learning-theory-2\.svg$/);
  await page.keyboard.press('Escape');
  await expect(figure).toBeFocused();
  for (const width of [320, 390, 768, 1100, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await figure.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const box = await dialog.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    await dialog.getByRole('button', { name: 'Close figure' }).click();
  }
});

test('site migration editorial disclosures retain fragment navigation and work without JavaScript', async ({ page, browser }) => {
  const post = content.posts.find(item => item.slug === 'classical-machine-learning-algorithms');
  const references = post.article.sections.find(section => section.kind === 'references');
  await page.goto(post.path + '#' + references.id);
  await expect(page.locator('.article-disclosure')).toHaveJSProperty('open', true);
  await expect(page.locator('#' + references.id)).toBeVisible();
  await page.goto('/posts/deep-research-agents/');
  await page.locator('summary').filter({ has: page.locator('#article-questions') }).click();
  const question = page.locator('.article-question').first();
  await question.locator('summary').click();
  await expect(question.locator('div')).toBeVisible();
  await page.goto('/posts/deep-research-agents/#article-questions-1');
  await expect(page.locator('.article-question').first()).toHaveJSProperty('open', true);
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 900 } });
  const noJs = await context.newPage();
  await noJs.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4330') ? route.continue() : route.abort());
  await noJs.goto(post.path);
  await noJs.locator('.article-disclosure > summary').click();
  await expect(noJs.locator('.article-disclosure__body')).toBeVisible();
  await noJs.locator('[data-citation-fallback] > summary').click();
  await expect(noJs.getByRole('textbox', { name: 'BibTeX citation' })).toBeVisible();
  expect(await noJs.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const link = noJs.locator('[data-article-figure] a').first();
  await expect(link).toHaveAttribute('href', /\.svg$/);
  await context.close();
});

test('site migration keeps home filters, history, search and theme usable', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const visiblePosts = content.posts.filter(post => !post.hidden && post.layout !== 'deviations');
  const filteredCount = visiblePosts.filter(post => post.tags.includes('research-agents')).length;
  const rows = page.locator('[data-lw-post-row]');
  await expect(rows).toHaveCount(visiblePosts.length);
  await expect(page.locator('[data-featured-post] h2 a')).toHaveAttribute('href', visiblePosts[0].path);
  await expect(page.locator('.lw-home a[href="/random-deviations/"]')).toHaveCount(0);
  await expect(page.locator('.lw-top-nav').getByRole('link', { name: 'Random Deviations' })).toHaveAttribute('href', '/random-deviations/');
  await expect(page.locator('[data-year-index], [data-density-toggle]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Posts by year' })).toHaveCount(0);
  await expect(page.locator('[data-tag-select] option[value="trivia"]')).toHaveCount(0);
  await expect(page.locator('[data-scroll-rail] a[href^="#year-"]')).toHaveCount(new Set(visiblePosts.map(post => post.date.slice(0, 4))).size);
  await expect(rows.first().locator('.lw-post-row__excerpt')).toBeHidden();
  await page.getByLabel('Sort posts').selectOption('oldest');
  await expect(rows.first().locator('time')).toHaveAttribute('datetime', visiblePosts.at(-1).date);
  await page.getByLabel('Sort posts').selectOption('newest');
  await page.getByLabel('Filter by tag').selectOption('research-agents');
  await expect(page.locator('[data-lw-post-row]:visible')).toHaveCount(filteredCount);
  await expect(page.locator('[data-scroll-rail] a[href^="#year-"]')).toHaveCount(await page.locator('[data-year-group]:visible').count());
  await expect(page).toHaveURL(/tag=research-agents/);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('[data-lw-post-row]:visible')).toHaveCount(visiblePosts.length);
  await page.goBack();
  await expect(page.locator('[data-lw-post-row]:visible')).toHaveCount(filteredCount);
  await page.getByRole('button', { name: 'Open search', exact: true }).click();
  await page.getByRole('searchbox').fill('difference');
  await expect(page.locator('#results a[href="/posts/difference-in-differences/"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#lw-search-overlay')).toHaveAttribute('aria-hidden', 'true');
  await page.locator('#theme-toggle').click();
  const theme = await page.locator('html').getAttribute('data-theme');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  expect(errors).toEqual([]);
});

test('site migration preserves every article fragment and responsive reading', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 900 });
  for (const post of content.posts.filter(post => post.layout !== 'deviations')) {
    await page.goto(post.path, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1#page-title')).toHaveText(post.title);
    await expect(page.locator('.page__content')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), post.path).toBe(true);
    for (const heading of post.headings) {
      expect(await page.locator('.page__content').evaluate((element, id) => !!element.querySelector('[id="' + CSS.escape(id) + '"]'), heading.id)).toBe(true);
    }
    await expect(page.locator('[data-scroll-rail]')).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

test('site migration keeps all primary pages available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 900 } });
  const page = await context.newPage();
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4330') ? route.continue() : route.abort());
  for (const path of ['/', '/sequences/', '/about/', '/contact/', '/categories/', '/random-deviations/']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path).toBe(true);
  }
  await page.goto('/contact/');
  await expect(page.getByRole('link', { name: 'Book a 30-minute chat' })).toHaveAttribute('href', 'https://app.cal.com/siddharth-verma-h0gllg/30m');
  await page.goto('/random-deviations/');
  await expect(page.locator('.deviations-cell')).toHaveCount(15);
  await expect(page.locator('.deviations-cell[aria-hidden="true"]')).toHaveCount(12);
  await expect(page.getByRole('link', { name: 'Pixels', exact: true })).toHaveAttribute('href', '/pixels/');
  const arena = page.getByRole('link', { name: 'Are.na (opens in a new tab)', exact: true });
  await expect(arena).toHaveAttribute('href', 'https://www.are.na/siddharth-verma');
  await expect(arena).toHaveAttribute('target', '_blank');
  await expect(arena).toHaveAttribute('rel', 'noopener noreferrer');
  for (const image of await page.locator('.deviations-tile img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty('complete', true);
    expect(await image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
  }
  await page.getByRole('link', { name: 'Pixels', exact: true }).click();
  await expect(page).toHaveURL(/\/pixels\/$/);
  await expect(page.locator('h1#pixels-title')).toHaveText('Pixels');
  await expect(page.locator('.lw-top-nav a[aria-current="location"]')).toHaveText('Random Deviations');
  await expect(page.locator('.pixels__frame')).not.toHaveCount(0);
  await expect(page.locator('[data-pixels-views]')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  for (const image of (await page.locator('.pixels__frame img').all()).slice(0, 3)) {
    await expect(image).toHaveJSProperty('complete', true);
    expect(await image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page).toHaveTitle('Pixels - sidv.log');
  await page.goto('/random-deviations/');
  await page.getByRole('link', { name: 'Trivia', exact: true }).click();
  await expect(page).toHaveURL(/\/random-deviations\/trivia-guide\/$/);
  await expect(page.locator('.trivia-guide p')).toHaveCount(2);
  await expect(page.locator('.trivia-guide p').first()).toHaveCSS('text-align', 'justify');
  await expect(page.getByRole('link', { name: 'Kumar Varun', exact: true })).toHaveAttribute('href', 'https://www.youtube.com/@KumarVarunOfficial');
  await expect(page.getByRole('link', { name: 'Play Trivia', exact: true })).toHaveAttribute('href', '/random-deviations/trivia/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await context.close();
});

test('site migration renders slow liquid wallpaper with theme and static fallbacks', async ({ page, browser }) => {
  const errors = [], wallpaperRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url().includes('sepia-wallpaper')) wallpaperRequests.push(request.url()); });
  await page.addInitScript(() => {
    window.wallpaperSamples = { time: [], dark: null, spectrum: null, wake: [], contexts: 0, captureFrame: null };
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl') window.wallpaperSamples.contexts++;
      return context.call(this, type, ...args);
    };
    const names = new WeakMap();
    const location = WebGLRenderingContext.prototype.getUniformLocation;
    WebGLRenderingContext.prototype.getUniformLocation = function (program, name) {
      const result = location.call(this, program, name);
      if (result) names.set(result, name);
      return result;
    };
    const uniform = WebGLRenderingContext.prototype.uniform1f;
    WebGLRenderingContext.prototype.uniform1f = function (location, value) {
      if (names.get(location) === 'time') window.wallpaperSamples.time.push({ value, wall: performance.now() });
      if (names.get(location) === 'dark') window.wallpaperSamples.dark = value;
      if (names.get(location) === 'spectrum') window.wallpaperSamples.spectrum = value;
      return uniform.call(this, location, value);
    };
    const uniformVector = WebGLRenderingContext.prototype.uniform3fv;
    WebGLRenderingContext.prototype.uniform3fv = function (location, value) {
      if (names.get(location) === 'wake[0]') window.wallpaperSamples.wake = Array.from(value);
      return uniformVector.call(this, location, value);
    };
    const draw = WebGLRenderingContext.prototype.drawArrays;
    const sample = new Uint8Array(32 * 32 * 4);
    WebGLRenderingContext.prototype.drawArrays = function (...args) {
      draw.apply(this, args);
      const capture = window.wallpaperSamples.captureFrame;
      if (!capture) return;
      window.wallpaperSamples.captureFrame = null;
      // Sample immediately after drawing, before the browser clears the drawing buffer.
      this.readPixels(Math.floor(this.drawingBufferWidth / 2) - 16,
        Math.floor(this.drawingBufferHeight / 2) - 16, 32, 32, this.RGBA, this.UNSIGNED_BYTE, sample);
      capture(Array.from(sample));
    };
  });
  await page.setViewportSize({ width: 1512, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/random-deviations/');
  const canvas = page.locator('[data-liquid-wallpaper]');
  await expect(canvas).toHaveAttribute('data-wallpaper-state', 'running');
  const initial = await page.evaluate(() => window.wallpaperSamples.time.at(-1));
  const initialSpectrum = await page.evaluate(() => window.wallpaperSamples.spectrum);
  expect(initialSpectrum).toBeGreaterThanOrEqual(0);
  const gridBefore = await page.locator('.deviations-grid').boundingBox();
  const frameDigest = async () => {
    const pixels = await page.evaluate(() => new Promise(resolve => { window.wallpaperSamples.captureFrame = resolve; }));
    return createHash('sha256').update(Buffer.from(pixels)).digest('hex');
  };
  const firstPixels = await frameDigest();
  await expect.poll(frameDigest).not.toBe(firstPixels);
  await page.waitForFunction(start => window.wallpaperSamples.time.at(-1).wall >= start + 500, initial.wall);
  const later = await page.evaluate(() => window.wallpaperSamples.time.at(-1));
  expect(later.value).toBeGreaterThan(initial.value);
  expect((later.value - initial.value) / ((later.wall - initial.wall) / 1000)).toBeLessThanOrEqual(.30);
  expect(await page.evaluate(() => window.wallpaperSamples.spectrum)).toBeGreaterThan(initialSpectrum);
  const tile = await page.getByRole('link', { name: 'Trivia', exact: true }).boundingBox();
  await page.mouse.move(tile.x + tile.width / 2, tile.y + tile.height / 2);
  const wakeStrength = () => page.evaluate(() => Math.max(0, ...window.wallpaperSamples.wake.filter((_, i) => i % 3 === 2)));
  await expect.poll(wakeStrength).toBeGreaterThan(.2);
  await expect.poll(wakeStrength).toBe(0);
  expect(await page.locator('.deviations-grid').boundingBox()).toEqual(gridBefore);
  expect(await canvas.evaluate(element => element.width * element.height)).toBeLessThan(1_403_000);
  await expect(page.locator('.deviations-motion-control')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: /pause.*animation/i })).toHaveCount(0);
  await expect(page.locator('.lw-header')).toHaveCSS('background-color', 'rgb(207, 232, 235)');
  await expect(page.locator('.page__footer')).toHaveCSS('background-color', 'rgb(185, 217, 225)');
  await page.locator('#theme-toggle').click();
  await expect.poll(() => page.evaluate(() => window.wallpaperSamples.dark)).toBe(1);
  await expect(page.locator('.lw-header')).toHaveCSS('background-color', 'rgb(241, 234, 219)');
  await expect(page.locator('.page__footer')).toHaveCSS('background-color', 'rgb(176, 123, 73)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(canvas).toHaveAttribute('data-wallpaper-state', 'static');
  await expect(canvas).toBeHidden();
  await expect(page.getByRole('link', { name: 'Pixels', exact: true })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(canvas).toHaveAttribute('data-wallpaper-state', 'running');
  await expect.poll(() => canvas.evaluate(element => element.width * element.height)).toBeLessThan(652_000);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await expect(page.getByRole('link', { name: 'Are.na (opens in a new tab)', exact: true })).toBeVisible();
  expect(wallpaperRequests).toEqual([]);
  expect(errors).toEqual([]);

  // Reduced motion at first load must avoid even allocating a graphics context.
  const reduced = await browser.newContext({ reducedMotion: 'reduce' });
  await reduced.addInitScript(() => {
    window.graphicsContexts = 0;
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl') window.graphicsContexts++;
      return original.call(this, type, ...args);
    };
  });
  const staticPage = await reduced.newPage();
  await staticPage.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4330') ? route.continue() : route.abort());
  await staticPage.goto('/random-deviations/');
  await expect(staticPage.locator('[data-liquid-wallpaper]')).toHaveAttribute('data-wallpaper-state', 'static');
  expect(await staticPage.evaluate(() => window.graphicsContexts)).toBe(0);
  await reduced.close();

  const fallback = await browser.newContext({ reducedMotion: 'no-preference' });
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return type === 'webgl' ? null : original.call(this, type, ...args); };
  });
  const fallbackPage = await fallback.newPage();
  await fallbackPage.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4330') ? route.continue() : route.abort());
  await fallbackPage.goto('/random-deviations/');
  await expect(fallbackPage.locator('[data-liquid-wallpaper]')).toHaveAttribute('data-wallpaper-state', 'unavailable');
  await expect(fallbackPage.locator('[data-liquid-wallpaper]')).toHaveCSS('opacity', '0');
  expect(await fallbackPage.locator('.deviations-stage').evaluate(element => getComputedStyle(element).backgroundImage)).toContain('radial-gradient');
  await fallbackPage.getByRole('link', { name: 'Pixels', exact: true }).click();
  await expect(fallbackPage.locator('main#main h1#pixels-title')).toHaveText('Pixels');
  await expect(fallbackPage.locator('[data-pixels-views]')).toBeVisible();
  await fallback.close();

  // Shared chrome follows the same palette on an ordinary essay and the gallery.
  await page.locator('#theme-toggle').click();
  for (const path of ['/posts/deep-research-agents/', '/pixels/']) {
    await page.goto(path);
    await expect(page.locator('.lw-header')).toHaveCSS('background-color', 'rgb(207, 232, 235)');
    await expect(page.locator('.page__footer')).toHaveCSS('background-color', 'rgb(185, 217, 225)');
    await expect(page.locator('.lw-header__brand')).toHaveCSS('color', 'rgb(23, 55, 70)');
    await expect(page.locator('.page__footer-copyright')).toHaveCSS('color', 'rgb(23, 55, 70)');
    expect(await page.locator('html').evaluate(root => getComputedStyle(root).getPropertyValue('--accent').trim())).toBe('#265e75');
    await expect(page.locator('[data-liquid-wallpaper]')).toHaveCount(0);
  }
});

test('site migration keeps the About heading row pinned and gives the typewriter a subtle theme cursor', async ({ page }) => {
  for (const [width, reducedMotion] of [[1512, 'no-preference'], [390, 'no-preference'], [1512, 'reduce']]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion });
    await page.goto('/about/', { waitUntil: 'networkidle' });
    await expect(page.locator('.lw-header')).toHaveAttribute('data-menu-ready', '');
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const banner = page.locator('[data-about-banner]');
    const heading = banner.locator('h1');
    const start = await heading.boundingBox();
    for (const y of [30, 100, 300]) {
      await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y);
      await expect.poll(async () => (await heading.boundingBox()).y).toBeCloseTo(start.y, 0);
      const masthead = await page.locator('.lw-header').boundingBox();
      expect((await banner.boundingBox()).y).toBeCloseTo(masthead.y + masthead.height, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const [theme, color] of [['light', 'rgb(229, 225, 218)'], ['dark', 'rgb(74, 70, 68)']]) {
    await page.goto('/about/');
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
    await page.locator('#experience').evaluate(section => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
    const cursor = page.locator('[data-about-headline]:not([hidden]) .about-resume__cursor');
    await expect(cursor).toHaveCSS('color', color);
    await expect(cursor).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('[data-about-headline="experience"] [data-about-typed] strong')).toHaveText('Applied Scientist.');
  }
  for (const [key, role] of [['research', 'AI/ML enthusiast.'], ['education', 'Lifelong Learner'], ['interests', 'Internet Explorer']]) {
    await page.getByRole('link', { name: key[0].toUpperCase() + key.slice(1), exact: true }).click();
    await expect(page.locator(`[data-about-headline="${key}"] [data-about-typed] strong`)).toHaveText(role);
  }
});

test('site migration introduces Siddharth with a keyboard and touch accessible sports tooltip', async ({ page, browser }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/about/');
  await expect(page.locator('[data-about-headline="intro"]')).toContainText("Hi! I'm Siddharth");
  await expect(page.locator('#intro .about-resume__intro').first()).toHaveText(content.data.about_resume.intro);
  await expect(page.locator('#intro .about-resume__intro').last()).toContainText('I’m also into puzzles, trivia, and photography.');
  const sports = page.getByRole('button', { name: 'sports', exact: true });
  const bubble = page.getByRole('tooltip', { includeHidden: true });
  await expect(bubble).toBeHidden();
  await sports.hover();
  await expect(bubble).toBeVisible();
  await expect(bubble).toHaveText('Soccer, basketball, tennis, pickleball, and other racket sports.');
  await expect(sports).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(bubble).toBeHidden();
  await page.mouse.move(0, 0);
  await sports.focus();
  await expect(bubble).toBeVisible();
  await sports.press('Escape');
  await expect(bubble).toBeHidden();
  await expect(sports).toBeFocused();
  await sports.press('Enter');
  await expect(bubble).toBeVisible();
  await page.locator('#theme-toggle').click();
  await expect(bubble).toBeHidden();
  await page.keyboard.press('Tab');
  await sports.focus();
  await expect(bubble).toBeVisible();
  await expect(bubble).toHaveCSS('background-color', 'rgb(60, 56, 54)');

  const touch = await browser.newContext({ viewport: { width: 320, height: 900 }, hasTouch: true, reducedMotion: 'reduce' });
  const mobile = await touch.newPage();
  await mobile.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4330') ? route.continue() : route.abort());
  await mobile.goto('/about/');
  const tap = mobile.getByRole('button', { name: 'sports', exact: true });
  await tap.tap();
  await expect(mobile.getByRole('tooltip')).toBeVisible();
  const bounds = await mobile.getByRole('tooltip').boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(15);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(305);
  await tap.tap();
  await expect(mobile.getByRole('tooltip', { includeHidden: true })).toBeHidden();
  await tap.tap();
  await mobile.locator('#theme-toggle').tap();
  await expect(mobile.getByRole('tooltip', { includeHidden: true })).toBeHidden();
  expect(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await touch.close();

  const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 900 } });
  const plainPage = await plain.newPage();
  await plainPage.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4330') ? route.continue() : route.abort());
  await plainPage.goto('/about/');
  await plainPage.getByRole('button', { name: 'sports', exact: true }).focus();
  await expect(plainPage.getByRole('tooltip')).toBeVisible();
  expect(await plainPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await plain.close();
});

test('site migration preserves sequence art, profile tabs and mobile navigation', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/sequences/');
  await expect(page.locator('[data-mosaic]')).toHaveCount(content.data.sequences.length);
  await expect(page.locator('[data-sequence-full]')).toHaveCount(content.data.sequences.length);
  await expect(page.getByRole('tab')).toHaveText(['Foundations', 'Ad Tech', 'Ranking & Retrieval', 'Causal Inference & Measurement', 'ML Operations', 'Agentic AI']);
  await expect(page.getByRole('tab', { name: 'Foundations', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Causal Inference & Measurement', exact: true }).click();
  for (const slug of ['ab-testing-statistics', 'ab-testing-designs']) {
    await expect(page.locator(`#sequence-causal-inference a[href="/posts/${slug}/"]`)).toBeVisible();
    await expect(page.locator(`#sequence-ad-tech-measurement a[href="/posts/${slug}/"]`)).toHaveCount(0);
  }
  await page.getByRole('tab', { name: 'Foundations', exact: true }).click();
  // Browsers conceal :visited colors from getComputedStyle. Apply the theme's
  // visited-link rule with an attribute selector of the same specificity.
  const visitedStyle = await page.addStyleTag({ content: 'a[data-visited-probe] { color: var(--link-color-visited, #3b5978); }' });
  const tileLinks = page.locator('#sequence-foundations a.mosaic-tile');
  await tileLinks.evaluateAll(tiles => tiles.forEach(tile => tile.setAttribute('data-visited-probe', '')));
  await page.waitForTimeout(250); // Let the shared link-color transition finish.
  expect(await tileLinks.evaluateAll(tiles => tiles.map(tile => getComputedStyle(tile).color))).toEqual(Array(await tileLinks.count()).fill('rgb(255, 255, 255)'));
  await tileLinks.nth(1).hover();
  const inactiveCopy = page.locator('#sequence-foundations .mosaic-tile:not(.is-active) .mosaic-tile__copy');
  expect(await inactiveCopy.evaluateAll(labels => labels.map(label => [getComputedStyle(label).color, getComputedStyle(label).fontWeight]))).toEqual(Array(await inactiveCopy.count()).fill(['rgb(255, 255, 255)', '200']));
  await tileLinks.evaluateAll(tiles => tiles.forEach(tile => tile.removeAttribute('data-visited-probe')));
  await visitedStyle.evaluate(style => style.remove());
  const art = page.locator('[data-mosaic-art]').first();
  await expect(art).toHaveJSProperty('complete', true);
  expect(await art.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await page.goto('/about/');
  await page.getByRole('link', { name: 'Experience', exact: true }).click();
  await expect(page.locator('#experience')).toBeVisible();
  await expect(page.locator('#experience .about-resume__card')).toHaveCount(content.data.about_resume.experience.length);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.locator('#lw-primary-nav')).toBeVisible();
  await page.locator('#lw-primary-nav').getByRole('link', { name: 'Sequences', exact: true }).click();
  await expect(page).toHaveURL(/\/sequences\/$/);
  expect(errors).toEqual([]);
});

test('site migration keeps ordinary essays below the JS budget and loads Svelte for the lab', async ({ page }) => {
  const scripts = new Map();
  page.on('response', async response => {
    if (response.request().resourceType() === 'script' && response.url().startsWith('http://127.0.0.1:4330')) {
      scripts.set(response.url(), response.body().then(buffer => gzipSync(buffer).length));
    }
  });
  await page.goto('/posts/difference-in-differences/', { waitUntil: 'networkidle' });
  expect([...scripts.keys()].some(url => /Counterfactual|client\./.test(url))).toBe(false);
  const bytes = (await Promise.all([...scripts.values()])).reduce((sum, value) => sum + value, 0);
  expect(bytes).toBeLessThanOrEqual(35 * 1024);
  await page.goto('/lab/causal/');
  const slider = page.getByRole('slider');
  await slider.scrollIntoViewIfNeeded();
  await expect(slider).toBeEnabled();
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(page.locator('[data-effect]')).toHaveText('+9 points');
  await expect(page.locator('.katex math')).toHaveCount(2);
  await page.setViewportSize({ width: 320, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('site migration article rail reveals sections without shifting the essay and tracks the visible reading window', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/posts/deep-research-agents/');
  const rail = page.locator('.scroll-rail--minimal');
  const links = rail.locator('.scroll-rail__checkpoint:visible');
  const caption = links.nth(2).locator('.scroll-rail__label');
  const body = page.locator('.article-columns__main');
  const original = await body.boundingBox();
  const thumb = rail.locator('.scroll-rail__viewport');
  const thumbStart = await thumb.boundingBox();
  for (const theme of ['light', 'dark']) {
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
    await page.mouse.move(900, 500);
    await expect(caption).toHaveCSS('opacity', '0');
    await links.nth(2).hover();
    await expect(caption).toHaveCSS('opacity', '1');
    expect((await body.boundingBox()).x).toBe(original.x);
    expect((await body.boundingBox()).width).toBe(original.width);
    await expect(links.nth(2)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  const fragment = await links.nth(2).getAttribute('href');
  await links.nth(2).click();
  await expect(page).toHaveURL(new RegExp(fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href', fragment);
  await expect.poll(async () => (await thumb.boundingBox()).y).toBeGreaterThan(thumbStart.y);
  await page.mouse.move(900, 500);
  await links.nth(3).focus();
  await expect(links.nth(3).locator('.scroll-rail__label')).toHaveCSS('opacity', '1');
  await page.keyboard.press('Enter');
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href', await links.nth(3).getAttribute('href'));
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(fragment + '$'));
  await page.setViewportSize({ width: 1100, height: 700 });
  const railBounds = await rail.boundingBox();
  expect(railBounds.x + railBounds.width).toBeLessThan((await body.boundingBox()).x);
  await page.locator('#references').evaluate(heading => heading.closest('details').open = true);
  await rail.locator('a[href="#references"]').click();
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href', '#references');
  const viewportBounds = await thumb.boundingBox();
  const trackBounds = await rail.locator('.scroll-rail__track').boundingBox();
  expect(viewportBounds.y + viewportBounds.height).toBeLessThanOrEqual(trackBounds.y + trackBounds.height + 1);
  await page.setViewportSize({ width: 390, height: 900 });
  const toggle = rail.getByRole('button', { name: 'Contents', exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(caption).toHaveCSS('opacity', '1');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('site migration article banner keeps the master aspect ratio and keeps the sidebars clear of fixed artwork and the opening in the reading column', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 900 });
  await page.addInitScript(() => localStorage.setItem('theme', 'light'));
  await page.goto('/posts/deep-research-agents/');
  const art = page.locator('[data-sequence-hero]');
  const title = page.locator('#page-title');
  const hero = page.locator('[data-article-banner]');
  const stage = hero.locator('.article-banner__stage');
  await expect(hero).toHaveAttribute('data-banner-motion', 'rest');
  await expect(stage).toHaveCSS('position', 'fixed');
  await expect(stage).toHaveCSS('opacity', '1');
  await expect(art).toHaveCSS('opacity', '0.8');
  await expect(title.locator('a')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const foundationMask = await art.evaluate(image => getComputedStyle(image).maskImage);
  expect(foundationMask).toContain('to right');
  expect(foundationMask).toContain('rgb(0, 0, 0) 17%');
  expect(foundationMask).toContain('rgb(0, 0, 0) 84%');
  await expect(art).toHaveCSS('mask-composite', /intersect/);
  await expect(page.locator('.article-rail__readtime')).toContainText('minute read');
  await expect(page.locator('.article-columns__main .lw-post-tags--footer .lw-tag-chip').first()).toBeAttached();
  expect(await stage.evaluate(element => getComputedStyle(element, '::after').content)).toBe('none');
  await expect(art).toHaveJSProperty('complete', true);
  const original = await art.evaluate(image => ({
    src: image.currentSrc, ratio: image.naturalWidth / image.naturalHeight,
  }));
  expect(original.src).toContain('/assets/images/sequences/tiles/agentic-ai/deep-research-agents-');
  expect(original.ratio).toBeCloseTo(1, 2); // The original art for this essay is square.
  const artStart = await art.boundingBox();
  const titleStart = await title.boundingBox();
  expect((titleStart.y - artStart.y) / artStart.height).toBeCloseTo(0.6, 1);
  expect(titleStart.y).toBeLessThan(artStart.y + artStart.height);
  expect(artStart.width / artStart.height).toBeCloseTo(original.ratio, 2);
  expect(artStart.height).toBeLessThanOrEqual(900 * 0.6);
  const abstract = page.locator('.article-columns__abstract');
  await expect(abstract).toContainText('A research agent can come back with twenty papers');
  await expect(abstract).toHaveCSS('border-bottom-width', '1px');
  const body = page.locator('.article-columns__main');
  expect((await abstract.boundingBox()).width).toBeCloseTo(titleStart.width, 0);
  expect(titleStart.width).toBeCloseTo((await body.boundingBox()).width, 0);
  const rail = await page.locator('[data-article-rail-slot]').boundingBox();
  const tools = page.locator('[data-article-tools]');
  const toolsAtRest = await tools.boundingBox();
  const stageBounds = await stage.boundingBox();
  const masthead = await page.locator('.lw-header').boundingBox();
  expect(rail.y).toBeCloseTo(masthead.y + masthead.height, 0);
  expect(rail.y).toBeLessThan(titleStart.y);
  expect(toolsAtRest.y).toBeGreaterThanOrEqual(stageBounds.y + stageBounds.height);
  expect(artStart.x).toBeCloseTo(rail.x + rail.width, 0);
  expect(stageBounds.x).toBeCloseTo(artStart.x, 0);
  expect(stageBounds.x + stageBounds.width).toBeLessThanOrEqual(toolsAtRest.x + toolsAtRest.width);

  await page.evaluate(() => window.scrollTo({ top: 160, behavior: 'instant' }));
  await expect(hero).toHaveAttribute('data-banner-motion', 'active');
  await expect(stage).toHaveCSS('mask-image', /^radial-gradient/);
  expect(await stage.evaluate(element => getComputedStyle(element).maskImage)).toContain('at 78% 18%');
  expect(await stage.evaluate(element => getComputedStyle(element).maskComposite)).toContain('intersect');
  expect(await stage.evaluate(element => getComputedStyle(element, '::after').backdropFilter)).toBe('blur(1.5px)');
  await expect.poll(async () => Number(await stage.evaluate(element => getComputedStyle(element).opacity))).toBeCloseTo(.55, 2);
  expect((await art.boundingBox()).y).toBeCloseTo(artStart.y, 0);
  expect((await tools.boundingBox()).y).toBeGreaterThanOrEqual(stageBounds.y + stageBounds.height);
  expect(titleStart.y - (await title.boundingBox()).y).toBeCloseTo(160, 0);
  await page.evaluate(() => window.scrollTo({ top: 520, behavior: 'instant' }));
  await expect(hero).toHaveAttribute('data-banner-motion', 'gone');
  await expect(title).toHaveAttribute('data-banner-overlap', 'off');
  await expect(stage).toHaveCSS('visibility', 'hidden');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(hero).toHaveAttribute('data-banner-motion', 'rest');
  await expect(stage).toHaveCSS('opacity', '1');

  for (const [width, reducedMotion] of [[1512, 'reduce'], [390, 'no-preference']]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion });
    await page.reload();
    await expect(art).toBeVisible();
    expect(await art.evaluate(image => getComputedStyle(image).transform)).toBe('none');
    await expect(stage).toHaveCSS('position', 'relative');
    await expect(stage).toHaveCSS('opacity', '1');
    const start = await art.boundingBox();
    await page.evaluate(() => window.scrollBy({ top: 100, behavior: 'instant' }));
    expect(start.y - (await art.boundingBox()).y).toBeCloseTo(100, 0);
  }
});
