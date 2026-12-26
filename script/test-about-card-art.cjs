const assert=require('node:assert/strict');
const {chromium}=require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const base=process.env.BLOG_URL||'http://127.0.0.1:4418';
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try {
    const p=await b.newPage({viewport:{width:1440,height:900}});
    const errors=[]; p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>route.request().url().startsWith(base+'/') ? route.continue() : route.abort());
    await p.goto(base+'/about/');
    const cards=p.locator('.about-resume__card'), first=cards.nth(3);
    const moloco=cards.filter({has:p.locator('h3',{hasText:'Senior Applied Scientist · Moloco Ads'})});
    assert.deepEqual(await moloco.locator('[data-resume-art] img').evaluateAll(imgs=>imgs.map(img=>img.src.split('/').at(-1))),
      ['moloco-refresh.svg','moloco-refresh-dark.svg'],'current Moloco marks in both themes');
    assert.equal(await p.locator('[data-resume-art]').count(),await cards.count(),'every job and project gets art');
    const images=await cards.evaluateAll(async cs=>Promise.all(cs.map(async c=>{
      const imgs=[...c.querySelectorAll('[data-resume-art] img')];
      await Promise.all(imgs.map(img=>{ img.loading='eager'; return img.decode(); }));
      const [img]=imgs;
      return {src:img.getAttribute('src'),width:img.naturalWidth};
    })));
    assert(images.every(({src,width})=>src.startsWith('/assets/images/about/cards/')&&width>0));
    assert.equal(new Set(images.slice(0,8).map(x=>x.src)).size,6,'three Amazon retail roles share the retail mark');
    assert.equal(new Set(images.slice(8).map(x=>x.src)).size,10,'each project has distinct artwork');
    await p.mouse.move(0,0);
    await first.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await p.waitForFunction(()=>Number(getComputedStyle(document.querySelectorAll('[data-resume-art]')[3]).opacity)>.08);
    await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await p.waitForFunction(()=>Number(getComputedStyle(document.querySelectorAll('[data-resume-art]')[3]).opacity)<.02);
    await p.getByRole('link',{name:'Experience',exact:true}).click();
    await cards.nth(1).hover();
    await p.waitForFunction(()=>Number(getComputedStyle(document.querySelectorAll('[data-resume-art]')[1]).opacity)>.15);
    if(process.env.QA_OUTPUT)await p.screenshot({path:process.env.QA_OUTPUT+'/about-logos-light.png'});
    await cards.nth(1).locator('summary').focus();
    await p.mouse.move(0,0);
    await p.waitForFunction(()=>document.querySelectorAll('.about-resume__card')[1].matches(':focus-within'));
    await p.locator('html').evaluate(e=>e.dataset.theme='dark');
    await p.getByRole('link',{name:'Research',exact:true}).click();
    await cards.nth(11).evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await cards.nth(11).hover();
    await p.waitForFunction(()=>Number(getComputedStyle(document.querySelectorAll('[data-resume-art]')[11]).opacity)>.15);
    if(process.env.QA_OUTPUT)await p.screenshot({path:process.env.QA_OUTPUT+'/about-project-dark.png'});
    const mobile=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await mobile.goto(base+'/about/');
    await mobile.getByRole('link',{name:'Experience',exact:true}).click();
    await mobile.locator('.about-resume__card').first().scrollIntoViewIfNeeded();
    assert(await mobile.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    const fallback=await mobile.locator('[data-resume-art]').first().evaluate(e=>[Number(getComputedStyle(e).opacity), getComputedStyle(e).transitionDuration]);
    assert(fallback[0]>0); assert.equal(fallback[1],'0s');
    if(process.env.QA_OUTPUT)await mobile.screenshot({path:process.env.QA_OUTPUT+'/about-mobile-reduced.png'});
    assert.deepEqual(errors,[]);
    console.log(`About: ${images.length} tile images decoded; scroll, hover, both themes and reduced-motion mobile verified.`);
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
