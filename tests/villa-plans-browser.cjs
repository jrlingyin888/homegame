// Build with node tools/bundle-villas.cjs. Exercise the file URL offline.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const url=pathToFileURL(path.resolve(__dirname,'../release/小满的家·三套新户型.html')).href;
const mobile=process.env.TOUCH_TOWN==='1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  try{
    const p=await browser.newPage({offline:true,isMobile:mobile,hasTouch:mobile,
      viewport:mobile?{width:390,height:844}:{width:1180,height:820}});
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
    const click=s=>mobile?p.tap(s):p.click(s);
    const point=(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y);
    const here=(home,n)=>p.waitForSelector('#scene[data-home="'+home+'"][data-level="'+n+'"][data-walking=false]');
    const select=home=>click('#homes [data-home="'+home+'"]');
    const level=n=>click('#floors [data-floor="'+n+'"]');
    const controls=async()=>{
      assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1&&document.body.scrollHeight<=innerHeight+1));
      const missed=await p.evaluate(()=>Array.from(document.querySelectorAll('button')).filter(el=>{
        const b=el.getBoundingClientRect();
        if(!b.width||!b.height)return false;
        return !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
      }).map(el=>el.textContent));
      assert.deepEqual(missed,[],p.url()+' inaccessible buttons '+missed);
    };
    await p.goto(url);
    await p.waitForSelector('canvas[data-character=ready]');
    const before=await p.evaluate(()=>JSON.stringify(localStorage));
    for(const home of ['mint','peach','sky']){
      await select(home);await level(1);await here(home,1);await controls();
      await click('#outside');await p.waitForSelector('dialog[open] img');
      assert.ok(await p.evaluate(()=>document.querySelector('dialog img').naturalWidth>0));
      await click('form button');
      await click('#markers .room');await p.waitForSelector('#scene[data-walking=true]');await here(home,1);
      await click('.entry:has-text("二楼")');await here(home,2);await controls();
      await click('.entry:has-text("三楼")');await here(home,3);await controls();
      const door=await p.locator('.entry:has-text("›")').boundingBox();
      await click('#names');
      assert.equal(await p.locator('#markers button').count(),0);
      // Touch the actual arch just below where its label was.
      await point(door.x+door.width*.5,door.y+door.height+12);
      await here(home,4);await controls();
      await click('#names');await click('#enter');
      if(home==='mint')await p.waitForSelector('#enter:has-text("再浇一次")');
      if(home==='peach')await p.waitForSelector('#title:has-text("11:10")');
      if(home==='sky'){
        for(const s of ['北斗七星','土星','月亮']){
          if(s!=='北斗七星')await click('#enter');
          await p.waitForSelector('#title:has-text("'+s+'")');await p.waitForTimeout(470);
        }
      }
      await click('#markers .entry');await here(home,3);
      await click('.entry:has-text("二楼")');await here(home,2);
      await click('.entry:has-text("一楼")');await here(home,1);
      await click('#enter');await here(home,4);await click('#back');await here(home,3);
      await click('#plan');assert.equal(await p.getAttribute('#plan','aria-pressed'),'true');
      await click('#plus');await click('#minus');await click('#reset');
      assert.equal(await p.getAttribute('#plan','aria-pressed'),'false');
      assert.deepEqual(errors,[]);
      console.log(home,'All stairs, 3D doorway, activities, view controls and return trip OK');
    }
    await level(2);await select('mint');await here('mint',2);
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
    assert.deepEqual(errors,[]);
    console.log(mobile?'Touch':'Desktop','Offline, same-floor switching and save isolation OK');
  } finally { await browser.close(); }
})();
