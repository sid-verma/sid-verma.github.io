const assert = require('node:assert/strict');
const {chromium} = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.QUIZ_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try {
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const url=process.env.BLOG_URL || 'http://127.0.0.1:4407/';
    const results=[];
    for(const width of [390,768,1440]) {
      await page.setViewportSize({width,height:900});
      await page.goto(url);
      await page.locator('[data-lw-feed-status]').filter({hasText:/\d+ posts/}).waitFor();
      const rows=page.locator('[data-lw-post-list] [data-lw-post-row]');
      const featured = page.locator('[data-featured-post]');
      assert.equal(await featured.locator('h2 a').getAttribute('href'), '/posts/future-of-ai/');
      assert.equal(await featured.locator('time').getAttribute('datetime'), '2026-11-01T00:00:00+00:00');
      assert.equal(await featured.getByRole('link', {name: /^Read /}).getAttribute('href'), '/posts/future-of-ai/');
      assert(!/Random Deviations/.test(await featured.innerText()));
      const total=await rows.count();
      assert(total>=51);
      assert.equal(await rows.filter({visible:true}).count(),total);
      assert.equal((await rows.first().locator('h2').innerText()).trim(),'Random Deviations');
      for(const slug of ['future-of-ai','ml-platform-engineering','causal-discovery'])
        assert.equal(await rows.locator(`a[href="/posts/${slug}/"]`).count(),1);
      const geometry=await page.evaluate(()=>({
        intro:document.querySelector('.lw-home-intro').getBoundingClientRect().top,
        feed:document.querySelector('[data-lw-post-list]').getBoundingClientRect().top,
        featured:document.querySelector('[data-featured-post]').getBoundingClientRect().top,
        overflow:document.documentElement.scrollWidth>innerWidth+1
      }));
      assert(geometry.intro<geometry.featured && geometry.featured<geometry.feed);
      assert.equal(geometry.overflow,false);

      await page.getByLabel('Filter by tag').selectOption('trivia');
      assert.equal(await rows.filter({visible:true}).count(),1);
      await page.getByRole('button',{name:'Clear filters'}).click();
      assert.equal(await rows.filter({visible:true}).count(),total);

      results.push({width,total,latestVisible:true,filter:true});
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({results,errors},null,2));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
