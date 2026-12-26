const assert = require('node:assert/strict');
const {chromium} = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const {mkdirSync} = require('node:fs');
const path=require('node:path');
const out=process.env.QA_OUTPUT||path.resolve(__dirname,'../qa/deviation-tiles');
const base = process.env.BLOG_URL || 'http://127.0.0.1:4407';
(async () => {
 const browser = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try {
  const page = await browser.newPage({javaScriptEnabled:false});
  mkdirSync(out, {recursive:true});
  for (const width of [320,390,768,1440]) {
   await page.setViewportSize({width,height:840});
   await page.goto(base + '/random-deviations/');
   const tile = page.getByRole('link',{name:'Trivia',exact:true});
   assert.equal(await tile.count(),1,'Trivia is a labeled launch tile');
   const img = tile.locator('img');
   await img.evaluate(e=>e.decode());
   assert.equal(new URL(await img.evaluate(e=>e.src)).origin,base,'icon is served locally');
   const a=await tile.boundingBox(), b=await img.boundingBox();
   assert(a.height >= 120 && a.width > a.height);
   assert(Math.abs((a.x+a.width/2)-(b.x+b.width/2))<2,'icon centered');
   assert((await img.getAttribute('src')).endsWith('/trivia-quiz.png'));
   assert(await page.getByRole('link',{name:/Talha Dogar from Flaticon/}).isVisible());
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(await tile.getAttribute('href'),'/random-deviations/trivia/');
   if(width===390 || width===1440) await page.screenshot({path:path.join(out,`landing-${width}.png`)});
  }
  const tile=page.getByRole('link',{name:'Trivia',exact:true});
  await tile.hover();
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.deviations__tile'),'::before').transform!=='none');
  await tile.focus(); await tile.press('Enter');
  assert.equal(new URL(page.url()).pathname,'/random-deviations/trivia/');
  console.log('Verified local icon, visible credit, responsive tile, and keyboard launch.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e); process.exitCode=1});
