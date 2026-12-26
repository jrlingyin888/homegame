// A portable town save starts this trip with a prepared lunch and an unzipped bag.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1',meals=['plainRice','tomatoEgg'];
const town='xiaoman.courtyard.2d.v1',bags='xiaoman.school.bags.v1';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
    isMobile:touch,hasTouch:touch,offline:!process.env.TOWN_URL});
  p.setDefaultTimeout(30000);
  const frame=p.frameLocator('#school-frame'),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const click=button=>touch?button.tap():button.click();
  const main=selector=>click(p.locator(selector));
  const school=selector=>click(frame.locator(selector));
  const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const shot=async id=>{
    if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
      (touch?'mob-':'desk-')+'provisions-'+id+'.png')});
  };
  const checkSupply=async packed=>{
    const {life}=await read(town);
    assert.deepEqual(life.lunchBox,meals);
    assert.equal(life.flask,3);
    assert.equal(life.packedLunch,packed);
    assert.equal(life.packedWater,packed);
  };
  const checkLabel=async selector=>{
    const text=await frame.locator(selector).innerText();
    for(const value of ['香米饭','番茄炒鸡蛋','2 份','3 杯水'])assert.ok(text.includes(value),text);
  };
  const rideToSchool=async()=>{
    await school('#a-go');
    const game=frame.locator('#game[data-ride]');
    await game.waitFor();
    const route=await (await p.locator('#school-frame').elementHandle()).contentFrame();
    const turn=()=>route.waitForFunction(()=>JSON.parse(document.querySelector('#game').dataset.ride).x>41.6);
    const arrival=()=>frame.locator('#a-arrival[open]').waitFor();
    if(touch){
      const cdp=await p.context().newCDPSession(p);
      const box=await frame.locator('#stick').boundingBox();
      const finger=(type,u,v)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:
        [{x:box.x+box.width*u,y:box.y+box.height*v}]});
      await finger('touchStart',.5,.5);await finger('touchMove',.92,.5);
      await turn();await finger('touchMove',.5,.08);
      await arrival();await finger('touchEnd');
    }else{
      await game.focus();
      await p.keyboard.down('ArrowRight');await turn();await p.keyboard.up('ArrowRight');
      await p.keyboard.down('ArrowUp');await arrival();await p.keyboard.up('ArrowUp');
    }
  };
  try{
    await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
    await main('[data-tool=start]');
    await p.locator('#yard[data-character=blender]').waitFor();
    await main('[data-tool=settings]:visible');
    const [file]=await Promise.all([p.waitForEvent('download'),main('[data-act=exportSave]')]);
    const data=JSON.parse(await fs.readFile(await file.path(),'utf8'));
    Object.assign(data.state.life,{lunchBox:meals,flask:3,packedLunch:false,packedWater:false});
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),main('[data-act=importSave]')]);
    await chooser.setFiles({name:'上学午餐.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    await main('[data-act=confirmImport]');
    await checkSupply(false);

    // Leave the provisions at home, then reopen the studio from the school gate.
    await main('#town-studio');
    await rideToSchool();
    assert.match(await frame.locator('#a-memory').innerText(),/没带饭盒.*没带水壶/);
    await school('#a-free');
    await school('#bags');
    await school('#a-pack');
    const kit=frame.locator('.pack-desk .pk-provisions');
    assert.match(await kit.textContent(),/空饭盒.*空水壶/);
    const required=()=>frame.locator('[data-pack-need]').evaluateAll(rows=>rows.map(r=>r.dataset.packNeed));
    const zip=frame.locator('.pk-zip');
    assert.ok(await zip.isDisabled());
    for(const id of new Set([...await required(),'lunch'])){
      const item=frame.locator('[data-pack-item="'+id+'"]');
      assert.equal(await item.getAttribute('aria-pressed'),'false');
      await click(item);
    }
    await click(zip);await zip.waitFor({state:'detached'});
    await checkSupply(false);
    await school('#a-ride');
    await school('#step-off');
    await p.locator('body[data-area=school]').waitFor();
    await main('[data-need=water]');
    assert.equal(await p.locator('#book [data-water-step]').count(),0);
    await main('#book [data-tool=goPack]');
    await p.locator('body[data-area=home] #interact[data-object=table]:visible').waitFor();

    // A saved ride at school must not prevent packing the real food back at home.
    await main('#town-studio');
    await school('#a-pack');
    await checkLabel('.pack-desk .pk-provisions');
    assert.ok(await zip.isDisabled());
    for(const id of ['water','lunch']){
      const item=frame.locator('[data-pack-item="'+id+'"]');
      assert.equal(await item.getAttribute('aria-pressed'),'false');
      await click(item);
      assert.equal(await item.getAttribute('aria-pressed'),'true');
    }
    await checkSupply(false);
    assert.ok(await zip.isEnabled());
    await frame.locator('.pk-flight').first().waitFor({state:'detached'});
    await shot('packing');
    await click(zip);await zip.waitFor({state:'detached'});
    await checkSupply(true);
    await checkLabel('#atelier .pk-provisions');
    await rideToSchool();
    await checkLabel('#a-memory');await shot('arrival');
    assert.equal((await read(bags)).day,data.school.day+2);
    await school('#a-enter');
    await p.locator('#school-frame').waitFor({state:'hidden'});
    await p.locator('body[data-area=school] #interact[data-object=school]:visible').waitFor();
    for(const id of meals)await p.locator('#interact [data-lunch-action="eatBox:'+id+'"]').waitFor();
    await checkSupply(true);
    assert.equal((await read(town)).day,data.state.day);
    await shot('campus');
    // The workshop has moved on to tomorrow, but the sealed supplies are
    // still the ones in the bag at the class desk.
    const notebook=(await read(town)).life.notebook;
    assert.ok(notebook.items.includes('pencil'));
    await main('[data-lesson=chinese]');
    assert.match(await p.locator('[data-lesson-item=pencil]').innerText(),/包里/);
    await main('[data-lesson-item=pencil]');
    await main('[data-lesson-exit]');
    await main('[data-tidy=pencil]');
    await p.waitForSelector('#stage #yard');
    await checkSupply(true);

    // A new lesson checklist clears ordinary supplies, but keeps this packed lunch.
    await p.reload();
    await p.locator('#yard[data-character=blender]').waitFor();
    await main('#town-studio');
    await school('#a-pack');
    await checkLabel('.pack-desk .pk-provisions');
    const selected=await frame.locator('[data-pack-item][aria-pressed=true]').evaluateAll(
      buttons=>buttons.map(button=>button.dataset.packItem).sort());
    assert.deepEqual(selected,['lunch','water']);
    await checkSupply(true);
    assert.deepEqual(errors,[]);
    console.log('Both dishes and three cups remained packed through arrival and entry to class.',touch?'touch':'desktop');
  }catch(e){
    await shot('error');
    console.error(errors,await p.locator('body').innerText().then(s=>s.slice(0,500)).catch(()=>''));
    throw e;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
