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
  const years = page.locator('[data-scroll-rail] a[href^="#year-"]');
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
  const checkCard=async()=>{
   const r=await featured.evaluate(el=>{
    const meta=el.querySelector('.lw-featured__meta').getBoundingClientRect(), box=el.getBoundingClientRect();
    return {contained:meta.top>=box.top && meta.left>=box.left && meta.right<=box.right,
     accent:getComputedStyle(el).borderInlineStartWidth,
     dated:!!el.querySelector('time').dateTime};
   });
   assert(r.contained && r.accent==='3px' && r.dated,JSON.stringify(r));
   assert.equal(await featured.getByRole('link',{name:/^Read /}).getAttribute('href'),await featured.locator('h2 a').getAttribute('href'));
  };
  await checkCard();
  const featureTitle=featured.locator('h2 a');
  assert.doesNotMatch(await featureTitle.textContent(),/↗/,'the title link has no arrow');
  const featureLayout=()=>featured.evaluate(el=>{
   const title=el.querySelector('h2'), excerpt=el.querySelector('.lw-featured__excerpt');
   const t=title.getBoundingClientRect(),e=excerpt.getBoundingClientRect();
   const elements=[title,excerpt,el.querySelector('time'),el.querySelector('.lw-featured__read')];
   return {stacked:Math.abs(e.left-t.left)<=1 && e.top>=t.bottom,
    oneFamily:new Set(elements.map(node=>getComputedStyle(node).fontFamily)).size===1,
    fits:e.right<=el.getBoundingClientRect().right};
  });
  const wide=await featureLayout();
  assert(wide.stacked && wide.oneFamily && wide.fits);
  const viewport=page.viewportSize();
  await page.setViewportSize({width:390,height:viewport.height});
  const narrow=await featureLayout();
  assert(narrow.stacked && narrow.oneFamily && narrow.fits);
  await checkCard();
  await page.setViewportSize(viewport);
  await page.locator('#theme-toggle').click();
  await checkCard();
  await page.locator('#theme-toggle').click();
  const featuredBox = await featured.boundingBox();
  const listBox = await list.boundingBox();
  assert.equal(featuredBox.width, listBox.width);
  assert(featuredBox.y < listBox.y);
  assert.equal(await page.locator('[data-year-index], [data-density-toggle]').count(),0);
  const rows = list.locator('[data-lw-post-row]');
  const visible = list.locator('[data-lw-post-row]:visible');
  const total=await rows.count(); assert(total>40);
  assert.equal(await featured.locator('h2 a').getAttribute('href'),await rows.first().locator('h2 a, h3 a').first().getAttribute('href'));
  assert.equal(await list.locator('a[href="/random-deviations/"]').count(),0);
  const dates = () => visible.locator('time').evaluateAll(es=>es.map(e=>e.dateTime));
  const checkYears = async () => assert.deepEqual(await years.evaluateAll(links=>links.map(link=>link.hash)), await list.locator('[data-year-group]:visible').evaluateAll(groups=>groups.map(group=>'#'+group.id)));
  await checkYears();
  assert.deepEqual(await dates(),(await dates()).sort().reverse());
  await page.getByLabel('Sort posts').selectOption('oldest');
  assert.deepEqual(await dates(),(await dates()).sort());
  await page.getByLabel('Filter by tag').selectOption('sequence');
  await page.getByLabel('Filter by tag').selectOption('causal-inference');
  assert.equal(await page.locator('[data-active-tags] button').count(),2);
  await checkYears();
  await page.reload();
  assert.equal(await page.getByLabel('Sort posts').inputValue(),'oldest');
  await page.getByRole('button',{name:'Remove Sequences filter'}).click();
  assert.equal(await page.locator('[data-active-tags] button').count(),1);
  await page.goBack();
  assert.equal(await page.locator('[data-active-tags] button').count(),2);
  await page.goto(base+'/sequences/');
  const topics = JSON.parse(require('node:child_process').execFileSync('ruby',['-ryaml','-rjson','-e', 'puts YAML.load_file(ARGV[0]).to_json',require('node:path').join(__dirname,'../_data/sequences.yml')],{encoding:'utf8'}));
  const overview = await page.locator('[data-sequence-full]').evaluateAll(es=>es.map(e=>e.href));
  assert.deepEqual(overview,topics.map(topic=>`${base}/sequences/${topic.slug}/`));
  for (const [i,url] of overview.entries()) {
   const topic=topics[i];
   await page.goto(url);
   assert.equal(await page.getByRole('heading',{level:1}).innerText(),topic.title);
   assert.deepEqual(await page.locator('[data-lw-post-row]').evaluateAll(es=>es.map(e=>e.dataset.postSlug)),topic.posts);
  }
  await page.goto(base+'/');
  await page.getByLabel('Filter by tag').selectOption('research-agents');
  await page.getByLabel('Filter by tag').selectOption('causal-inference');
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
  assert(await noJs.locator('[data-year-group]').count());
  assert(!(await noJs.locator('.lw-post-row__excerpt').first().isVisible()));
  await page.setViewportSize({width:320,height:850});
  await page.goto(base+'/');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log(`Verified ${total} posts, year navigation, sort, removable tag filters, history and all sequence links.`);
 } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
