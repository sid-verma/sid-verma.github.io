const assert=require('node:assert/strict');
const {chromium}=require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const {mkdirSync}=require('node:fs');
const base=process.env.BLOG_URL||'http://127.0.0.1:4407';
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try {
  const page=await browser.newPage();
  const app='https://app.cal.com';
  const event='/siddharth-verma-h0gllg/30m';
  await page.goto(base+'/contact/');
  const postcard=page.locator('.contact-postcard');
  await postcard.waitFor({state:'visible',timeout:5000});
  const button=postcard.getByRole('link',{name:'Book a 30-minute chat'});
  assert.equal(await page.locator('cal-floating-button').count(),0);
  const socials=postcard.getByRole('navigation',{name:'Social profiles'});
  mkdirSync('qa/contact-postcard',{recursive:true});
  for(const [name,url] of [['LinkedIn','https://www.linkedin.com/in/sidv1993/'],['GitHub','https://github.com/sid-verma']]){
   const link=socials.getByRole('link',{name,exact:true});
   assert.equal(await link.getAttribute('href'),url);
   assert(await link.locator('i').isVisible());
   assert.equal((await link.textContent()).trim(),'');
   assert.equal(await link.evaluate(el=>getComputedStyle(el).textDecorationLine),'none');
  }
  for(const width of [1440,768,390,320]){
   await page.setViewportSize({width,height:900});
   await button.waitFor({state:'visible'});
   await page.evaluate(()=>document.fonts.ready);
   const {b,card,social,booking,stamp,group}=await postcard.evaluate(el=>{
    const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return {x,y,width,height};};
    return {card:box(el),b:box(el.querySelector('.contact-postcard__book')),social:box(el.querySelector('.contact-postcard__socials')),
     booking:box(el.querySelector('.contact-postcard__booking')),stamp:box(el.querySelector('.contact-postcard__stamp')),group:box(el.querySelector('.contact-postcard__booking-inner'))};
   });
   assert(await postcard.getByRole('heading',{name:'Schedule time with Sid'}).isVisible());
   assert(stamp.x+stamp.width<b.x && Math.abs(stamp.y+stamp.height/2-b.y-b.height/2)<=1,`duration sits directly to the left of the booking button (${width}px): ${JSON.stringify({stamp,b})}`);
   if(width>=768) {
    assert(Math.abs(booking.x-card.x-card.width/2)<=1,'booking starts at midpoint divider');
    assert(Math.abs((stamp.x+b.x+b.width)/2-(booking.x+booking.width/2))<=1,'booking row is horizontally centered in the right half');

    assert(Math.abs(group.y+group.height/2-card.y-card.height/2)<=1,'booking group is vertically centered in the postcard');
   }
   assert(b.x>=card.x&&b.x+b.width<=card.x+card.width&&b.y+b.height<=card.y+card.height,'button is inside postcard');
   assert(social.x<card.x+card.width/2&&social.y>=card.y+card.height/2,'social links are at the bottom left');
   const layout=await page.evaluate(()=>({height:innerHeight,scroll:document.scrollingElement.scrollHeight,bottom:document.querySelector('#footer').getBoundingClientRect().bottom,rail:!!document.querySelector('[data-scroll-rail]')}));
   assert.equal(layout.rail,false,'Contact has no article scroll rail');
   assert(Math.abs(layout.bottom-layout.height)<=1,`footer sits at the bottom of the viewport (${width}px): ${JSON.stringify(layout)}`);
   assert(layout.scroll<=layout.height+1,'Contact fits without vertical scrolling');
   await page.screenshot({path:`qa/contact-postcard/contact-${width}.png`});
  }
  await page.waitForFunction(()=>window.Cal?.ns?.['30m']?.instance);
  await button.click();
  const iframe=page.locator('cal-modal-box iframe').first();
  await iframe.waitFor({state:'visible',timeout:15000});
  const src=new URL(await iframe.getAttribute('src'));
  assert.equal(src.origin,app);
  assert.equal(src.pathname,event+'/embed');
  await page.goto(base+'/about/');
  assert.equal(await page.locator('script[src^="https://app.cal.com/embed/"]').count(),0);
  const noJS=await browser.newPage({javaScriptEnabled:false});
  await noJS.goto(base+'/contact/');
  const fallback=noJS.getByRole('link',{name:'Book a 30-minute chat'});
  assert.equal(await fallback.getAttribute('href'),app+event);
  console.log('Verified postcard and profile links on desktop and mobile, embedded booking popup, and direct fallback.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
