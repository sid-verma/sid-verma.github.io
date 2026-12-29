const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const {chromium} = createRequire(process.env.REA_ENTRY)('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.BLOG_URL || 'http://127.0.0.1:4407';
const out = process.env.QA_OUTPUT || path.resolve(__dirname, '../qa/reading-polish');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const errors=[],results=[];
 const page=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:'light'});
 page.on('pageerror',e=>errors.push(e.message));
 try {
  await page.goto(base);
  await page.evaluate(()=>document.fonts.ready);
  assert.equal((await page.locator('.lw-header__brand').innerText()).trim(),'sidv.log');
  assert.equal((await page.locator('.lw-header__subtitle').innerText()).trim(),'Home');
  assert((await page.title()).includes('sidv.log'));
  assert.equal((await page.locator('h1').innerText()).trim(),'sidv.log');
  results.push({test:'exact identity and document title',pass:true});
  if(process.env.STOP_AFTER==='identity'){console.log(results);return;}
  await page.locator('#theme-toggle').click();
  const bg=await page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
  assert.equal(bg,'rgb(50, 48, 47)','warm gray dark palette, not green');
  assert.notEqual(await page.evaluate(()=>getComputedStyle(document.body,'::before').backgroundImage),'none');
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.lw-post-row')).backgroundColor==='rgb(60, 56, 54)');
  assert.equal(await page.locator('.lw-post-row').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(60, 56, 54)');
  await page.screenshot({path:path.join(out,'home-dark-desktop.png')});
  results.push({test:'gray dark palette and original paper grain',background:bg});
  if(process.env.STOP_AFTER==='palette'){console.log(results);return;}
  await page.locator('#theme-toggle').click();
  const row=page.locator('[data-lw-post-row]').nth(1);
  assert(await row.locator('.lw-tag-row').isVisible(),'compact feed preserves topics');
  assert.equal(await row.locator('.lw-post-row__reading-time').evaluate(e=>getComputedStyle(e).borderTopStyle),'solid');
  assert.equal(await row.locator('.lw-post-row__body [data-preview-toggle]').count(),0);
  await row.hover();
  const preview=page.locator('#lw-post-preview');
  await preview.waitFor({state:'visible'});
  assert((await preview.innerText()).includes('The Next Decade of AI'));
  assert((await preview.textContent()).includes('min read'));
  assert((await preview.locator('p').innerText()).length>80);
  assert((await preview.boundingBox()).width>410);
  await preview.hover();
  assert(await preview.isVisible(),'preview remains open while pointer enters it');
  await page.screenshot({path:path.join(out,'preview-desktop.png')});
  await page.keyboard.press('Escape');
  assert.equal(await preview.isVisible(),false);
  await row.locator('[data-preview-link]').focus();
  assert(await preview.isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await preview.isVisible(),false);
  results.push({test:'hover, focus, keyboard dismissal and preview metadata',pass:true});
  await page.goto(base+'/posts/future-of-ai/');
  const geometry=await page.evaluate(()=>{
   const p=document.querySelector('.page__content > p'),c=getComputedStyle(p);
   const main=p.getBoundingClientRect();
   return {leftGap:main.left,rightGap:innerWidth-main.right,width:main.width,fontSize:parseFloat(c.fontSize),lineHeight:parseFloat(c.lineHeight),align:c.textAlign,paragraphMargin:parseFloat(c.marginBottom),contentFloat:getComputedStyle(document.querySelector('.page__content')).cssFloat};
  });
  assert(geometry.leftGap > (await page.locator('.scroll-rail').evaluate(el=>el.getBoundingClientRect().right)));
  assert(Math.abs(geometry.lineHeight/geometry.fontSize-1.68)<.01);
  assert(geometry.paragraphMargin<=geometry.fontSize*1.15);
  assert.equal(geometry.align,'start');
  const desktopWidth=page.viewportSize().width;
  assert(Math.abs(geometry.width-desktopWidth*.75)<=1);
  assert(Math.abs(geometry.leftGap-desktopWidth*.20)<=1);
  assert(Math.abs(geometry.rightGap-desktopWidth*.05)<=1);
  assert.equal(geometry.contentFloat,'none');
  await page.screenshot({path:path.join(out,'article-light-desktop.png')});
  results.push({test:'aligned article grid and paragraph rhythm',...geometry});
  await page.goto(base+'/posts/evaluation-metrics-for-ranking/');
  const quote=page.locator('.page__content blockquote').first();
  const quoteStyle=await quote.evaluate(e=>{const c=getComputedStyle(e);return {border:c.borderLeftWidth,style:c.fontStyle,line:parseFloat(c.lineHeight),size:parseFloat(c.fontSize),margin:parseFloat(getComputedStyle(e.lastElementChild).marginBottom)}});
  assert.equal(quoteStyle.border,'2px');
  assert.equal(quoteStyle.style,'normal');
  assert.equal(quoteStyle.margin,0);
  await quote.scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(out,'article-blockquote.png')});
  results.push({test:'real article blockquote rhythm',...quoteStyle});
  for(const width of [320,390,768,1024,1440]){
   await page.setViewportSize({width,height:900});
   for(const route of ['/','/posts/future-of-ai/','/sequences/','/about/']){
    await page.goto(base+route);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`overflow ${route} ${width}`);
   }
   await page.goto(base+'/posts/causal-discovery/');
   const hero=await page.locator('[data-sequence-hero]').boundingBox();
   assert(Math.abs(hero.x)<=1 && Math.abs(hero.width-width)<=1);
   assert((await page.locator('.page__content > p').first().boundingBox()).width>=width*.74,`article content width ${width}`);
   await page.goto(base+'/');
   await page.locator('[data-lw-post-row]').first().locator('[data-preview-toggle]').click();
   await preview.waitFor({state:'visible'});
   const box=await preview.boundingBox();
   assert(box.x>=7 && box.x+box.width<=width-7);
   await page.screenshot({path:path.join(out,`preview-${width}.png`)});
   await page.keyboard.press('Escape');
   if(width===390)await page.screenshot({path:path.join(out,'home-light-mobile.png')});
   results.push({test:'responsive routes and tap preview',width,pass:true});
  }
  for (const width of [320,390,768,1099,1100,1512,1920]) {
   await page.setViewportSize({width,height:900});
   await page.goto(base+'/posts/randomized-control-trials-in-marketing/');
   const edges = await page.evaluate(() => {
    const bounds = selector => document.querySelector(selector).getBoundingClientRect();
    const article = bounds('.page__content > p');
    const code = bounds('.article-code');
    const rule = bounds('.page__content > hr');
    const hero = bounds('.sequence-article__hero');
    const rail = bounds('.article-columns__rail');
    return {article: [article.left,article.right], code:[code.left,code.right],
      rule:[rule.left,rule.right], hero:[hero.left,hero.right],
      railWidth:rail.width, overflow:document.documentElement.scrollWidth > innerWidth};
   });
   assert.deepEqual(edges.code,edges.article);
   assert.deepEqual(edges.rule,edges.article);
   assert.deepEqual(edges.hero,[0,width]);
   assert.equal(edges.overflow,false);
   if(width>=1100) assert(Math.abs(edges.railWidth-width*.2)<1);
   assert.equal(await page.locator('[data-rail-toggle]').isVisible(),width<1100);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.lw-icon-button').first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results,errors},null,2));
  console.log(JSON.stringify({results,errors},null,2));
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});