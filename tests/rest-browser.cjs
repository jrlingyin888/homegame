// Exercise the real status bar, school nurse and home bed on the full release.
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const game=require('../rules.js');
const key='xiaoman.courtyard.2d.v1',touch=process.env.TOUCH_TOWN==='1';
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
    hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
  const errors=[];
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>errors.push(e.message));
  const first=game.firstMorning();
  Object.assign(first.life,{minute:735,energy:0,full:95,water:95});
  delete first.life.napped;
  await p.addInitScript(({first,key,touch})=>{
    if(localStorage.getItem(key))return;
    localStorage.setItem(key,JSON.stringify(first));
    if(touch)localStorage.setItem(key+'.prefs',JSON.stringify({picture:true}));
  },{first,key,touch});
  const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const click=sel=>touch?p.locator(sel).first().tap():p.locator(sel).first().click();
  const energy='[data-need=energy]';
  const label=()=>p.locator(energy+' b').textContent();
  const panel=id=>p.waitForSelector('#interact[data-object="'+id+'"]:visible');
  const shot=async id=>{
    if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
      'rest-'+(touch?'mobile':'desktop')+'-'+id+'.jpg')});
  };
  const bedtime=()=>p.evaluate(key=>{
    let s=JSON.parse(localStorage.getItem(key));
    while(s.life.minute<1230){
      const result=YardRules.act(s,'clock');
      if(!result.ok)throw Error(result.message);
      s=result.state;
    }
    localStorage.setItem(key,JSON.stringify(s));
    window.dispatchEvent(new StorageEvent('storage',{key}));
  },key);
  try{
    await p.goto(url,{timeout:90000});await click('[data-tool=start]');
    assert.equal(await p.locator('dialog[open]').count(),0);
    assert.equal(await label(),'午休');
    if(!touch){
      await p.waitForSelector('#yard[data-character=blender]');
      await click('#town-studio');
      await p.frameLocator('#school-frame').locator('#a-town').click();
      await p.locator('#school-frame').waitFor({state:'detached'});
      await click('#districts [data-tool=park]');
      await click('#park [data-pk=board]');await p.waitForSelector('#park[data-ride=wheel]');
      await click('#park [data-pk=leave]');await click('#park [data-pk=exit]');
      await p.waitForSelector('#stage #yard');
    }
    await click('[data-area=school]');await panel('school');
    if(!touch){
      await click('[data-lesson=chinese]');await p.waitForSelector('#lesson[open] #yard');
      await click('[data-lesson-exit]');await p.waitForSelector('#stage #yard');
    }
    assert.equal(await p.locator('dialog[open]').count(),0);
    await click(energy);await panel('nurse');
    const nap='#interact [data-world-action=pause]';
    assert.match(await p.locator(nap).textContent(),/午休/);
    await shot('nurse');
    const before=await read();
    await click(nap);
    const after=await read();
    assert.equal(after.day,before.day);
    assert.ok(after.life.minute-before.life.minute>=30&&after.life.minute-before.life.minute<=35);
    assert.ok(after.life.napped&&after.life.energy>before.life.energy);
    assert.equal(await label(),'精神');
    await p.reload({timeout:90000});
    assert.equal(await label(),'精神');
    await click('[data-area=school]');await panel('school');
    await bedtime();
    assert.equal(await label(),'睡觉');
    assert.equal(await p.locator('dialog[open]').count(),0);
    await click(energy);await panel('bedroom');
    assert.equal(await p.locator(nap).count(),0);
    assert.equal((await read()).day,1);
    await shot('bedroom');
    await click('#interact [data-world-action=rest]');
    const morning=await read();
    assert.deepEqual([morning.day,morning.life.minute,morning.life.energy,morning.life.napped],[2,450,96,false]);
    assert.equal(await label(),'精神');
    assert.deepEqual(errors,[]);
    console.log(touch?'Touch':'Desktop','optional school nap, reload, bedtime from campus and next morning OK');
  }catch(e){await shot('failure');throw e}
  finally{await p.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
