const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const cVariant=process.env.WORLD_VARIANT==='c';
const url = pathToFileURL(path.join(__dirname,'../release',cVariant?'小满 C 版试玩.html':'小满的院子.html')).href;
const key=cVariant?'xiaoman.courtyard.c.v1':'xiaoman.courtyard.v1';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    for(const flat of [false,true].filter(flat=>!process.env.WORLD_MODE||process.env.WORLD_MODE===(flat?'picture':'3d'))){
      const context=await browser.newContext({viewport:flat?{width:390,height:844}:{width:1360,height:900},hasTouch:flat,reducedMotion:'reduce'});
      await context.setOffline(true);
      await context.addInitScript(flat=>{
        if(flat){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...opts){return kind.includes('webgl')?null:get.call(this,kind,...opts);};}
        let factory;
        Object.defineProperty(window,'makeYard',{configurable:true,get(){return factory;},set(value){factory=(...args)=>(window.testScene=value(...args));}});
      },flat);
      const page=await context.newPage(),errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.setDefaultTimeout(20000);
      await page.goto(url);
      assert.equal(await page.locator('#paper').isVisible(),false,'main game should not need a side panel');
      await page.locator('[data-tool="start"]').click();
      if(!flat)await page.locator('#yard[data-character="blender"]').waitFor();
      const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
      const choice=async code=>{
        try{await page.locator('[data-world-action="'+code+'"]').click();}
        catch(error){console.error(await page.evaluate(()=>({motion:{...document.querySelector('#yard').dataset},bubble:document.querySelector('#interact').outerHTML.slice(0,700),guidance:document.querySelector('#world-guide').textContent})),errors);throw error;}
      };
      const close=async()=>{if(await page.locator('#interact').isVisible())await page.locator('[data-world-close]').click();};
      const bubble=id=>page.locator('#interact[data-object="'+id+'"]:visible');
      const hit=async id=>{
        await close();
        if(flat){await page.locator('#pins [data-object="'+id+'"]').click();return;}
        const position=await page.evaluate(id=>{
          const point=window.testScene.project(id),rect=document.querySelector('#yard').getBoundingClientRect();
          return {x:rect.left+point.x*rect.width,y:rect.top+point.y*rect.height};
        },id);
        await page.mouse.click(position.x,position.y);
      };
      await hit('market');await choice('buy:tomatoSeed');
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).bag.tomatoSeed===1,key);
      const assertUnplanted=async()=>{
        const state=await read();
        assert.equal(state.bag.tomatoSeed,1,'the seed packet stays in the basket until all three marks are filled');
        assert.equal(state.plots[0],null,'inspection and partial sowing must leave the plot empty');
      };
      await hit('bed0');
      await bubble('bed0').waitFor();
      assert.equal(await page.locator('#work-meter').isVisible(),false,'visiting empty soil must not start work');
      await assertUnplanted();
      await close();
      await page.locator('[data-tool="bag"]').click();
      await page.locator('[data-tool="hold-tomatoSeed"]').click();
      assert.equal((await read()).held,'tomatoSeed');
      await hit('bed0');
      for(let index=0;index<3;index++){
        const mark=bubble('bed0').locator('[data-sow-mark="'+index+'"]');
        await mark.waitFor();
        await assertUnplanted();
        if(flat)await mark.tap();
        else await mark.click();
        if(index<2)assert.equal(await mark.getAttribute('data-filled'),'true');
      }
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).plots[0]?.kind==='tomato',key);
      const planted=await read();
      assert.equal(planted.bag.tomatoSeed,0);
      assert.equal(planted.held,null);
      const badge=page.locator('[data-plot="0"]');
      assert.ok((await badge.innerText()).includes('4'));
      await hit('bed0');
      await bubble('bed0').waitFor();
      assert.equal(await page.locator('#work-meter').isVisible(),false,'visiting dry soil must not start watering');
      assert.equal((await read()).plots[0].watered,false);
      await hit('can');
      await choice('equip:can');
      const water=async()=>{
        await hit('bed0');
        const hold=bubble('bed0').locator('[data-water-hold]');
        await hold.hover();
        assert.equal((await read()).plots[0].watered,false,'arriving with the can must leave the soil dry');
        await page.mouse.down();
        try{
          await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).plots[0].watered,key);
        }finally{await page.mouse.up();}
      };
      await water();
      await hit('ginger');await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).cats.ginger,key);
      await hit('chair');await bubble('chair').waitFor();if(!flat){
        assert.equal(await page.locator('#yard').getAttribute('data-motion'),'sitting');
        await page.locator('#yard[data-character-motion="SitIdle"]').waitFor();
      }
      await hit('sofa');await bubble('sofa').waitFor();if(!flat){
        assert.equal(await page.locator('#yard').getAttribute('data-motion'),'lying');
        await page.locator('#yard[data-character-motion="LieIdle"]').waitFor();
      }
      await choice('rest');assert.equal((await read()).plots[0].growth,1);
      await page.reload();assert.ok((await badge.innerText()).includes('3'));
      if(!flat&&process.env.SCREENSHOT_DIR){
        fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'world-garden.png')});
      }
      const sleep=async()=>{
        const day=(await read()).day;
        if(!await bubble('bedroom').isVisible())await hit('bedroom');
        await bubble('bedroom').waitFor();
        if(!flat)assert.equal(await page.locator('#yard').getAttribute('data-motion'),'lying');
        assert.equal((await read()).day,day,'visiting the bedroom alone must not advance the day');
        await choice('rest');
        await page.waitForFunction(({key,day})=>JSON.parse(localStorage.getItem(key)).day===day+1,{key,day});
      };
      const feed=async()=>{await hit('coop');await choice('feed');};
      await water();
      await feed();await sleep();await sleep();
      await water();await sleep();
      await hit('bed0');await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).bag.tomato===3,key);
      await hit('coop');await choice('collect');await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).bag.egg>0,key);
      const transfer=async(store,verb,item)=>{
        const before=await read(),change=verb==='deposit'?1:-1;
        await bubble(store).locator('[data-world-action="'+verb+':'+item+':'+store+'"]').click();
        const after=await read();
        assert.equal(after.stores[store][item],before.stores[store][item]+change);
        assert.equal(after.bag[item],before.bag[item]-change);
      };
      await hit('pantry');
      await transfer('pantry','deposit','tomato');
      await transfer('pantry','deposit','tomato');
      await hit('fridge');
      await transfer('fridge','deposit','tomato');
      await transfer('fridge','deposit','egg');
      const stocked=await read();
      assert.equal(stocked.bag.tomato,0);
      assert.equal(stocked.bag.egg,0);
      await page.reload();
      const restored=await read();
      assert.deepEqual(restored.stores,stocked.stores);
      assert.deepEqual(restored.bag,stocked.bag);
      const cook=async kind=>{
        await hit('kitchen');
        await bubble('kitchen').waitFor();
        if(kind==='tomatoEgg'){
          const ingredients=await bubble('kitchen').locator('#world-copy').innerText();
          assert.match(ingredients,/番茄\s*3\s*\/\s*1/);
          assert.match(ingredients,/蛋\s*1\s*\/\s*1/);
        }
        await choice('cook:'+kind);
        for(let step=0;step<3;step++){
          await choice('prep');
          await page.waitForFunction(({key,step})=>{
            const state=JSON.parse(localStorage.getItem(key));return step===2?!state.cooking:state.cooking?.step===step+1;
          },{key,step});
        }
        await page.locator('[data-tool="nextchapter"]').click();
      };
      await cook('tomatoEgg');
      const supper=await read();
      assert.equal(supper.stores.pantry.tomato,1);
      assert.equal(supper.stores.fridge.tomato,1);
      assert.equal(supper.stores.fridge.egg,0);
      await hit('fridge');await transfer('fridge','withdraw','tomato');
      await hit('pantry');await transfer('pantry','withdraw','tomato');
      await hit('market');await choice('sell:tomato');await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).sold===1,key);await choice('mode:main');
      await choice('buy:wing');await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).bag.wing===1,key);
      await cook('colaWing');await hit('table');await choice('table');
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).table,key);
      await hit('market');await choice('mode:sell');await choice('sell:tomato');await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).sold===2,key);await choice('mode:main');
      await choice('buy:chicken');await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).bag.chicken===1,key);
      await cook('saltChicken');
      const ending=await read();
      assert.equal(ending.finished,true);
      assert.deepEqual(ending.meals,{tomatoEgg:1,colaWing:1,saltChicken:1});
      assert.deepEqual(errors,[]);
      console.log('PASS '+(flat?'mobile picture':'3D mesh')+': manual sow and water, crop ETA, pet / sit / lie, bedroom rest, storage across reload, all three suppers to ending.');
      await context.close();
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
