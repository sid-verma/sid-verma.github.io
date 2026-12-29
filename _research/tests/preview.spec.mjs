import { test, expect } from '@playwright/test';
import { readFile, readdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

test('reading page ships HTML and CSS without scripts', async ({ page }) => {
  const scripts = [];
  page.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ideas are easier to understand when you can move them.');
  await expect(page.getByRole('link', { name: /What would have happened anyway/ })).toHaveAttribute('href', '/fixtures/causal/');
  expect(scripts).toEqual([]);
  const html = await readFile('dist-fixtures/index.html', 'utf8');
  expect(html).not.toContain('<script');
  expect(html).not.toContain('<astro-island');
});

test('initial figure and exact data survive disabled JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/fixtures/causal/');
  await expect(page.locator('[data-effect]')).toHaveText('+12 points');
  await expect(page.getByRole('img', { name: 'Observed and counterfactual outcomes' })).toBeVisible();
  await expect(page.getByRole('slider')).toBeDisabled();
  await page.getByText('Inspect the data and calculation').click();
  await expect(page.getByRole('row', { name: '+3 58 78 66', exact: true })).toBeVisible();
  await context.close();
});

test('keyboard edits keep chart description, estimate and table synchronized', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/fixtures/causal/');
  const slider = page.getByRole('slider');
  await slider.scrollIntoViewIfNeeded();
  await expect(slider).toBeEnabled();
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(page.locator('[data-effect]')).toHaveText('+9 points');
  await expect(page.locator('#chart-description')).toContainText('counterfactual is 69');
  await page.getByText('Inspect the data and calculation').click();
  await expect(page.getByRole('row', { name: '+3 58 78 69', exact: true })).toBeVisible();
  await slider.press('Home');
  await expect(page.locator('[data-effect]')).toHaveText('+24 points');
  await slider.press('End');
  await expect(page.locator('[data-effect]')).toHaveText('0 points');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('[data-effect]')).toHaveText('+12 points');
  expect(errors).toEqual([]);
});

test('mobile and desktop retain readable layout in both themes', async ({ page }, testInfo) => {
  for (const width of [320, 390, 768, 1440]) {
    for (const colorScheme of ['light', 'dark']) {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto('/fixtures/causal/');
      await expect(page.locator('h1')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await page.locator('svg').evaluate(svg => svg.getBoundingClientRect().width)).toBeGreaterThan(200);
      if (colorScheme === 'light' && [390, 1440].includes(width)) {
        await page.screenshot({ path: testInfo.outputPath(`essay-${width}.png`), fullPage: true });
      }
    }
  }
});

test('preview makes only same-origin requests and keeps JS under the figure budget', async ({ page }) => {
  const origins = new Set();
  page.on('request', request => origins.add(new URL(request.url()).origin));
  await page.goto('/fixtures/causal/');
  const slider = page.getByRole('slider');
  await slider.scrollIntoViewIfNeeded();
  await expect(slider).toBeEnabled();
  expect([...origins]).toEqual(['http://127.0.0.1:4329']);
  const directory = 'dist-fixtures/_research-assets';
  const files = (await readdir(directory)).filter(file => file.endsWith('.js'));
  expect(files.length).toBeGreaterThan(0);
  let bytes = 0;
  for (const file of files) bytes += gzipSync(await readFile(path.join(directory, file))).length;
  expect(bytes).toBeLessThanOrEqual(60 * 1024);
});
