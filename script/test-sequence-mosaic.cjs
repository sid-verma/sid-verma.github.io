const assert=require('node:assert/strict');
const {chromium}=require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const fs=require('node:fs'),path=require('node:path');const out=path.resolve(__dirname,'../qa/sequence-mosaic');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});const page=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:'light'}),errors=[],results=[];page.on('pageerror',e=>errors.push(e.message));try{
const base = process.env.BLOG_URL || 'http://127.0.0.1:4407';
await page.goto(base+'/');
assert.equal(await page.locator('.lw-bestof,[data-reading-path]').count(),0,'Home must not duplicate the visual sequence catalog');
await page.goto(base+'/sequences/');
const panels=page.locator('[data-mosaic]');assert.equal(await panels.count(),6);
const decodeArt=panel=>panel.locator('[data-mosaic-art]').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
assert.equal(await page.locator('[data-mosaic]:visible').count(),1,'only the selected mosaic is visible');
assert.equal(await page.locator('h1').textContent(),'A few enduring curiosities');
const tabs=page.getByRole('tab');
assert.deepEqual(await tabs.allTextContents(),['Foundations','Ad Tech','Ranking & Retrieval','Causal Inference & Measurement','ML Operations','Agentic AI']);
for(let i=0;i<6;i++){
 await tabs.nth(i).click();
 assert.equal(await tabs.nth(i).getAttribute('aria-selected'),'true');
 assert.equal(await page.locator('[data-mosaic]:visible').count(),1);
 assert(await panels.nth(i).isVisible());
 await decodeArt(panels.nth(i));
 const panel=panels.nth(i);assert.equal(await panel.locator('[data-mosaic-tile]').count(),9);
 const inactiveTitles=await panel.locator('.mosaic-tile__copy').evaluateAll(labels=>labels.map(label=>({color:getComputedStyle(label).color,weight:getComputedStyle(label).fontWeight})));
 inactiveTitles.forEach(title=>{assert.equal(title.color,'rgb(255, 255, 255)','every inactive tile label stays white');assert.equal(title.weight,'200','every inactive tile label uses the thin weight');});
 const boxes=await panel.locator('[data-mosaic-tile]').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
 const size=await panel.boundingBox();
 assert(Math.abs(size.width-3*size.height)<1,'all topic mosaics are 3:1');
 boxes.forEach(b=>assert(Math.abs(b.w-3*b.h)<1,'each cell is 3:1'));
 assert.equal(new Set(boxes.map(b=>Math.round(b.w))).size,1);
 const links=await panel.locator('a[data-mosaic-tile]').evaluateAll(es=>es.map(e=>e.getAttribute('href')));
 assert.equal(new Set(links).size,links.length,'featured links never repeat to fill the grid');
 results.push({panel:i,cells:boxes.length,size:boxes[0].w});
}
await tabs.last().press('ArrowRight');
assert.equal(await tabs.first().getAttribute('aria-selected'),'true','arrow keys cycle topics');
await tabs.nth(3).click();await page.reload();
assert.equal(await tabs.nth(3).getAttribute('aria-selected'),'true','selected topic is shareable by URL');
await tabs.first().click();
const panel=panels.first(),tiles=panel.locator('[data-mosaic-tile]');
await panel.scrollIntoViewIfNeeded();
const canvas=panel.locator('[data-mosaic-art]');
const before=await canvas.getAttribute('src');
const next=await tiles.nth(1).getAttribute('data-art-src');
assert.notEqual(before,next);
await tiles.nth(1).hover();
await page.waitForFunction(()=>{
 const frame=document.querySelector('.sequence-panel:not([hidden]) [data-mosaic-incoming]');
 if(!frame)return false;
 const opacity=Number(getComputedStyle(frame).opacity);
 const duration=frame.getAnimations()[0]?.effect.getTiming().duration;
 return opacity>0 && opacity<1 && duration>0 && duration<=200;
});
await page.waitForFunction(src=>document.querySelector('.sequence-panel:not([hidden]) [data-mosaic-art]').getAttribute('src')===src,next);
await decodeArt(panel);
assert.deepEqual(await canvas.boundingBox(),await panel.boundingBox());
assert(await tiles.nth(1).evaluate(e=>e.classList.contains('is-active')));
const hover=await tiles.nth(1).evaluate(e=>{
 const divider=getComputedStyle(e,'::after');
 const highlight=getComputedStyle(e,'::before');
 return {clip:getComputedStyle(e).overflow,divider:divider.transform,frame:highlight.transform,shadow:highlight.boxShadow,duration:parseFloat(highlight.transitionDuration)};
});
assert(['hidden','clip'].includes(hover.clip),'clip hover paint to its own cell');
assert.equal(hover.divider,'none','grid dividers stay stationary');
assert.equal(hover.frame,'none','highlight does not scale or translate');
assert(hover.shadow.includes('inset'),'highlight is drawn inside the cell');
assert(hover.duration>0 && hover.duration<=.18,'highlight responds quickly');
assert.equal(await tiles.nth(1).evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)','hovered titles must retain white contrast');
const copy=tiles.nth(1).locator('.mosaic-tile__copy');
await page.waitForFunction(()=>getComputedStyle(document.querySelector('.sequence-panel:not([hidden]) .mosaic-tile.is-active .mosaic-tile__copy')).fontWeight==='700');
assert.equal(await copy.evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
assert((await copy.evaluate(e=>getComputedStyle(e).textShadow)).includes('255, 255, 255'),'hover adds a soft white glow');
await page.screenshot({path:path.join(out,'gallery-hover.png')});
const finalArt=await tiles.nth(4).getAttribute('data-art-src');
await tiles.nth(2).hover();
await page.waitForFunction(()=>{
 const frame=document.querySelector('.sequence-panel:not([hidden]) [data-mosaic-incoming]');
 return frame.getAnimations().some(a=>a.playState==='running');
});
await tiles.nth(3).dispatchEvent('pointerenter',{pointerType:'mouse'});
await tiles.nth(4).dispatchEvent('pointerenter',{pointerType:'mouse'});
await page.waitForFunction(src=>document.querySelector('.sequence-panel:not([hidden]) [data-mosaic-art]').getAttribute('src')===src,finalArt);
assert.equal(await panel.getAttribute('data-active'),'4','rapid movement settles on the latest tile');
await page.keyboard.press('Escape');assert.equal(await panel.getAttribute('data-active'),null);
await tiles.nth(2).focus();await page.waitForTimeout(220);assert.equal(await panel.getAttribute('data-active'),'2');
assert.equal(await tiles.nth(2).locator('.mosaic-tile__copy').evaluate(e=>getComputedStyle(e).fontWeight),'700','keyboard focus uses the same bold title treatment');
await page.keyboard.press('Escape');
for(const width of [320,390,768,1024,1440]){
 await page.setViewportSize({width,height:950});await page.goto(base+'/sequences/');
 await page.mouse.move(0,0);
 const rows=await tabs.evaluateAll(es=>{
  const nav=es[0].parentElement.getBoundingClientRect(),rows=new Map();
  for(const e of es){const r=e.getBoundingClientRect(),key=Math.round(r.top);const row=rows.get(key)||{left:r.left,right:r.right};row.right=r.right;rows.set(key,row);}
  return [...rows.values()].map(row=>({left:row.left-nav.left,right:nav.right-row.right}));
 });
 rows.forEach(row=>assert(Math.abs(row.left-row.right)<1,'each wrapped tab row has equal left and right space'));
 const geometry=await page.locator('[data-mosaic]:visible [data-mosaic-tile]').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{w:r.width,h:r.height}}));
 assert.equal(geometry.length,9);geometry.forEach(r=>assert(Math.abs(r.w-3*r.h)<1));
 const layout=await page.locator('.lw-sequence-page').evaluate(e=>{const q=s=>e.querySelector(s);const width=n=>n.getBoundingClientRect().width;const grid=q('.sequence-panel:not([hidden]) .sequence-mosaic');const heading=q('.sequence-panel:not([hidden]) h2');const title=grid.querySelector('.mosaic-tile__copy');return {page:width(e),grid:width(grid),intro:width(q('.sequence-gallery__intro > p:last-child')),heading:getComputedStyle(heading).writingMode,weight:getComputedStyle(title).fontWeight,metadata:grid.querySelectorAll('.mosaic-tile small').length,artFilter:getComputedStyle(grid.querySelector('img')).filter};});
 assert(Math.abs(layout.page-layout.intro)<1,'paragraph spans the full content width');
 if(width===1440){
  assert.equal(layout.page,1080);
  const heading=await page.locator('.sequence-gallery__intro h1').evaluate(e=>[e.offsetHeight,parseFloat(getComputedStyle(e).lineHeight)]);
  assert(Math.abs(heading[0]-heading[1])<2,'desktop title fits on one line');
 }
 assert(Math.abs(layout.grid-layout.intro)<1,'mosaic matches the text width');
 assert.equal(layout.heading,width>=1200?'vertical-rl':'horizontal-tb');assert.equal(layout.weight,'200');assert.equal(layout.metadata,0);assert.equal(layout.artFilter,'none');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 await decodeArt(page.locator('[data-mosaic]:visible'));
 await page.screenshot({path:path.join(out,`gallery-${width}.png`)});
 results.push({width,tiles:geometry.length,pass:true});
}
await page.emulateMedia({reducedMotion:'reduce'});await tiles.first().hover();assert.equal(await tiles.first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
const paths=await page.locator('[data-sequence-full]').evaluateAll(es=>es.map(e=>e.getAttribute('href')));for(const url of paths){assert.equal((await page.request.get(base+url)).status(),200);}
const measurement=['ab-testing-statistics','ab-testing-designs','randomized-control-trials-in-marketing','incrementality-testing-at-scale','marketing-incrementality-measurement','uplift-modeling'];
await page.goto(base+'/sequences/#sequence-causal-inference');
for(const slug of measurement.slice(0,2))assert.equal(await page.locator(`#sequence-causal-inference a[href="/posts/${slug}/"]`).count(),1,'A/B essays appear in the causal mosaic');
const causal=await (await page.request.get(base+'/sequences/causal-inference/')).text();
const adTech=await (await page.request.get(base+'/sequences/ad-tech-measurement/')).text();
for(const slug of measurement){
 assert(causal.includes(`href="/posts/${slug}/"`),`${slug} belongs to Causal Inference & Measurement`);
 assert(!adTech.includes(`href="/posts/${slug}/"`),`${slug} is removed from Ad Tech`);
 await page.goto(base+`/posts/${slug}/`);
 assert.equal(await page.locator('.sequence-article__topic a').getAttribute('href'),'/sequences/#sequence-causal-inference','article breadcrumbs follow the moved topic');
 const hero=page.locator('[data-sequence-hero]');
 if(['ab-testing-statistics','ab-testing-designs','marketing-incrementality-measurement','uplift-modeling'].includes(slug))assert((await hero.getAttribute('src')).includes(`/tiles/causal-inference/${slug}-`),'moved essays keep their artwork');
}
const noJs=await browser.newPage({javaScriptEnabled:false});await noJs.goto(base+'/sequences/');
assert.equal(await noJs.locator('[data-mosaic]:visible').count(),6,'plain anchors keep topics reachable without JavaScript');await noJs.close();
assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results,errors},null,2));console.log(JSON.stringify({results,errors},null,2));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
