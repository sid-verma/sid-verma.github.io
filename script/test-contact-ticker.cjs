const assert = require('node:assert/strict');
const { chromium } = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const base = process.env.BLOG_URL || 'http://127.0.0.1:4418';
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    await page.route('**/*',route=>route.request().url().startsWith(base+'/') ? route.continue() : route.abort());
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(base+'/contact/');
    const title=page.locator('#contact-title'), strip=title.locator('[data-contact-strip]');
    assert.equal(await title.locator('button').count(),0,'no ticker button');
    assert.equal(await title.getAttribute('aria-label'),'Let’s talk ML, ideas, or over coffee');
    for (const width of [320,390,651,768,1440]) {
      for (const theme of ['light','dark']) {
        await page.setViewportSize({width,height:900});
        await page.evaluate(theme=>localStorage.setItem('theme',theme),theme);
        await page.reload();
        await page.evaluate(()=>document.fonts.ready);
        await page.waitForFunction(theme=>getComputedStyle(document.querySelector('#contact-title')).color===
          (theme==='dark'?'rgb(235, 219, 178)':'rgb(35, 57, 46)'),theme);
        const metrics=await strip.evaluate(el=>{
          const title=el.closest('h1'), line=el.parentElement.parentElement;
          const style=n=>['color','fontFamily','fontSize','fontWeight','fontStyle','letterSpacing'].map(k=>getComputedStyle(n)[k]);
          return {match:[...el.children].every(word=>style(word).join()===style(title).join()),
            fits:[...el.children].every(word=>{
              const range=document.createRange(); range.selectNodeContents(word);
              return range.getBoundingClientRect().right<=line.getBoundingClientRect().right+1;
            }),
            animates:getComputedStyle(el).animationName!=='none'};
        });
        assert.deepEqual(metrics,{match:true,fits:true,animates:true},`${width} ${theme}`);
        if(process.env.QA_OUTPUT && [320,1440].includes(width)) await page.screenshot({path:`${process.env.QA_OUTPUT}/contact-${width}-${theme}.png`});
      }
    }
    assert.equal(await strip.evaluate(el=>el.getAnimations()[0].effect.getTiming().iterations),Infinity,'ticker repeats indefinitely');
    const holds = await strip.evaluate(el=>{
      const effect=el.getAnimations()[0].effect;
      const frames=effect.getKeyframes();
      return frames.slice(1).flatMap((frame,i)=>frame.transform===frames[i].transform
        ? [(frame.computedOffset-frames[i].computedOffset)*effect.getTiming().duration] : []);
    });
    assert.equal(holds.length,3);
    assert(holds.every(ms=>ms>=3000),`every topic must hold for at least three seconds: ${holds}`);
    for (const [time,word] of [[0,'ML'],[3000,'ML'],[6400,'Ideas'],[9800,'over Coffee ☕'],[10199,'ML'],[10500,'ML'],[16600,'Ideas'],[20000,'over Coffee ☕']]) {
      const visible=await strip.evaluate(async (el,time)=>{
        const animation=el.getAnimations()[0]; animation.pause(); await animation.ready;
        animation.currentTime=time;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const top=el.parentElement.getBoundingClientRect().top;
        return [...el.children].find(w=>Math.abs(w.getBoundingClientRect().top-top)<1)?.textContent;
      },time);
      assert.equal(visible,word);
      if (time===3800 && process.env.QA_OUTPUT) await page.screenshot({path:`${process.env.QA_OUTPUT}/contact-coffee-dark.png`});
    }
    await strip.evaluate(el=>{const a=el.getAnimations()[0];a.play();a.playbackRate=.1;});
    assert.equal(await strip.evaluate(el=>el.getAnimations()[0].playbackRate),.1);
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await strip.evaluate(el=>el.getAnimations().length),0);
    assert(await title.getByText('ML ~ Ideas ~ over Coffee ☕',{exact:true}).isVisible());
    console.log('Contact: matching type in both themes, no button, three topics across repeated cycles, reduced-motion fallback and no overflow at five widths.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});