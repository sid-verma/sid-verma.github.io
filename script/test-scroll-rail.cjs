const assert = require('node:assert/strict');
const { chromium } = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const base = process.env.BLOG_URL || 'http://127.0.0.1:4407';
const article = base + '/posts/deep-research-agents/';

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.QUIZ_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const rail = page.locator('[data-scroll-rail]');
    const active = rail.locator('[aria-current="location"]');
    const toggle = rail.getByRole('button');
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));

    await page.goto(base + '/');
    const years = await page.locator('[data-year-group]').evaluateAll(groups => groups.map(group => group.dataset.yearGroup));
    assert.deepEqual(await rail.locator('[data-rail-label]').allTextContents(), years);
    await page.getByLabel('Filter by tag').selectOption('trivia');
    assert.equal(await rail.locator('a').count(), 1);

    async function checkJump(hash) {
      await page.waitForURL(url => url.hash === hash);
      await page.waitForFunction(fragment => {
        const target = document.getElementById(decodeURIComponent(fragment.slice(1)));
        const gap = target.getBoundingClientRect().top - document.querySelector('.lw-header').offsetHeight;
        const current = document.querySelector('[data-scroll-rail] [aria-current="location"]');
        return gap >= 0 && gap <= 32 && current?.hash === fragment;
      }, hash);
      assert.equal(await active.getAttribute('href'), hash);
    }

    await page.goto(article);
    const chapter = rail.getByRole('link', { name: 'Chapter II: The Architecture of Synthesis' });
    const chapterHash = await chapter.getAttribute('href');
    await chapter.click();
    await checkJump(chapterHash);
    assert.equal(await page.evaluate(() => '#' + document.activeElement.id), chapterHash);
    const next = rail.getByRole('link', { name: 'Chapter IV: Building a Toy Research Agent' });
    const nextHash = await next.getAttribute('href');
    await next.click();
    await checkJump(nextHash);
    await page.goBack();
    await checkJump(chapterHash);
    await page.goForward();
    await checkJump(nextHash);

    const progress = page.locator('#reading-progress');
    const reading = await progress.evaluate(el => Number(el.style.transform.match(/scaleX\(([^)]+)/)[1]));
    assert(reading > 0 && reading < 1);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(() => document.querySelector('#reading-progress').style.transform === 'scaleX(1)');

    await page.setViewportSize({ width: 390, height: 850 });
    await page.goto(article + chapterHash);
    await checkJump(chapterHash);
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert(await active.evaluate(link => link === document.activeElement));
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert(await toggle.evaluate(button => button === document.activeElement));
    await toggle.click();
    await next.click();
    await checkJump(nextHash);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');

    const noScript = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 850 } });
    await noScript.goto(article + chapterHash);
    assert(await noScript.locator('.page__content h2').first().isVisible());
    assert.equal(await noScript.locator('[data-scroll-rail]').count(), 0);
    assert.deepEqual(errors, []);
    console.log('Verified year filters, article jumps, direct fragments, history, progress, and mobile keyboard focus.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
