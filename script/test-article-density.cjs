// Reading density on every essay: condensed spacing, smaller type, no figure rules,
// one compact utility line at the top, and no duplicated navigation at the bottom.
const assert = require('node:assert/strict');
const path = require('node:path');
const { readFileSync, mkdirSync } = require('node:fs');
const { chromium } = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');

const base = process.env.BLOG_URL || 'http://127.0.0.1:4330';
const out = process.env.QA_OUTPUT || path.resolve(__dirname, '../qa/article-density');
const snapshot = JSON.parse(readFileSync(path.resolve(__dirname, '../_research/.generated/content.json'), 'utf8'));
const essays = snapshot.posts.filter(post => post.layout !== 'deviations');
const inSequence = new Set(snapshot.data.sequences.flatMap(sequence => sequence.posts));

const measure = () => {
  const content = document.querySelector('.page__content');
  const px = value => parseFloat(value);
  // Legacy anchor paragraphs (<p><span id=…></span></p>) have no height; measure from the visible block.
  const visibleSibling = (element, direction) => {
    let node = element[direction];
    while (node && node.getBoundingClientRect().height === 0) node = node[direction];
    return node;
  };
  const gapBefore = element => {
    const previous = visibleSibling(element, 'previousElementSibling');
    return previous ? element.getBoundingClientRect().top - previous.getBoundingClientRect().bottom : null;
  };
  const gapAfter = element => {
    const next = visibleSibling(element, 'nextElementSibling');
    return next ? next.getBoundingClientRect().top - element.getBoundingClientRect().bottom : null;
  };
  const size = selector => { const element = content.querySelector(selector); return element ? px(getComputedStyle(element).fontSize) : null; };
  const blocks = [...content.children].filter(element => !element.matches('.article-supplements'));
  const prior = element => visibleSibling(element, 'previousElementSibling');
  const h2Gaps = blocks.filter(element => element.matches('h2') && prior(element) && !prior(element).matches('hr')).map(gapBefore);
  const h3Gaps = blocks.filter(element => element.matches('h3') && prior(element) && !prior(element).matches('h2')).map(gapBefore);
  const hrs = blocks.filter(element => element.matches('hr') && element.getClientRects().length).map(hr => ({ above: gapBefore(hr), below: gapAfter(hr), prev: prior(hr)?.tagName + '.' + (prior(hr)?.className || ''), next: visibleSibling(hr, 'nextElementSibling')?.tagName }));
  const doubledRules = [...content.querySelectorAll(':scope > hr')].filter(hr => hr.getClientRects().length && visibleSibling(hr, 'nextElementSibling')?.matches('.article-supplements')).length;
  const code = blocks.filter(element => element.matches('.article-code, .highlighter-rouge, pre'));
  // Code spacing is measured against neighbouring prose; a following heading keeps its own section spacing.
  const prose = node => node && node.matches('p, ul, ol, blockquote, table, dl');
  const codeGaps = code.flatMap(element => [
    prose(prior(element)) ? gapBefore(element) : null,
    prose(visibleSibling(element, 'nextElementSibling')) ? gapAfter(element) : null,
  ]).filter(gap => gap !== null);
  const figures = [...content.querySelectorAll('figure, .article-figure')].map(figure => {
    const style = getComputedStyle(figure);
    return { top: px(style.borderTopWidth), bottom: px(style.borderBottomWidth), hrAround: [figure.previousElementSibling, figure.nextElementSibling].some(n => n && n.matches('hr')) };
  });
  const utility = document.querySelector('.article-utility');
  const utilityBox = utility && utility.getBoundingClientRect();
  const utilityStyle = utility && getComputedStyle(utility);
  const textRows = utility ? new Set([...utility.querySelectorAll('a, button, input, span')].filter(element => element.getClientRects().length > 0).map(element => Math.round(element.getBoundingClientRect().top + element.getBoundingClientRect().height / 2))) : new Set();
  const rowCenters = [...textRows].sort((a, b) => a - b);
  // Real previous/next controls: rel=prev/next, or text/label that starts with Previous or Next.
  const navLinks = [...document.querySelectorAll('#main a')].filter(element => /^(prev|next)$/.test(element.rel) || /^\W*(previous|next)\b/i.test(element.textContent.trim()) || /^(previous|next):/i.test(element.getAttribute('aria-label') || ''));
  const supplements = content.querySelector('.article-supplements');
  const summary = content.querySelector('.article-disclosure > summary');
  const lastBlock = supplements && visibleSibling(supplements, 'previousElementSibling');
  const afterContent = [];
  for (let node = content.nextElementSibling; node; node = node.nextElementSibling) if (node.getClientRects().length) afterContent.push(node.className || node.tagName);
  return {
    body: size('p'), h2: size('h2:not(.article-disclosure h2)'), h3: size('h3:not(.article-question h3)'), title: px(getComputedStyle(document.querySelector('#page-title')).fontSize),
    h2Gaps, h3Gaps, hrs, doubledRules, codeGaps, figures,
    utility: utility && {
      height: utilityBox.height, fontSize: px(utilityStyle.fontSize), borders: px(utilityStyle.borderTopWidth) + px(utilityStyle.borderBottomWidth),
      rowSpread: rowCenters.length ? rowCenters.at(-1) - rowCenters[0] : 0, text: utility.innerText.replace(/\s+/g, ' ').trim(),
      hasReader: !!utility.querySelector('[data-reader-toggle]'), hasRate: !!utility.querySelector('[data-reader-rate]'),
    },
    readers: document.querySelectorAll('[data-reader]').length,
    navLinks: navLinks.map(element => ({ text: element.textContent.trim(), href: element.getAttribute('href') })).filter(link => link.href),
    sequenceNavs: document.querySelectorAll('.lw-sequence-nav').length,
    pagination: document.querySelectorAll('nav.pagination').length,
    afterContent,
    supplementsGap: lastBlock ? supplements.getBoundingClientRect().top - lastBlock.getBoundingClientRect().bottom : null,
    summaryHeight: summary ? summary.getBoundingClientRect().height : null,
    summaryTitle: summary ? px(getComputedStyle(summary.querySelector('h2')).fontSize) : null,
    overflow: document.documentElement.scrollWidth - innerWidth,
  };
};

