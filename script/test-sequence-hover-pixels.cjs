const assert=require('node:assert/strict');
const {chromium}=require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:2});
  await page.goto('http://127.0.0.1:4407/sequences/');
  const screenshotDir=process.env.QA_DIR || '/tmp/sequence-mosaic-qa';
  fs.mkdirSync(screenshotDir,{recursive:true});
  for(const width of [1440,768,390]){
   await page.setViewportSize({width,height:1000});
   await page.reload();
   const panel=page.locator('[data-mosaic]:visible');
   const image=panel.locator('[data-mosaic-art]');
   await image.evaluate(img=>img.decode());
   const tile=panel.locator('[data-mosaic-tile]').first();
   assert.equal(await tile.getAttribute('data-art-src'),await image.getAttribute('src'),'use the default art to isolate the border from the crossfade');
   const defaultArt=await image.getAttribute('src');
   await panel.scrollIntoViewIfNeeded();
   await page.mouse.move(1,1);
   await page.waitForFunction(src=>{const panel=document.querySelector('.sequence-panel:not([hidden]) [data-mosaic]');return !panel.dataset.active && panel.querySelector('[data-mosaic-art]').getAttribute('src')===src && [...panel.querySelectorAll('[data-mosaic-tile]')].every(tile=>getComputedStyle(tile,'::before').opacity==='0');},defaultArt);
   const bounds=await panel.boundingBox();
   const area=await tile.boundingBox();
   const before=await panel.screenshot();
   await tile.hover();
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.sequence-panel:not([hidden]) .mosaic-tile.is-active'),'::before').opacity==='1');
   assert.deepEqual(await tile.boundingBox(),area,'click target stays fixed');
   const after=await panel.screenshot({path:`${screenshotDir}/crisp-hover-${width}-2x.png`});
   const pixels=await page.evaluate(async ({before,after,x,y})=>{
    const read=async data=>{
     const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
     const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
     const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(0,0,img.width,img.height);
    };
    const a=await read(before),b=await read(after);
    let outside=0,inside=0,maxOutside=0;
    for(let i=0;i<a.data.length;i+=4){
     if(a.data[i]===b.data[i]&&a.data[i+1]===b.data[i+1]&&a.data[i+2]===b.data[i+2])continue;
     const p=i/4;
     if(p%a.width>=x+2||Math.floor(p/a.width)>=y+2){
      const delta=Math.max(...[0,1,2].map(c=>Math.abs(a.data[i+c]-b.data[i+c])));
      maxOutside=Math.max(maxOutside,delta);
      if(delta>2)outside++;
     }else inside++;
    }
    return {inside,outside,maxOutside};
   },{before:before.toString('base64'),after:after.toString('base64'),x:Math.ceil((area.x+area.width-bounds.x)*2),y:Math.ceil((area.y+area.height-bounds.y)*2)});
   assert(pixels.inside>0,'highlight changes actual pixels');
   assert.equal(pixels.outside,0,`no hover paint in neighboring tiles at ${width}px: ${JSON.stringify(pixels)}`);
   console.log(`${width}px at 2×: ${pixels.inside} changed pixels in the active cell, ${pixels.outside} beyond it.`);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
