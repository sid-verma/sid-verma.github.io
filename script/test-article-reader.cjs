// ResponsiveVoice replaces the built-in reader on every essay.
// The SDK is stubbed so the check is deterministic; the key is origin-gated and only works on the live domain.
const assert = require('node:assert/strict');
const path = require('node:path');
const { readFileSync } = require('node:fs');
const { chromium } = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');

const base = process.env.BLOG_URL || 'http://127.0.0.1:4341';
const SDK = 'https://cdn.responsivevoice.org/sdk/latest/responsivevoice.js';
const snapshot = JSON.parse(readFileSync(path.resolve(__dirname, '../_research/.generated/content.json'), 'utf8'));
const essays = snapshot.posts.filter(post => post.layout !== 'deviations');
const stub = `window.responsiveVoice = { init(options) { (window.__rvInit = window.__rvInit || []).push(JSON.parse(JSON.stringify(options))); } };`;

(async () => {
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const failures = [];
  const check = (condition, message) => { if (!condition) failures.push(message); };
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    let sdkRequests = 0;
    await page.route(SDK, route => { sdkRequests += 1; route.fulfill({ status: 200, contentType: 'text/javascript', body: stub }); });
    await page.route(/responsivevoice\.org(?!\/sdk)/, route => route.abort());
    page.on('pageerror', error => failures.push(`page error: ${error.message}`));
    for (const post of essays) {
      sdkRequests = 0;
      await page.goto(base + post.path, { waitUntil: 'load' });
      const m = await page.evaluate(sdk => ({
        scripts: document.querySelectorAll(`script[src="${sdk}"]`).length,
        inits: window.__rvInit || [],
        oldReader: document.querySelectorAll('[data-reader], [data-reader-toggle], .lw-reader').length,
        targets: document.querySelectorAll('.page__content').length,
        nav: document.querySelectorAll('.article-utility__nav a').length,
      }), SDK);
      const where = post.path;
      check(m.scripts === 1 && sdkRequests === 1, `${where}: ResponsiveVoice SDK loaded ${m.scripts}x (requests ${sdkRequests})`);
      check(m.inits.length === 1, `${where}: responsiveVoice.init called ${m.inits.length}x`);
      const options = m.inits[0] || {};
      check(options.apiKey === 'wH2TFuCB', `${where}: wrong API key ${options.apiKey}`);
      check(options.features?.webPlayer?.selector === '.page__content', `${where}: web player is not attached to the essay body (${JSON.stringify(options.features)})`);
      check(m.targets === 1, `${where}: ${m.targets} player targets`);
      check(m.oldReader === 0, `${where}: the old built-in reader is still present`);
      check(m.nav >= 1, `${where}: previous/next navigation lost`);
    }
    // Pages without an essay do not load the SDK.
    for (const route of ['/', '/about/', '/sequences/', '/contact/']) {
      sdkRequests = 0;
      await page.goto(base + route, { waitUntil: 'load' });
      check(sdkRequests === 0, `${route}: loads ResponsiveVoice although it has no essay`);
    }
    // A blocked CDN (ad blockers, offline) must not break the page.
    await page.unroute(SDK);
    await page.route(SDK, route => route.abort());
    await page.goto(base + '/posts/agentic-ai/', { waitUntil: 'load' });
    check(await page.locator('.article-utility__nav a').count() >= 1, 'blocked SDK: navigation missing');
  } finally { await browser.close(); }
  if (failures.length) {
    console.error(`${failures.length} failures:\n` + [...new Set(failures)].slice(0, 30).join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Verified the ResponsiveVoice player embed on all ${essays.length} essays and its absence elsewhere.`);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
