const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const g=require('../rules.js');
const controls=require('./town-controls.cjs');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const errors=[];
  async function check(empty,flat){
    const p=await browser.newPage({viewport:flat?{width:375,height:812}:{width:1180,height:790},hasTouch:flat,isMobile:flat,offline:!process.env.TOWN_URL});
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(20000);
    const townClock=await require('./town-clock.cjs')(p);
    const s=g.fresh();
    s.coins=0;
    Object.assign(s.life,{full:0,water:0,fruit:0,clean:35});
    if(!empty){
      Object.assign(s.stores.fridge,{egg:1,apple:1});
      Object.assign(s.stores.pantry,{apple:1,carrot:1});
      Object.assign(s.bag,{lemon:1,wool:1});
    }
    await p.addInitScript(({key,s,flat})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s));
      if(flat)localStorage.setItem(key+'.prefs',JSON.stringify({picture:true}));
    },{key,s,flat});
    const click=controls(p,flat);
    const see=selector=>p.waitForSelector(selector+':visible');
    const shot=async label=>{if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'food-'+(flat?'mobile-':'desk-')+label+'.jpg')});};
    const panel=id=>see('#interact[data-object="'+id+'"]');
    const visit=async id=>{await click('#routes [data-visit="'+id+'"]');await panel(id);};
    const act=id=>click('[data-world-action="'+id+'"]');
    const pick=id=>click('[data-v-action="'+id+'"]');
    const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const cook=async kind=>{
      await panel('kitchen');await pick('cook:'+kind);
      for(let i=0;i<3;i++){if(i===2)await townClock.cooked();await pick('take');await pick('use');}
      assert.equal((await read()).life.portions[kind],2);
      await act('walk:table');await panel('table');
    };
    try{
      await p.goto(url,{timeout:60000});
      await click('[data-tool=start]');
      if(!flat){await see('#yard[data-character=blender]');await click('[data-pace=run]');}
      if(empty){
        await click('[data-need=full]');await panel('kitchen');await shot('rice');
        await act('meal:plainRice');await see('[data-v-action="cook:plainRice"]');
        await click('[data-area=market]');await visit('fair');await act('mode:sell');
        await shot('empty-stall');await act('prepare:plainRice');await cook('plainRice');
        await pick('clean');await pick('taste:plainRice:2');
        const state=await read();
        assert.equal(state.coins,0);assert.ok(state.life.full>=50);
      }else{
        await click('[data-area=market]');await visit('fair');
        await act('mode:sell');await pick('sell:wool');
        await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).coins===4,key);
        await click('[data-area=home]');await visit('fridge');
        await act('wash');await shot('fridge');
        assert.equal(await p.locator('.store-row').count(),3);
        await act('eat:apple:fridge');
        const eaten=await read();
        assert.ok(eaten.life.full>=18);
        assert.equal(eaten.stores.fridge.apple,0);assert.equal(eaten.stores.pantry.apple,1);
        await act('prepare:omelette');await cook('omelette');
        await click('[data-lunch-action="packMeal:omelette"]');
        await pick('taste:omelette:1');
        await click('[data-tool=bag]');await shot('bag');
        await click('[data-tool=snack-lemon]');
        assert.equal((await read()).bag.lemon,0);
        await visit('pantry');await act('prepare:carrotSlices');await cook('carrotSlices');
        await shot('table');await pick('taste:apple:1');
        await p.reload();await see('#needs');
        const saved=await read();
        assert.deepEqual(saved.life.lunchBox,['omelette']);assert.equal(saved.life.portions.carrotSlices,2);
        assert.equal(saved.stores.pantry.apple,0);assert.equal(saved.stores.pantry.carrot,0);
        assert.equal(saved.stores.fridge.egg,0);assert.equal(saved.coins,4);
      }
      assert.deepEqual(errors,[]);
      console.log(flat?'touch':'3D',empty?'empty':'stocked','OK');
    }catch(e){await shot('error');console.error(errors);throw e;}
    finally{await p.close();}
  }
  try{await check(true,true);await check(false,true);await check(false,false);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
