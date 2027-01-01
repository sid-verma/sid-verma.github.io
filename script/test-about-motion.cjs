const assert=require('node:assert/strict');
const {chromium}=require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const base=process.env.BLOG_URL||'http://127.0.0.1:4418';
const chapters={intro:"Hi, I’m Siddharth!",experience:"I'm an Applied Scientist.",research:"I'm an AI/ML enthusiast.",education:"I'm a Lifelong Learner",interests:"I'm an Internet Explorer"};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 for(const [width,height] of [[1440,900],[390,844],[756,413]]){
  const page=await b.newPage({viewport:{width,height}});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.goto(base+'/about/'); await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('[data-about-panel] .about-resume__chapter-line, [data-about-panel] .about-resume__section-note').count(),0);
  const banner=page.locator('[data-about-banner]');
  const heading=banner.locator('h1');
  assert.equal(await page.locator('#intro h2').count(),0,'Intro presents the statement without a title');
  assert.equal(await page.locator('[data-about-section-title] p').count(),0,'no chapter counters');
  assert(await page.locator('#research [data-about-section-title]').evaluate(el=>parseFloat(getComputedStyle(el).paddingBlockStart)>=16));
  const assertAligned=()=>heading.evaluate(h=>{
   const stage=document.querySelector('.about-resume__stage');
   const shown=h.querySelector('[data-about-headline]:not([hidden])');
   const range=document.createRange();
   range.selectNodeContents(shown);
   const first=range.getClientRects()[0];
   return Math.abs(first.left-stage.getBoundingClientRect().left)<=1;
  }).then(aligned=>assert(aligned,'headline text starts at the résumé content margin'));
  assert.equal(await heading.innerText(),chapters.intro);
  await assertAligned();
  assert.equal(await banner.evaluate(e=>getComputedStyle(e).position),'sticky','the changing heading stays in view while scrolling');
  assert(await page.locator('[data-about-intro]').evaluate(e=>getComputedStyle(e).fontFamily.startsWith('Georgia')));
  const alpha=key=>page.locator(`#${key} [data-about-body]`).evaluate(e=>+getComputedStyle(e).opacity);
  const visible=()=>page.locator('[data-about-body]').evaluateAll(es=>es.filter(e=>getComputedStyle(e).visibility==='visible'&&+getComputedStyle(e).opacity>0).map(e=>e.closest('section').id));
  assert.deepEqual(await visible(),['intro']);
  async function move(key){
   await page.evaluate(key=>{
    const section=document.getElementById(key);const banner=document.querySelector('[data-about-banner]');
    const goal=section.getBoundingClientRect().top-banner.getBoundingClientRect().height-document.querySelector('.lw-header').getBoundingClientRect().height+4;
    window.scrollBy({top:goal,behavior:'instant'});
   },key);
  }
  const typingState=()=>heading.evaluate(h=>{
   const phrase=h.querySelector('[data-about-headline]:not([hidden]) strong');
   const text=phrase?.textContent;
   const animations=phrase?.getAnimations({subtree:true})??[];
   return {text, animations:animations.length, height:h.offsetHeight,
    letters:[...phrase?.querySelectorAll('[data-about-letter]')??[]].map(el=>+getComputedStyle(el).opacity)};
  });
  const initialHeight=await heading.evaluate(el=>el.offsetHeight);
  const setTypingRate=rate=>heading.evaluate((h,rate)=>{
   const current=h.querySelector('[data-about-headline]:not([hidden])');
   for(const animation of document.getAnimations()) {
    if(current.contains(animation.effect?.target)) animation.updatePlaybackRate(rate);
   }
  },rate);
  const assertImmediateHeadline=async key=>{
   await page.waitForFunction(key=>document.querySelector('[data-about-nav] [aria-current]')?.hash==='#'+key,key);
   assert.deepEqual(await heading.locator('[data-about-headline]:not([hidden])').evaluateAll(es=>es.map(e=>e.dataset.aboutHeadline)),[key], 'the previous headline must be gone as soon as the new chapter is active');
  };
  await move('experience');
  await assertImmediateHeadline('experience');
  await setTypingRate(.1);
  const typing=await typingState();
  assert(typing.letters.some(a=>a===0)&&typing.animations>1,'headline reveals individual letters rather than fading in as a block');
  assert.equal(await heading.locator('[data-about-headline="experience"] > [data-about-letter]').allTextContents().then(chars=>chars.join('')),"I'm",'the prefix is typed too');
  assert.equal(typing.height,initialHeight,'typing does not move the header');
  await move('education');
  await assertImmediateHeadline('education');
  await move('research');
  await assertImmediateHeadline('research');
  assert.deepEqual(await heading.locator('[data-about-headline="education"]').evaluate(e=>document.getAnimations().filter(a=>e.contains(a.effect?.target) && a.playState==='running').map(a=>[a.constructor.name,a.transitionProperty,a.effect.target.textContent])),[],'interrupted typing stops immediately');
  await setTypingRate(.1);
  const interrupted=await typingState();
  assert.equal(interrupted.text,'an AI/ML enthusiast.');
  assert(interrupted.letters.some(a=>a===0),'the newest chapter types after a quick scroll');
  await page.waitForFunction(()=>{
   const letters=[...document.querySelectorAll('[data-about-headline="research"] [data-about-letter]')];
   return +getComputedStyle(letters[0]).opacity>0 && getComputedStyle(letters.at(-1)).opacity==='0';
  });
  await setTypingRate(1);
  await page.waitForFunction(()=>document.querySelector('[data-about-headline="research"] strong').getAnimations({subtree:true}).length===0);
  assert((await typingState()).letters.every(a=>a===1),'the final line settles fully visible');
  assert.equal(await heading.evaluate(el=>el.offsetHeight),initialHeight);
  for(const key of ['experience','research','education','interests','intro']){
   await move(key);
   await page.waitForFunction(({text,key})=>document.querySelector('[data-about-banner] h1').innerText===text&&document.querySelector('[data-about-nav] [aria-current]')?.hash==='#'+key,{text:chapters[key],key},{timeout:3500});
   assert((await alpha(key))>0,`scrolling never leaves ${key} blank`);
   assert.deepEqual(await visible(),[key]);
   await assertAligned();
  }
  await move('experience');
  await page.evaluate(()=>window.scrollBy({top:200,behavior:'instant'}));
  await page.waitForTimeout(100);
  const experiencePanel = await page.locator('#experience .about-resume__section-title').boundingBox();
  const bannerEdge = await banner.boundingBox();
  assert(experiencePanel.height >= 65, 'the pinned Experience panel has comfortable vertical padding');
  assert(Math.abs(experiencePanel.y - (bannerEdge.y + bannerEdge.height)) <= 2, 'the Experience panel meets the banner divider without an exposed gap');
  await move('research');
  await page.waitForFunction(()=>document.querySelector('[data-about-nav] [aria-current]')?.hash==='#research');
  const subtitle=page.locator('#research [data-about-section-title]');
  await page.evaluate(()=>window.scrollBy({top:100,behavior:'instant'}));
  const a=await subtitle.boundingBox();
  const card=page.locator('#research .about-resume__card').nth(2);
  const before=await card.boundingBox();
  await page.evaluate(()=>window.scrollBy({top:100,behavior:'instant'}));
  const after=await subtitle.boundingBox(), row=await card.boundingBox();
  assert(Math.abs(a.y-after.y)<=2&&before.y-row.y>=90,'research subtitle stays pinned while its cards scroll');
  assert(await page.evaluate(()=>document.querySelector('#research h2').getBoundingClientRect().top-document.querySelector('[data-about-banner]').getBoundingClientRect().bottom>=15),'pinned subtitle clears the header line');
  for(const [offset,key] of [[65,'experience'],[-30,'research'],[-105,'research']]) {
   await page.evaluate(offset=>{
    const banner=document.querySelector('[data-about-banner]'),header=document.querySelector('.lw-header');
    const line=header.getBoundingClientRect().bottom+banner.offsetHeight+28;
    scrollBy({top:document.querySelector('#research').getBoundingClientRect().top-line-offset,behavior:'instant'});
   },offset);
   await page.waitForFunction(({key,offset})=>{
    const s=getComputedStyle(document.querySelector(`#${key} [data-about-body]`));
    return s.visibility==='visible' && (offset===-105?+s.opacity===1:(+s.opacity>0&&+s.opacity<1));
   },{key,offset},{timeout:3500});
   assert.deepEqual(await visible(),[key]);
  }
  await page.locator('[data-about-nav] [href="#education"]').click();
  await page.waitForFunction(()=>location.hash==='#education'&&document.querySelector('[data-about-nav] [aria-current]')?.hash==='#education');
  assert.equal(await alpha('education'),1,'a chapter link immediately takes precedence over scroll effects');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(text=>getComputedStyle(document.querySelector('[data-about-banner]')).position!=='sticky' && document.querySelector('[data-about-banner] h1').innerText===text,chapters.intro);
  assert.deepEqual(await page.locator('[data-about-body]').evaluateAll(es=>es.map(e=>+getComputedStyle(e).opacity)),[1,1,1,1,1]);
  assert.equal((await visible()).length,5);
  assert.equal(await heading.innerText(),chapters.intro);
  await page.close();
 }
 console.log('About motion: five scroll-driven headlines, sticky Research subtitle, chapter fades, safe hash navigation and reduced-motion fallback at 1440×900, 390×844 and 756×413.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
