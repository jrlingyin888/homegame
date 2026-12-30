// Full offline town run. Game actions are sent exclusively through the shipped controls.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const townControls=require('./town-controls.cjs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const mobile=process.env.TOUCH_TOWN==='1';
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1180,height:820},hasTouch:mobile,offline:!process.env.TOWN_URL});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  p.on('console',msg=>{if(!mobile && msg.text().includes('场景载入失败'))console.log(msg.text().slice(0,450));});
  p.setDefaultTimeout(30000);
  const townClock=await require('./town-clock.cjs')(p);
  await p.addInitScript(flat=>{
    if(flat){
      const prev=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(k,...args){return k.includes('webgl')?null:prev.call(this,k,...args);};
    }else{
      let factory;
      Object.defineProperty(window,'makeYard',{get:()=>factory,set:create=>{factory=(...args)=>(window.testScene=create(...args));}});
    }
  },mobile);
  const click=townControls(p,mobile);
  const tool=id=>click('[data-tool="'+id+'"]');
  const act=id=>click('#interact [data-world-action="'+id+'"]');
  const pick=id=>click('#interact [data-v-action="'+id+'"]');
  const area=id=>click('button[data-area="'+id+'"]');
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const waterStep=id=>click('#book [data-water-step="'+id+'"]');
  const closeBook=()=>click('#book [data-tool=close]');
  const cleanHands=async()=>{
    assert.ok((await read()).life.clean<=60,'farm work should leave dirty hands');
    await pick('clean');
    assert.ok((await read()).life.clean>60);
  };
  const panel=id=>p.waitForSelector('#interact[data-object="'+id+'"]:visible');
  const close=()=>click('#interact [data-world-close]');
  const visit=async id=>{
    await click('[data-visit="'+id+'"]');await panel(id);
  };
  const physical=async id=>{
    if(mobile)return visit(id);
    const pt=await p.evaluate(id=>{
      const at=testScene.project(id),r=document.querySelector('#yard').getBoundingClientRect();
      return at&&[r.x+r.width*at.x,r.y+r.height*at.y];
    },id);
    assert.ok(pt,id+' should be visible');
    await p.mouse.click(...pt);
    await panel(id);
  };
  const photo=async name=>{
    if(process.env.SCREENSHOT_DIR){
      await p.waitForTimeout(360);
      await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,name+'.jpg'),quality:94});
    }
  };
  try{
    await p.goto(url);await tool('start');
    if(!mobile)await click('button[data-pace=run]');
    if(!mobile)await p.waitForSelector('#yard[data-character="blender"]');
    await photo('town-home');
    assert.equal((await read()).plots[8].growth,4);
    await physical('table');
    assert.equal(await p.locator('#interact [data-v-action="taste:porridge:1"]').count(),0);
    await close();await visit('kitchen');
    await click('#interact [data-tool=boilWater]');
    for(const id of ['fillKettle','boil','fillFlask','pour','drink'])await waterStep(id);
    await closeBook();
    assert.equal((await read()).life.flask,3);
    assert.equal((await read()).life.glasses,1);
    await area('home');await visit('kitchen');
    await act('meal:plainRice');await pick('cook:plainRice');
    for(let i=0;i<3;i++){if(i===2)await townClock.cooked();await pick('take');await pick('use');}
    await act('walk:table');await panel('table');
    assert.equal((await read()).life.portions.plainRice,2);
    if((await read()).life.clean<=60)await pick('clean');
    await pick('taste:plainRice:1');
    assert.equal((await read()).life.eaten,1);
    assert.equal((await read()).life.portions.plainRice,1);
    // One serving is enough. A player can still choose to finish the other one.
    await pick('taste:plainRice:1');
    assert.equal((await read()).life.portions.plainRice,0);
    await close();await area('yard');await physical('orchard');
    await pick('pluck');await pick('pluck');
    assert.equal((await read()).bag.apple,2);
    await close();await area('market');await photo('town-market');
    await physical('fair');await pick('pack:apple');await pick('pack:apple');await pick('trade');
    await pick('change:6');assert.equal((await read()).coins,8);
    await photo('town-change');
    await pick('change:7');assert.equal((await read()).coins,11);assert.equal((await read()).bag.apple,0);
    console.log('Breakfast, orchard, packing and giving change OK.');
    await close();await visit('bakery');await pick('add:bread');await pick('checkout');
    assert.equal((await read()).bag.bread,1);
    await close();await area('street');await photo('town-street');
    await visit('postman');await act('letter');await act('walk:neighbor');await panel('neighbor');await act('give');
    assert.equal((await read()).life.letter,'sent');
    await close();await visit('puppy');await act('petcare');assert.ok((await read()).life.helped);
    console.log('Bread purchase, letter to neighbor and puppy OK.');
    await close();await area('home');
    await click('[data-level="2"]');
    if(!mobile){await photo('town-upstairs');await physical('piano');}
    for(const n of [0,0,4,4,5,5,4])await pick('note:'+n);
    assert.ok((await read()).life.music);
    await close();await click('[data-level="3"]');
    if(!mobile){await photo('town-attic');await physical('telescope');}
    await close();await area('coop');await photo('town-pasture');await physical('pasture');
    await act('foster:sheep');await act('care:sheep');assert.equal((await read()).farm.sheep.cared,true);
    await close();await area('fields');await photo('town-fields');
    await click('[data-need=water]');await waterStep('pour');await waterStep('drink');await closeBook();
    assert.equal((await read()).life.flask,2);
    assert.equal((await read()).life.glasses,2);
    await visit('market');await pick('add:carrotSeed');await pick('checkout');
    await act('plant-route:carrotSeed');await panel('bed0');
    for(let i=0;i<3;i++)await click('[data-sow-mark="'+i+'"]');
    await act('compost::0');await photo('town-farm');
    assert.equal((await read()).plots[0].composted,true);
    await townClock.minutes(4*60); // Lunch follows breakfast at home.
    await close();await area('home');await visit('table');await cleanHands();await pick('taste:bread:1');
    assert.equal((await read()).bag.bread,0);
    await close();await area('street');await visit('child');await act('invite');await act('walk:ball');
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).life.played,key);
    assert.equal(await p.locator('#interact').isVisible(),false);await photo('town-friends');
    await area('home');if(!mobile)await tool('resetView');
    if(!mobile)await photo('town-panorama');
    await p.reload();await p.waitForSelector('[data-tool="bag"]');
    const end=await read();assert.ok(end.life.order&&end.life.music&&end.life.helped);
    assert.ok(end.plots[0].composted);assert.deepEqual(errors,[]);
    console.log('Both floors, music, pasture, carrot sowing, compost, wash, eat and reload OK.');
    await townClock.minutes(6*60); // Evening harvest and dinner.
    await area('fields');await visit('bed8');
    for(const n of [0,1,2])await pick('pick:'+n);
    assert.equal((await read()).bag.tomato,3);
    await close();await visit('coop');await act('collect');
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).bag.egg===1,key);
    await close();await area('home');await visit('kitchen');await pick('cook:tomatoEgg');
    for(let i=0;i<3;i++){if(i===2)await townClock.cooked();await pick('take');await pick('use');}
    await act('walk:table');await panel('table');
    await cleanHands();await photo('town-supper');
    const before=await read();await pick('taste:tomatoEgg:1');
    const after=await read();assert.equal(after.life.portions.tomatoEgg,1);
    assert.ok(after.life.full>before.life.full);assert.equal(after.bag.tomato,2);assert.equal(after.bag.egg,0);
    await p.reload();await p.waitForSelector('[data-tool="bag"]');
    const restored=await read();
    assert.equal(restored.life.portions.tomatoEgg,1);
    assert.deepEqual(restored.plots,after.plots);assert.equal(restored.coins,after.coins);
    assert.deepEqual(errors,[]);
    console.log('Demonstration garden to egg collection, cooking, hand washing, tasting and portion count OK.');
  }catch(e){
    console.error((await p.locator('#world-guide').textContent()),await p.locator('#interact').innerText(),await p.evaluate(()=>({...document.querySelector('#yard').dataset})));
    await photo('town-failure');throw e;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
