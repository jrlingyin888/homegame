const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const root=path.join(__dirname,'..');
const artifact=process.env.SCREENSHOT_DIR;
const url=pathToFileURL(path.join(root,'release','小满的院子.html')).href;
const key='xiaoman.courtyard.v1';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files']});
  try{
    for(const mode of ['3D','mobile-no-webgl']){
      const mobile=mode!=='3D';
      const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1360,height:900},isMobile:mobile,hasTouch:mobile});
      if(mobile)await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /^webgl|^experimental-webgl/.test(kind)?null:original.call(this,kind,...args);};});
      const page=await context.newPage(), errors=[],external=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
      page.setDefaultTimeout(18000);
      await context.setOffline(true);
      await page.goto(url);
      async function click(selector){await page.locator(selector).first().click();}
      const act=code=>click('[data-act="'+code+'"]');
      const go=dest=>click('#places [data-go="'+dest+'"]');
      const tool=code=>click('[data-tool="'+code+'"]');
      const state=()=>page.evaluate(name=>JSON.parse(localStorage.getItem(name)),key);
      await tool('start');
      await tool('assist');
      assert.equal(await page.locator('#yard').isVisible(),!mobile);
      if(!mobile){
        const second=await context.newPage();
        await second.goto(url);
        await go('market');await act('buy:radishSeed');
        await second.locator('[data-act="rest"]').click();
        await page.reload();
        assert.equal((await state()).bag.radishSeed,1,'another tab must not overwrite the seed purchase');
        await second.close();
        await page.locator('#places [data-go="market"]').focus();await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(()=>document.activeElement.tagName),'H2');
        await page.locator('[data-act="buy:radishSeed"]').focus();await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'buy:radishSeed');
        await tool('settings');await act('restartAsk');await tool('restart');await tool('start');
      }
      if(!mobile){
        await tool('right');await page.waitForTimeout(450);await tool('left');await page.waitForTimeout(650);
        await tool('view');assert.ok(await page.locator('#picture').isVisible());await click('#pins [data-go="garden"]');await tool('view');await go('home');
        if(artifact){fs.mkdirSync(artifact,{recursive:true});await page.screenshot({path:path.join(artifact,'courtyard.png')});}
      }
      await go('cats');await act('greet:ginger');await act('greet:tux');
      await go('market');await act('buy:tomatoSeed');await tool('bag');await tool('hold-tomatoSeed');await go('garden');await act('sow:tomato:0');await go('can');await act('equip:can');await go('garden');await act('water::0');
      await go('coop');await act('feed');await act('rest');await act('collect');
      await page.reload();
      assert.equal((await state()).bag.egg,1);
      assert.equal((await state()).plots[0].growth,1);
      assert.equal(await page.locator('#welcome').isVisible(),false);
      await go('garden');await act('water::0');await act('rest');await act('rest');await act('water::0');await act('rest');await act('harvest::0');
      await go('kitchen');await act('cook:tomatoEgg');await act('prep');await page.reload();await go('kitchen');await act('prep');await act('prep');await tool('nextchapter');
      assert.equal((await state()).age,8);
      await go('market');await act('shop:sell');await act('sell:tomato');await act('shop:buy');await act('buy:wing');await act('source');await tool('close');
      await go('kitchen');await act('cook:colaWing');for(let index=0;index<3;index++)await act('prep');await tool('nextchapter');
      assert.equal((await state()).age,10);
      await act('table');await go('market');await act('shop:sell');await act('sell:tomato');await act('shop:buy');await act('buy:chicken');
      await go('kitchen');await act('cook:saltChicken');for(let index=0;index<3;index++)await act('prep');
      assert.equal(await page.locator('#book-title').innerText(),'来吃饭啦！');
      if(!mobile&&artifact)await page.screenshot({path:path.join(artifact,'supper.png')});
      await tool('nextchapter');await page.reload();assert.ok((await state()).finished);
      await go('coop');await act('barn:farm');await act('foster:sheep');await act('care:sheep');
      await tool('diary');assert.ok((await page.locator('#book-body').innerText()).includes('团圆饭'));await tool('close');
      await tool('bag');await tool('close');await tool('settings');await act('restartAsk');await tool('close');assert.ok((await state()).finished);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
      console.log('PASS '+mode+': offline entry → sow → rain → sell → 3 recipes → ages 6/8/10 → ending → free play; reloads, reset guard, no external requests or page errors.');
      await context.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
