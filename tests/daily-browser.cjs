// Every life activity is entered from the actual menu. State is only read.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1';
// Keep the fast touch run by default. TOUCH_TOWN=0 exercises the WebGL town.
const touch=process.env.TOUCH_TOWN!=='0';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const p=await browser.newPage({viewport:touch?{width:360,height:820}:{width:1360,height:840},
    hasTouch:touch,reducedMotion:'reduce',offline:!process.env.TOWN_URL});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(touch)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(id,...args){return id.includes('webgl')?null:get.call(this,id,...args)};
  });
  p.setDefaultTimeout(touch?12000:30000);
  const tap=sel=>{const button=p.locator(sel).first();return touch?button.tap():button.click();};
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await p.addLocatorHandler(p.locator('#care[open]'),async dialog=>{
    while(await dialog.isVisible())await tap('#care-actions button');
  });
  const menu=()=>tap('#districts [data-tool="journeys"]');
  async function run(id,...seq){
    await menu();
    await tap('#book [data-tool="startStory-'+id+'"]');
    await p.locator('#interact [data-story="'+id+'"]').waitFor();
    if(id==='post'){
      const pins=p.locator('#interact .delivery-map button:enabled');
      assert.equal(await pins.count(),3);
      // A press must not replace a pin's centring transform and shift
      // the target out from under the pointer before the click is sent.
      const pin=pins.last();
      await pin.scrollIntoViewIfNeeded();
      const r=await pin.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
      await p.mouse.move(x,y);await p.mouse.down();
      assert.ok(await pin.evaluate((el,[x,y])=>el.contains(document.elementFromPoint(x,y)),[x,y]));
      await p.mouse.move(0,0);await p.mouse.up();
    }
    for(const n of seq){
      if(n==='water')await tap('#interact [data-world-action="petcare"]');
      else if(n==='resume'){
        await p.waitForSelector('#interact .delivery-map button:disabled');
        await p.reload();await menu();await tap('#book [data-tool="startStory-post"]');
        await p.waitForSelector('#interact .delivery-map button:disabled');
        assert.equal(await p.locator('#interact .delivery-map button:enabled').count(),2);
        assert.equal((await read()).journal.daily.firstStop,3);
      }
      else if(n==='go')await tap('#interact [data-tool="startStory-'+id+'"]');
      else await tap('#interact [data-v-action="story:'+id+':'+n+'"]');
    }
    assert.ok(await p.evaluate(id=>window.YardRules.journeys.card(JSON.parse(localStorage.getItem('xiaoman.courtyard.2d.v1')),id).done,id),id);
    await tap('[data-world-close]');
    console.log('Played',id);
  }
  try{
    await p.goto(url);await tap('[data-tool="start"]');
    if(!touch){await tap('button[data-pace=run]');await p.locator('#yard[data-character=blender]').waitFor();}
    // Prepare breakfast before the twelve activities consume the morning.
    await tap('[data-visit=kitchen]');
    await tap('#interact [data-world-action="meal:plainRice"]');
    const pick=action=>tap('#interact [data-v-action="'+action+'"]');
    await pick('cook:plainRice');
    for(let i=0;i<3;i++){await pick('take');await pick('use');}
    await tap('#interact [data-world-action="walk:table"]');
    await pick('taste:plainRice:1');
    assert.equal((await read()).life.portions.plainRice,1);
    await tap('[data-world-close]');
    await run('shoes',1);
    await run('pack',1,2,3,'go',5,6);
    await run('savings',1,1,1,4);
    await run('bedtime',1,2,3,4);
    await run('visit',1,3);
    await run('potluck',4,2,3);
    await run('dog','water',1,2,4);
    await run('party',1,2,4);
    await run('kite',3,2,4);
    await run('swap',1,'go',3,'go',4);
    await run('post',3,'resume',5,'go',7,'go',8,'go',9);
    await run('movie',1,2,4);
    const before=await read();assert.equal(before.coins,5);
    await p.reload();await menu();
    assert.deepEqual((await read()).journal,before.journal);
    assert.equal(await p.locator('.day-idea small').filter({hasText:'✓'}).count(),12);
    assert.deepEqual(errors,[]);
    console.log('All twelve completed and restored.',touch?'touch':'desktop');
  }catch(e){console.error(await p.locator('body').innerText().then(t=>t.slice(-900)),errors);throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
