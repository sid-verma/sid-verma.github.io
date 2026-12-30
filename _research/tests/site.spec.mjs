import { test, expect } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { content } from '../src/lib/content.ts';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4330') ? route.continue() : route.abort());
});

test('site migration keeps home filters, history, search and theme usable', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const visiblePosts = content.posts.filter(post => !post.hidden);
  const triviaCount = visiblePosts.filter(post => post.tags.includes('trivia')).length;
  await expect(page.locator('[data-lw-post-row]')).toHaveCount(visiblePosts.length);
  await expect(page.locator('[data-featured-post] h2 a')).toHaveAttribute('href', visiblePosts.find(post => post.layout !== 'deviations').path);
  await page.getByLabel('Filter by tag').selectOption('trivia');
  await expect(page.locator('[data-lw-post-row]:visible')).toHaveCount(triviaCount);
  await expect(page).toHaveURL(/tag=trivia/);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('[data-lw-post-row]:visible')).toHaveCount(visiblePosts.length);
  await page.goBack();
  await expect(page.locator('[data-lw-post-row]:visible')).toHaveCount(triviaCount);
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
  await expect(page.getByRole('link', { name: 'Trivia', exact: true })).toHaveAttribute('href', '/random-deviations/trivia/');
  await context.close();
});

test('site migration preserves sequence art, profile tabs and mobile navigation', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/sequences/');
  await expect(page.locator('[data-mosaic]')).toHaveCount(content.data.sequences.length);
  await expect(page.locator('[data-sequence-full]')).toHaveCount(content.data.sequences.length);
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