(async () => {
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  mkdirSync(out, { recursive: true });
  const failures = [];
  const check = (condition, message) => { if (!condition) failures.push(message); };
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', error => failures.push(`page error: ${error.message}`));
    for (const post of essays) {
      await page.goto(base + post.path, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(measure);
      const where = post.path;
      // 5. Type is 2px smaller across the hierarchy.
      check(m.body === 16, `${where}: body ${m.body}px, expected 16px`);
      if (m.h2 !== null) check(m.h2 === 26, `${where}: h2 ${m.h2}px, expected 26px`);
      if (m.h3 !== null) check(m.h3 === 21, `${where}: h3 ${m.h3}px, expected 21px`);
      check(m.title <= 38, `${where}: title ${m.title}px, expected at most 38px`);
      // 1. Sections are condensed.
      check(m.h2Gaps.every(gap => gap >= 20 && gap <= 36), `${where}: gap above h2 ${m.h2Gaps.map(Math.round)} (want 20–36px)`);
      check(m.h3Gaps.every(gap => gap >= 14 && gap <= 26), `${where}: gap above h3 ${m.h3Gaps.map(Math.round)} (want 14–26px)`);
      // 2. Section rules sit close to the text on both sides.
      check(m.hrs.every(hr => (hr.above === null || hr.above <= 24) && (hr.below === null || hr.below <= 20)), `${where}: hr spacing ${JSON.stringify(m.hrs.filter(hr => hr.above > 24 || hr.below > 20).slice(0, 3))} (want ≤24 above, ≤20 below)`);
      check(m.doubledRules === 0, `${where}: a section rule doubles the references rule`);
      // 3. Figures carry no horizontal rules.
      check(m.figures.every(figure => figure.top === 0 && figure.bottom === 0), `${where}: figure borders ${JSON.stringify(m.figures.filter(f => f.top || f.bottom).slice(0, 2))}`);
      // 4. Code blocks sit close to the prose around them.
      check(m.codeGaps.every(gap => gap >= 8 && gap <= 20), `${where}: code block gaps ${m.codeGaps.map(Math.round)} (want 8–20px)`);
      // 6. One compact utility line holds listening and navigation.
      check(m.utility, `${where}: missing the compact utility line`);
      if (m.utility) {
        check(m.utility.height <= 32, `${where}: utility line ${Math.round(m.utility.height)}px tall`);
        check(m.utility.rowSpread <= 4, `${where}: utility controls wrap onto several rows (${m.utility.rowSpread}px)`);
        check(m.utility.fontSize >= 10 && m.utility.fontSize <= 12, `${where}: utility font ${m.utility.fontSize}px`);
        check(m.utility.borders === 0, `${where}: utility line has rules`);
        check(m.utility.hasReader && m.utility.hasRate, `${where}: utility line lacks the reader controls`);
      }
      check(m.readers === 1, `${where}: ${m.readers} reader blocks`);
      // 6 and 7. Previous/next appear once, at the top, and never again at the bottom.
      check(m.pagination === 0, `${where}: bottom pagination still present`);
      check(m.sequenceNavs === 0, `${where}: old sequence nav blocks still present (${m.sequenceNavs})`);
      const directions = m.navLinks.map(link => /previous/i.test(link.text) ? 'previous' : 'next');
      check(directions.filter(d => d === 'previous').length <= 1 && directions.filter(d => d === 'next').length <= 1, `${where}: duplicate previous/next links ${JSON.stringify(m.navLinks)}`);
      check(m.navLinks.length >= 1, `${where}: no previous/next link at all`);
      check(inSequence.has(post.slug) ? m.utility && /\d+\s*\/\s*\d+/.test(m.utility.text) : true, `${where}: sequence position missing from utility line`);
      // 7. The end of the essay is light: no duplicated meta blocks, compact references.
      check(m.afterContent.length === 0, `${where}: blocks after the essay body: ${m.afterContent}`);
      if (m.supplementsGap !== null) check(m.supplementsGap <= 36, `${where}: ${Math.round(m.supplementsGap)}px before references`);
      if (m.summaryHeight !== null) check(m.summaryHeight <= 52, `${where}: references row ${Math.round(m.summaryHeight)}px tall`);
      if (m.summaryTitle !== null) check(m.summaryTitle <= 21, `${where}: references title ${m.summaryTitle}px`);
      check(m.overflow <= 1, `${where}: ${m.overflow}px horizontal overflow`);
      if (post.path === '/posts/agentic-ai/') {
        await page.screenshot({ path: path.join(out, 'agentic-ai-top-1440.png') });
        await page.locator('.article-supplements').scrollIntoViewIfNeeded();
        await page.evaluate(() => scrollBy(0, 250));
        await page.screenshot({ path: path.join(out, 'agentic-ai-bottom-1440.png') });
      }
    }

    // Phone width: the utility line still fits on one row and nothing overflows.
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
    for (const route of ['/posts/agentic-ai/', '/posts/ml-platform-engineering/', essays[0].path]) {
      await phone.goto(base + route, { waitUntil: 'domcontentloaded' });
      await phone.evaluate(() => document.fonts.ready);
      const m = await phone.evaluate(measure);
      check(m.utility && m.utility.rowSpread <= 4, `390px ${route}: utility line wraps (${m.utility && m.utility.rowSpread}px)`);
      check(m.overflow <= 1, `390px ${route}: ${m.overflow}px overflow`);
      if (route === '/posts/agentic-ai/') await phone.screenshot({ path: path.join(out, 'agentic-ai-top-390.png') });
    }

    // The reader still starts and stops from the compact control.
    await page.goto(base + '/posts/agentic-ai/');
    const toggle = page.locator('[data-reader-toggle]');
    await toggle.click();
    await page.waitForTimeout(300);
    const started = await page.evaluate(() => ({ label: document.querySelector('[data-reader-label]').textContent, stopVisible: !document.querySelector('[data-reader-stop]').hidden, speaking: speechSynthesis.speaking || speechSynthesis.pending }));
    check(started.label === 'Pause' && started.stopVisible, `reader did not start: ${JSON.stringify(started)}`);
    await page.locator('[data-reader-stop]').click();
    check((await page.locator('[data-reader-label]').textContent()) === 'Listen', 'reader did not stop');

    // Keyboard: the utility controls are reachable and labelled.
    const names = await page.locator('.article-utility :is(a, button, input)').evaluateAll(elements => elements.map(element => element.getAttribute('aria-label') || element.textContent.trim()));
    check(names.every(Boolean), `unlabelled utility control: ${JSON.stringify(names)}`);
  } finally { await browser.close(); }
  if (failures.length) {
    console.error(`${failures.length} failures:\n` + [...new Set(failures)].slice(0, 40).join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Verified reading density on all ${essays.length} essays at 1440px and 3 at 390px.`);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
