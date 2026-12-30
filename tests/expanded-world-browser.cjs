// Exercise the self-contained release offline with a real WebGL canvas, then with the touch picture fallback.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const townControls = require('./town-controls.cjs');
const root = path.resolve(__dirname, '..');
const url=process.env.TOWN_URL||pathToFileURL(path.join(root, 'release/小满的生活小镇.html')).href;
const key = 'xiaoman.courtyard.2d.v1';

async function play(browser, picture) {
  const context = await browser.newContext({
    viewport: picture ? {width:390,height:844} : {width:1440,height:940},
    offline:!process.env.TOWN_URL, hasTouch:picture, reducedMotion:picture?'reduce':'no-preference'
  });
  const page = await context.newPage();
  const click = townControls(page,picture);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(30000);
  const townClock=await require('./town-clock.cjs')(page);
  await page.addInitScript(picture=>{
    if(picture){
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.includes('webgl') ? null : get.call(this,type,...args);
      };
    }else{
      let factory;
      Object.defineProperty(window,'makeYard',{get:()=>factory,set:create=>{
        factory=(...args)=>(window.testScene=create(...args));
      }});
    }
  },picture);
  const tool=name=>page.locator('[data-tool="'+name+'"]');
  const act=code=>page.locator('#interact [data-world-action="'+code+'"]').click();
  const object=code=>page.locator('#interact [data-v-action="'+code+'"]');
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  async function visit(id,physical=false){
    const panel=page.locator('#interact');
    if(await panel.isVisible()) await page.locator('[data-world-close]').click();
    if(physical){
      const pt=await page.evaluate(id=>{
        const p=testScene.project(id),r=document.querySelector('#yard').getBoundingClientRect();
        return {x:r.x+p.x*r.width,y:r.y+p.y*r.height};
      },id);
      await page.mouse.click(pt.x,pt.y);
    }else{
      await tool('locations').click();
      await tool('walk-'+id).click();
    }
    if(['bath','study','toys','hopscotch','ball','ginger','tux','chair','sofa'].includes(id)){
      if(!picture)await page.locator('#yard[data-target="'+id+'"]:not([data-motion="walking"])').waitFor();
      assert.equal(await panel.isVisible(),false);
    }else await page.locator('#interact[data-object="'+id+'"]:visible').waitFor();
  }
  const shot=async label=>{
    if(process.env.SCREENSHOT_DIR)await (picture?page:page.locator('#stage')).screenshot({path:path.join(process.env.SCREENSHOT_DIR,label+'.png')});
  };
  try{
    await page.goto(url);
    await tool('start').click();
    if(!picture)await page.locator('[data-pace=run]').click();
    if(picture){
      await page.locator('#picture:visible').waitFor();
      for(const id of ['hopscotch','ball']){
        const pin=page.locator('#pins [data-object="'+id+'"]');
        await pin.tap();
        assert.equal(await page.locator('#interact').isVisible(),false);
        assert.ok((await page.locator('.picture-action').textContent()).trim());
      }
      // Prepare provisions at the stove before spending three days farming.
      await visit('kitchen');await tool('boilWater').tap();
      const waterStep=id=>page.locator('[data-water-step="'+id+'"]').tap();
      const drink=async()=>{
        await waterStep('pour');await waterStep('drink');
        await page.locator('#book [data-tool=close]').tap();
      };
      for(const step of ['fillKettle','boil','fillFlask'])await waterStep(step);
      await drink();
      const breakfast=async()=>{
        await visit('kitchen');await act('meal:plainRice');await object('cook:plainRice').tap();
        for(let i=0;i<3;i++){if(i===2)await townClock.cooked();await object('take').tap();await object('use').tap();}
        await visit('table');
        if(await object('clean').isVisible())await object('clean').tap();
        await object('taste:plainRice:2').tap();
      };
      await breakfast();
      await visit('market');
      await object('add:radishSeed').tap();await object('checkout').tap();
      assert.equal((await read()).coins,7);
      await tool('bag').click();await tool('hold-radishSeed').click();
      await visit('bed5');
      for(let i=0;i<3;i++)await page.locator('[data-sow-mark="'+i+'"]').tap();
      assert.equal((await read()).plots[5].kind,'radish');
      await visit('can');await act('equip:can');
      for(let day=0;day<2;day++){
        await visit('bed5');
        const water=page.locator('[data-water-hold]');
        await water.focus();await page.keyboard.down('Space');
        try{await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).plots[5].watered,key);}
        finally{await page.keyboard.up('Space');}
        await visit('bedroom');await townClock.tomorrow();
      }
      await page.locator('[data-need=water]').tap();await drink();
      await visit('bed5');
      await object('pick:0').tap();
      assert.equal((await read()).bag.radish,0);
      await shot('garden-harvest-touch');
      await object('pick:1').tap();await object('pick:2').tap();
      assert.equal((await read()).bag.radish,3);
      assert.equal((await read()).plots[5],null);
      // The third day starts with an empty table. Cook again before opening the stall.
      await breakfast();
      await visit('fridge');await act('deposit:radish:fridge');
      assert.equal((await read()).stores.fridge.radish,1);
      await visit('market');await act('mode:sell');await object('sell:radish').tap();
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).sold===1,key);
      console.log('Touch picture mode: bought seed, sowed bed six, watered twice, harvested individually, stored and sold.');
      // Follow all three suppers using the same save, with only food the child bought or tended.
      const cook=async kind=>{
        await visit('kitchen');await object('cook:'+kind).tap();
        for(let i=0;i<3;i++){if(i===2)await townClock.cooked();await object('take').tap();await object('use').tap();}
        await act('walk:table');
        await page.locator('#interact[data-object="table"]:visible').waitFor();
        if(await object('clean').isVisible())await object('clean').tap();
        if(await object('taste:'+kind+':1').isEnabled())await object('taste:'+kind+':1').tap();
        assert.equal((await read()).meals[kind],1);
      };
      const mapStall=page.locator('#pins [data-object="produce"]');
      await page.locator('[data-world-close]').click();
      await mapStall.tap();
      await page.locator('#interact[data-object="produce"]:visible').waitFor();
      await object('add:tomato').tap();await object('checkout').tap();
      await visit('poultry');await object('add:egg').tap();await object('add:wing').tap();
      await object('checkout').tap();
      await cook('tomatoEgg');await cook('colaWing');
      await visit('fridge');await act('withdraw:radish:fridge');
      await visit('coop');await act('feed');await visit('bedroom');await townClock.tomorrow();
      await visit('coop');await act('collect');
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).bag.egg>0,key);
      await visit('market');await act('mode:sell');
      for(const item of ['radish','radish','egg']){
        const before=(await read()).sold;
        await object('sell:'+item).tap();
        await page.waitForFunction(({key,before})=>JSON.parse(localStorage.getItem(key)).sold>before,{key,before});
      }
      await visit('poultry');await object('add:chicken').tap();await object('checkout').tap();
      await visit('table');await act('table');
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).table,key);
      await cook('saltChicken');assert.equal((await read()).finished,true);
      console.log('Touch picture mode: all three chapters reached the supper table using that same save.');
    }else{
      await page.locator('#yard[data-character="blender"]').waitFor();
      const table=()=>page.evaluate(()=>testScene.project('table'));
      await tool('resetView').click();
      const initial=await table(),stage=await page.locator('#yard').boundingBox();
      const foot=await page.locator('#yard').getAttribute('data-position');
      await page.mouse.move(stage.x+stage.width*.55,stage.y+stage.height*.40);
      await page.mouse.down();await page.mouse.move(stage.x+stage.width*.66,stage.y+stage.height*.46,{steps:6});await page.mouse.up();
      assert.notDeepEqual(await table(),initial);
      assert.equal(await page.locator('#yard').getAttribute('data-position'),foot);
      await tool('zoomIn').click();await tool('resetView').click();
      assert.deepEqual(await table(),initial);
      await shot('expanded-courtyard');
      await visit('produce',true);
      await object('add:tomato').click();await object('add:tomato').click();
      await object('remove:tomato').click();assert.equal((await read()).coins,8);
      await object('add:lemon').click();
      await shot('market-basket');
      await object('remove:lemon').click();
      await object('checkout').click();assert.equal((await read()).bag.tomato,1);
      await visit('poultry',true);await object('add:egg').click();await object('checkout').click();
      assert.equal((await read()).coins,3);
      // The facade intercepts picking until Xiaoman enters the house.
      await page.locator('#districts [data-area=home]').click();
      await page.waitForTimeout(540);
      await visit('kitchen',true);await object('cook:tomatoEgg').click();
      await object('take').click();await shot('kitchen-counter');await click(object('use'));
      assert.equal((await read()).cooking.step,1);
      await page.reload();await page.locator('#districts [data-area=home]').click();await page.waitForTimeout(540);
      await visit('kitchen',true);
      for(let i=0;i<2;i++){if(i===1)await townClock.cooked();await object('take').click();await click(object('use'));}
      await act('walk:table');await click(object('taste:tomatoEgg:1'));assert.equal((await read()).life.portions.tomatoEgg,1);
      await tool('resetView').click();
      await visit('produce',true);await object('add:eggplant').click();await object('checkout').click();
      await visit('pantry');await act('deposit:eggplant:pantry');assert.equal((await read()).stores.pantry.eggplant,1);
      await page.locator('[data-world-close]').click();
      for(const id of ['bath','study','toys','hopscotch','ball']){
        // Frame the correct side of the closed villa before mesh picking.
        // Moving the camera alone does not activate the object.
        await page.evaluate(id=>testScene.goDistrict(id),id);
        await page.waitForTimeout(340);
        await visit(id,true);
        await page.locator('#yard[data-pose="'+id+'"]').waitFor();
        assert.equal(await page.locator('#nearby').isVisible(),false);
      }
      if(await page.locator('#interact').isVisible())await page.locator('[data-world-close]').click();
      await tool('resetView').click();
      await page.locator('#districts [data-area=home]').click();
      const ginger=await page.evaluate(()=>testScene.project('ginger'));
      await page.waitForFunction(prior=>{
        const at=testScene.project('ginger');return Math.hypot(at.x-prior.x,at.y-prior.y)>.012;
      },ginger);
      await visit('ginger');assert.equal((await read()).cats.ginger,true);
      console.log('Desktop: continuous camera, physical stalls, pay once, recipe reload/serve, five areas played.');
    }
    assert.deepEqual(errors,[]);
  }catch(error){
    console.error(picture?'picture':'world',page.url(),await page.locator('#world-guide').textContent().catch(()=>''),await page.locator('#interact').innerText().catch(()=>''),errors);
    throw error;
  }finally{await context.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  try{
    const modes=process.env.WORLD_MODE==='picture'?[true]:process.env.WORLD_MODE==='3d'?[false]:[false,true];
    const runs=await Promise.allSettled(modes.map(flat=>play(browser,flat)));
    for(const run of runs)if(run.status==='rejected')throw run.reason;
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
