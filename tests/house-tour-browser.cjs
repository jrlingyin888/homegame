// The actual game handles the gallery deep links and renders the tour.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const mobile=process.env.TOUCH_TOWN==='1',key='xiaoman.courtyard.2d.v1';
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  try{
    const p=await browser.newPage({offline:!process.env.TOWN_URL,isMobile:mobile,hasTouch:mobile,
      viewport:mobile?{width:390,height:844}:{width:1180,height:800}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const click=s=>mobile?p.tap(s):p.click(s);
    const press=id=>click('[data-tour="'+id+'"]');
    const house=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).life.estate,key);
    const tour=p.locator('#house-tour');
    const shot=async id=>{
      if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
        'tour-'+(mobile?'mobile-':'')+id+'.png')});
    };
    await p.goto(url+'#tour-peach-1',{timeout:60000});
    await p.waitForSelector('#house-tour[open][data-style=peach][data-level="1"] #yard');
    const initial=await house();
    for(const style of ['mint','peach','sky']){
      await press(style);
      for(const n of [0,1,2,3]){
        await press('level'+n);
        assert.equal(await tour.getAttribute('data-style'),style);
        assert.equal(await tour.getAttribute('data-level'),String(n));
        if(n){
          const pin=tour.locator('.tour-pins button').first();
          await pin.waitFor({state:'visible'});
          const name=await pin.textContent();
          await press('spot0');
          assert.equal(await tour.getAttribute('data-room'),name);
          await press('reset');
        }
        assert.equal(await tour.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight),true);
      }
    }
    await press('look');await press('plus');await press('minus');await press('pins');
    assert.equal(await p.locator('.tour-pins').isVisible(),false);
    await press('reset');await shot('loft');
    await p.evaluate(key=>{
      const s=JSON.parse(localStorage.getItem(key));s.coins=160;localStorage.setItem(key,JSON.stringify(s));
    },key);
    await press('enter');
    await click('[data-hh="buy:sky"]');
    await click('#stage [data-level="3"]');
    await p.waitForSelector('#stage #yard[data-floor="3"]');
    assert.equal((await house()).house,'sky');
    assert.equal(await p.locator('dialog[open]').count(),0);
    await click('#routes [data-tool=tour]');
    const before=await house();
    await press('mint');await press('level1');await shot('first');
    await press('close');assert.deepEqual(await house(),before);
    assert.equal(await p.getAttribute('#stage #yard','data-floor'),'3');
    await click('#routes [data-tool=villa]');
    await click('#routes [data-tool=tour]');
    assert.equal(await tour.getAttribute('data-level'),'0');
    assert.equal(await tour.getAttribute('data-style'),'sky');
    await press('level2');await press('spot1');await press('enter');
    await p.waitForSelector('#stage #yard[data-floor="2"]');
    await click('#routes [data-tool=furnish]');
    await p.waitForSelector('#room-editor[open][data-room="2"]');
    await click('[data-arrange=cancel]');
    assert.deepEqual((await house()).layout,initial?.layout||{});
    assert.deepEqual(errors,[]);
    console.log(mobile?'Touch':'Desktop','all styles and storeys, close without saving, direct entry and editor passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
