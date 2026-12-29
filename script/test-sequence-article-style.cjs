const assert=require('node:assert/strict');
const {chromium}=require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const {mkdirSync}=require('node:fs');
const path=require('node:path');
const out=process.env.QA_OUTPUT||path.resolve(__dirname,'../qa/sequence-articles');
const base=process.env.BLOG_URL||'http://127.0.0.1:4407';
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/sequences/');
  const tileArt=new Map(await page.locator('a[data-mosaic-tile]:not([data-sequence-full])').evaluateAll(es=>es.map(e=>[e.href,e.dataset.artSrc])));
  await page.goto(base+'/');
  const rows=await page.locator('[data-lw-post-row]').evaluateAll(es=>es.map(e=>({url:e.querySelector('[data-preview-link]').href,topic:!!e.dataset.sequenceTopics})));
  mkdirSync(out,{recursive:true});
  let checked=0,matched=0;
  for(const {url,topic} of rows){
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const hero=page.locator('[data-sequence-hero]');
   assert.equal(await hero.count(),topic?1:0,url);
   if(!topic)continue;
   const src=await hero.getAttribute('src');
   if(tileArt.has(url)){assert.equal(src,tileArt.get(url),url);matched++;}
   else assert(src.includes('/provisional/composition-'),url);
   assert(await hero.evaluate(async img=>{await img.decode();return img.naturalWidth>0;}));
   const missing=await page.evaluate(()=>{
    const links=[...document.querySelectorAll('.scroll-rail--sequence a')];
    const headings=[...document.querySelectorAll('.page__content :is(h2,h3,h4,h5,h6)')].filter(h=>!h.closest('.toc,.sidebar__right,.lw-sequence-nav')&&h.textContent.trim());
    if(links.length!==headings.length+1)return 'wrong rail checkpoint count';
    return headings.find(h=>!links.some(a=>decodeURIComponent(a.hash.slice(1))===h.id))?.textContent;
   });
   assert.equal(missing,undefined,url);
   checked++;
  }
  assert.equal(checked,48);assert.equal(matched,tileArt.size);
  const sample=base+'/posts/difference-in-differences/';
  await page.goto(sample);
  const rail=page.locator('.scroll-rail--sequence');
  const hero=page.locator('[data-sequence-hero]');
  await hero.evaluate(img=>img.decode());
  const header=page.locator('.sequence-article__header');
  const banner=await page.locator('.sequence-article__hero').boundingBox();
  const heading=await header.boundingBox();
  assert.equal(banner.width,page.viewportSize().width);
  assert(banner.y+banner.height<heading.y);
  for(const theme of ['light','dark']){
   await page.locator('html').evaluate((e,t)=>e.dataset.theme=t,theme);
   await page.screenshot({path:path.join(out,`desktop-${theme}.png`)});
  }
  const checkpoint=rail.locator('a').nth(4);
  await checkpoint.click();
  await page.waitForFunction(()=>!!document.querySelector('.scroll-rail a[aria-current="location"][href="'+location.hash+'"]'));
  await page.setViewportSize({width:390,height:900});
  await page.goto(sample);
  await hero.evaluate(img=>img.decode());
  const toggle=rail.getByRole('button');
  await toggle.click(); assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  await page.keyboard.press('Escape'); assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:path.join(out,'mobile.png')});
  const noJs=await browser.newPage({javaScriptEnabled:false});
  await noJs.goto(sample);await noJs.locator('[data-sequence-hero]').evaluate(img=>img.decode());
  assert(await noJs.locator('.page__content').isVisible());
  assert.deepEqual(errors,[]);
  console.log(`Verified ${checked} sequence article heroes and all heading links; ${matched} heroes exactly match their tile artwork.`);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
