const assert = require('node:assert/strict');
const { chromium } = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const base = process.env.BLOG_URL || 'http://127.0.0.1:4407';
(async () => {
 const browser = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try {
  const page = await browser.newPage();
  const errors=[]; page.on('pageerror', e=>errors.push(e.message));
  await page.goto(base+'/');
  assert.deepEqual(await page.locator('.lw-top-nav a').allTextContents(), ['Home','Sequences','Random Deviations','About','Contact']);
  assert.equal(await page.locator('.lw-feed__tabs').count(),0);
  const featured = page.locator('[data-featured-post]');
  const years = page.locator('[data-year-index]');
  const list = page.locator('[data-lw-post-list]');
  assert(await featured.isVisible());
  assert.equal(await featured.locator('.lw-featured__label').textContent(),'Latest Post');
  assert((await featured.boundingBox()).height < 170,'latest post tile is compact');
  const controlsStyle=()=>page.locator('[data-catalog-controls]').evaluate(el=>{
   const background=getComputedStyle(document.body).backgroundColor;
   const luminance=color=>{
    const rgb=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
   };
   const contrast=color=>{const a=luminance(color),b=luminance(background);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
   return [...el.querySelectorAll('label')].map(label=>{
    const select=label.querySelector('select'), style=getComputedStyle(select);
    return {labelContrast:contrast(getComputedStyle(label).color),valueContrast:contrast(style.color),background:style.backgroundColor,border:style.borderTopWidth,shadow:style.boxShadow,height:select.getBoundingClientRect().height};
   });
  });
  const checkControls=async()=>{
   const styles=await controlsStyle(); assert.equal(styles.length,2);
   for(const style of styles) assert(style.labelContrast>=4.5 && style.valueContrast>=4.5 && style.background==='rgba(0, 0, 0, 0)' && style.border==='1px' && style.shadow==='none' && style.height>=44,`readable controls blend into the theme: ${JSON.stringify(style)}`);
  };
  await checkControls();
  await page.locator('#theme-toggle').click();
  await checkControls();
  await page.getByLabel('Sort posts').focus();
  assert(await page.getByLabel('Sort posts').evaluate(el=>el.matches(':focus-visible')&&parseFloat(getComputedStyle(el).outlineWidth)>=2));
  await page.locator('#theme-toggle').click();
  const ribbonStyle=()=>featured.evaluate(el=>{
   const tab=el.querySelector('.lw-featured__meta'), t=tab.getBoundingClientRect(), b=el.getBoundingClientRect();
   const label=tab.querySelector('.lw-featured__label').getBoundingClientRect(),date=tab.querySelector('time').getBoundingClientRect();
   const intro=el.previousElementSibling.getBoundingClientRect();
   return {attached:Math.abs(t.bottom-b.top)<=1 && Math.abs(t.left-b.left)<=1,
    protrudes:t.top<b.top && t.top>=intro.bottom && t.right<=b.right,
    slant:getComputedStyle(tab,'::before').clipPath,
    fits:Math.max(label.right,date.right)<t.right-16,
    dated:!!tab.querySelector('time').dateTime};
  });
  const checkRibbon=async()=>{const r=await ribbonStyle(); assert(r.attached&&r.protrudes&&r.slant.startsWith('polygon(')&&r.fits&&r.dated,JSON.stringify(r));};
  await checkRibbon();
  const featureTitle=featured.locator('h2 a');
  assert.doesNotMatch(await featureTitle.textContent(),/↗/,'the title link has no arrow');
  const featureLayout=()=>featured.evaluate(el=>{
   const title=el.querySelector('h2'), excerpt=el.querySelector('.lw-featured__excerpt');
   const t=title.getBoundingClientRect(),e=excerpt.getBoundingClientRect();
   return {beside:e.left>=t.right && e.top<t.bottom && e.bottom>t.top,
    stacked:Math.abs(e.left-t.left)<=1 && e.top>=t.bottom,
    divider:getComputedStyle(excerpt).borderInlineStartWidth,
    larger:parseFloat(getComputedStyle(title).fontSize)>parseFloat(getComputedStyle(excerpt).fontSize),
    fits:e.right<=el.getBoundingClientRect().right};
  });
  const wide=await featureLayout();
  assert(wide.beside && wide.larger && wide.fits && wide.divider==='1px','a larger title sits left of a divider and the smaller description');
  const viewport=page.viewportSize();
  await page.setViewportSize({width:390,height:viewport.height});
  const narrow=await featureLayout();
  assert(narrow.stacked && narrow.larger && narrow.fits && narrow.divider==='0px','mobile stacks at the same left margin');
  await checkRibbon();
  await page.setViewportSize(viewport);
  const tileStyle=()=>featured.evaluate(el=>{
   const tile=getComputedStyle(el), wallpaper=getComputedStyle(el,'::before');
   return {border:tile.borderTopColor,sides:['Top','Right','Bottom','Left'].every(s=>tile[`border${s}Width`]==='1px'&&tile[`border${s}Color`]===tile.borderTopColor),
    mask:wallpaper.maskImage,repeat:wallpaper.maskRepeat,opacity:+wallpaper.opacity, clicks:wallpaper.pointerEvents, after:getComputedStyle(el,'::after').content};
  });
  const light=await tileStyle();
  assert(light.sides && light.mask.includes('latest-post-stars.svg') && light.repeat==='repeat' && light.opacity>0 && light.opacity<=.2 && light.clicks==='none' && light.after==='none','tile has a uniform border and subtle repeating star wallpaper, not edge dust');
  await page.locator('#theme-toggle').click();
  const dark=await tileStyle();
  await checkRibbon();
  const brightness=color=>color.match(/[\d.]+/g).slice(0,3).map(Number).reduce((a,b)=>a+b,0);
  assert(dark.sides && brightness(dark.border)>brightness(light.border),'dark mode uses a lighter border');
  await page.locator('#theme-toggle').click();
  assert((await page.request.get(base+'/assets/images/home/latest-post-stars.svg')).ok());
  assert.equal((await featured.boundingBox()).width,(await list.boundingBox()).width);
  assert((await featured.boundingBox()).y < (await years.boundingBox()).y);
  const rows = list.locator('[data-lw-post-row]');
  const visible = list.locator('[data-lw-post-row]:visible');
  const total=await rows.count(); assert(total>40);
  assert.equal(await featured.locator('h2 a').getAttribute('href'),await rows.first().locator('[data-preview-link]').getAttribute('href'));
  const dates = () => visible.locator('time').evaluateAll(es=>es.map(e=>e.dateTime));
  const countYears = () => years.locator('li:visible .taxonomy__count').evaluateAll(es=>es.reduce((n,e)=>n+Number(e.textContent),0));
  assert.equal(await countYears(),total);
  assert.deepEqual(await dates(),(await dates()).sort().reverse());
  await page.getByLabel('Sort posts').selectOption('oldest');
  assert.deepEqual(await dates(),(await dates()).sort());
  await page.getByLabel('Filter by tag').selectOption('sequence');
  await page.getByLabel('Filter by tag').selectOption('causal-inference');
  assert.equal(await page.locator('[data-active-tags] button').count(),2);
  assert.equal(await countYears(),await visible.count());
  await page.reload();
  assert.equal(await page.getByLabel('Sort posts').inputValue(),'oldest');
  await page.getByRole('button',{name:'Remove Sequences filter'}).click();
  assert.equal(await page.locator('[data-active-tags] button').count(),1);
  await page.goBack();
  assert.equal(await page.locator('[data-active-tags] button').count(),2);
  await page.goto(base+'/sequences/');
  const topics = JSON.parse(require('node:child_process').execFileSync('ruby',['-ryaml','-rjson','-e', 'puts YAML.load_file(ARGV[0]).to_json',require('node:path').join(__dirname,'../_data/sequences.yml')],{encoding:'utf8'}));
  const overview = await page.locator('.lw-sequence-card h2 a').evaluateAll(es=>es.map(e=>e.href));
  assert.deepEqual(overview,topics.map(topic=>`${base}/sequences/${topic.slug}/`));
  for (const [i,url] of overview.entries()) {
   const topic=topics[i];
   await page.goto(url);
   assert.equal(await page.getByRole('heading',{level:1}).innerText(),topic.title);
   assert.deepEqual(await page.locator('.lw-sequence-posts a').evaluateAll(es=>es.map(e=>new URL(e.href).pathname.split('/').filter(Boolean).pop())),topic.posts);
  }
  await page.goto(base+'/');
  await page.getByLabel('Filter by tag').selectOption('trivia');
  await page.getByLabel('Filter by tag').selectOption('sequence');
  assert.equal(await visible.count(),0);
  assert(await page.locator('[data-lw-feed-empty]').isVisible());
  await page.getByRole('button',{name:'Clear filters'}).click();
  assert.equal(await visible.count(),total);
  // WEBrick lists the /posts/ directory; there is no archive index page.
  for (const route of ['/posts/index.html','/tags/','/page2/']) assert.equal((await page.request.get(base+route)).status(),404);
  assert.equal((await page.request.get(base+'/contact/')).status(),200);
  const noJs = await browser.newPage({javaScriptEnabled:false});
  await noJs.goto(base+'/');
  assert.equal(await noJs.locator('[data-lw-post-row]:visible').count(),total);
  assert(await noJs.locator('[data-year-index] a').first().getAttribute('href'));
  await page.setViewportSize({width:320,height:850});
  await page.goto(base+'/');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log(`Verified ${total} posts, year totals, sort, removable tag filters, history and all sequence links.`);
 } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
