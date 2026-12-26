const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const origin = process.env.BLOG_URL || 'http://127.0.0.1:4000';
  const browser = await chromium.launch({ executablePath: process.env.QUIZ_CHROME });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    // Keep this geometry check independent of external font and analytics servers.
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(origin).origin
      ? route.continue() : route.abort());
    await page.goto(origin);
    const posts = await page.locator('[data-lw-post-list] .lw-post-row__title a')
      .evaluateAll(links => links.map(link => link.pathname));
    assert(posts.length > 0);
    for (const path of ['/', '/posts/', '/tags/', '/categories/', '/sequences/', ...posts]) {
      await page.goto(new URL(path, origin).href);
      for (const width of [320, 768, 1023, 1024, 1199, 1200, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.waitForFunction(compact => document.querySelector('.lw-post-links').open !== compact, width < 1024, { timeout: 3500 })
          .catch(() => { throw new Error(path + ' at ' + width + 'px: incorrect posts rail state'); });
        const issue = await page.evaluate(() => {
          if (document.documentElement.scrollWidth > innerWidth + 1) return 'horizontal page overflow';
          const body = document.querySelector('.page__content');
          const tags = document.querySelector('.lw-post-tags');
          if (body && tags && tags.clientWidth < body.clientWidth - 1) return 'squeezed post tags';
          const title = document.querySelector('.page__title');
          if (title && body && Math.abs(title.getBoundingClientRect().left - body.getBoundingClientRect().left) > 1) return 'misaligned title';
          return '';
        });
        assert.equal(issue, '', path + ' at ' + width + 'px: ' + issue);
      }
    }
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(origin);
    const nav = page.locator('.lw-nav-toggle');
    await nav.click();
    assert.equal(await nav.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await nav.getAttribute('aria-expanded'), 'false');
    await page.locator('.lw-post-links summary').focus();
    await page.keyboard.press('Enter');
    assert(await page.locator('.lw-quick-take').first().isVisible());
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.waitForFunction(() => !document.querySelector('#lw-left-nav').inert);
    await page.setViewportSize({ width: 390, height: 800 });
    await page.waitForFunction(() => !document.querySelector('.lw-post-links').open);
    console.log('Passed responsive layout checks for ' + posts.length + ' posts and five index pages.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
