// A fresh browser profile, real UI events and the shipped storage slots.
// TOUCH_TOWN=1 exercises the WebGL touch interface, not the map fallback.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1',name='云朵小花猫';
const bags='xiaoman.school.bags.v1',town='xiaoman.courtyard.2d.v1';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
    hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
  p.setDefaultTimeout(24000);
  const frame=p.frameLocator('#school-frame'),errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(0,160))});
  const read=k=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),k);
  const click=loc=>touch?loc.tap():loc.click();
  const townClick=sel=>click(p.locator(sel));
  const schoolClick=sel=>click(frame.locator(sel));
  const yard=sel=>p.locator('#yard'+sel).waitFor();
  const shot=async id=>{
    if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
      (touch?'mob-':'desk-')+'school-'+id+'.png')});
  };
  const cdp=await p.context().newCDPSession(p);
  const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  try{
    await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
    await townClick('[data-tool=start]');
    await yard('[data-character=blender][data-bike=parked]');
    const original=await read(town);
    assert.equal(original.day,1);
    assert.equal(await p.locator('button[data-pace]').count(),4);
    assert.equal(await p.locator('button[data-pace=walk]').getAttribute('aria-pressed'),'true');
    if(touch){
      for(const [width,height] of [[320,568],[844,390],[390,844]]){
        await p.setViewportSize({width,height});
        const clipped=await p.locator('#town-host button:visible').evaluateAll(buttons=>buttons.filter(b=>{
          const box=b.getBoundingClientRect();
          return box.left<0||box.right>innerWidth+1||!b.contains(document.elementFromPoint(
            box.left+box.width/2,box.top+box.height/2));
        }).map(b=>b.id||b.textContent));
        assert.deepEqual(clipped,[],'toolbar on '+width+' × '+height);
      }
    }
    await shot('home');

    await townClick('#town-gallery');
    await frame.locator('#act-canvas[data-pose=Hello]').waitFor();
    assert.equal(await frame.locator('#act-picks button').count(),6);
    await schoolClick('[data-action=ReadBook]');
    await frame.locator('#act-canvas[data-pose=ReadBook]').waitFor();
    await shot('gallery');
    await schoolClick('#act-town');
    await p.locator('#school-frame').waitFor({state:'hidden'});

    await townClick('#town-studio');
    await frame.locator('#a-list button').first().waitFor();
    assert.equal(await frame.locator('#a-list button').count(),6);
    for(const [id,value] of [['shape',2],['art','cat'],['palette',4],['charm',2]])
      await schoolClick('#a-'+id+' [data-value="'+value+'"]');
    await schoolClick('#a-draw');
    await schoolClick('[data-brush="4"]');
    await schoolClick('.dd-studio canvas');
    await schoolClick('[data-draw=save]');
    await frame.locator('#a-name').fill(name);
    await schoolClick('#a-save');
    const designed=await read(bags);
    assert.equal(designed.custom.at(-1).name,name);
    assert.equal(designed.custom.at(-1).drawing.length,1);
    await shot('design');
    await schoolClick('#a-pack');
    const zip=frame.locator('.pk-zip');
    await zip.waitFor();
    assert.ok(await zip.isDisabled());
    assert.match(await frame.locator('.pack-desk [data-provision=lunch]').textContent(),/空饭盒.*餐桌/);
    assert.match(await frame.locator('.pack-desk [data-provision=water]').textContent(),/空水壶.*灶台/);
    assert.equal(await frame.locator('[data-pack-item]').count(),20);
    const required=await frame.locator('[data-pack-need]').evaluateAll(els=>els.map(el=>el.dataset.packNeed));
    const weather=(await read(town)).time.kind;
    assert.equal(required.includes('hat'),weather==='sun');
    assert.equal(required.includes('umbrella'),['rain','snow'].includes(weather));
    for(const id of ['chinese','exercise','pencil','eraser','pens','paper','scissors','water'])
      assert.ok(required.includes(id),'Missing first-day supply: '+id);
    const items=[...new Set([...required,'ruler','science','sketch','firstaid','lunch'])];
    assert.ok(items.length>required.length);
    for(const id of items)await schoolClick('[data-pack-item="'+id+'"]');
    assert.ok(await zip.isEnabled());
    await shot('packed');
    if(touch){
      const {x,y,width,height}=await zip.boundingBox();
      await finger('touchStart',x+width*.5,y+height*.5);
      await finger('touchMove',x+width*.93,y+height*.5);
      await finger('touchEnd');
    }else await zip.click();
    await zip.waitFor({state:'detached'});
    assert.deepEqual((await read(bags)).packed.sort(),items.sort());
    const empty=(await read(town)).life;
    assert.deepEqual(empty.lunchBox,[]);
    assert.equal(empty.flask,0);
    assert.equal(empty.packedLunch,false);
    assert.equal(empty.packedWater,false);
    assert.match(await frame.locator('#atelier [data-provision=lunch]').innerText(),/已带空饭盒/);
    assert.match(await frame.locator('#atelier [data-provision=water]').innerText(),/已带空水壶/);
    await schoolClick('#a-town');
    await p.locator('#school-frame').waitFor({state:'hidden'});
    await yard('[data-bag="'+name+'"]');
    await townClick('button[data-pace=slow]');
    await p.reload();
    await yard('[data-bag="'+name+'"][data-pace=slow][data-bike=parked]');
    assert.equal((await read(town)).day,original.day);
    assert.deepEqual((await read(bags)).packed.sort(),items);

    // Click the bicycle mesh itself. Change speed while she approaches.
    await yard('[data-bike-point]');
    const bounds=await p.locator('#yard').boundingBox();
    const [u,v]=(await p.locator('#yard').getAttribute('data-bike-point')).split(',').map(Number);
    assert.ok(u>0&&u<bounds.width&&v>0&&v<bounds.height);
    if(touch)await p.touchscreen.tap(bounds.x+u,bounds.y+v);
    else await p.mouse.click(bounds.x+u,bounds.y+v);
    await yard('[data-bike=approach][data-character-motion=Walk]');
    await townClick('button[data-pace=run]');
    await yard('[data-character-motion=Run]');
    await yard('[data-bike=riding][data-character-motion=Cycle]');
    const x0=await p.locator('#yard').evaluate(el=>+el.dataset.position.split(',')[0]);
    if(touch){
      const {x,y,width,height}=await p.locator('#trip-stick').boundingBox();
      await finger('touchStart',x+width*.5,y+height*.5);
      await finger('touchMove',x+width*.9,y+height*.5);
    }else await p.keyboard.down('ArrowRight');
    await p.waitForFunction(start=>+document.querySelector('#yard').dataset.position.split(',')[0]>start+2,x0);
    if(touch)await finger('touchEnd');
    else await p.keyboard.up('ArrowRight');
    await shot('riding');
    await townClick('#town-ride');
    await yard('[data-bike=parked][data-bag="'+name+'"]');
    await townClick('button[data-pace=fast]');
    await townClick('#town-studio');
    await schoolClick('#a-ride');
    const game=frame.locator('#game[data-ride][data-bag="'+name+'"]');
    await game.waitFor();
    const start=JSON.parse(await game.getAttribute('data-ride'));
    await schoolClick('#step-off');
    await p.locator('#school-frame').waitFor({state:'hidden'});
    await yard('[data-bike=parked][data-pace=fast]');
    const [x,z]=(await p.locator('#yard').getAttribute('data-position')).split(',').map(Number);
    assert.ok(Math.hypot(x-start.x,z-start.z)<1.1,'dismount at the guided ride location');
    assert.equal((await read(town)).day,original.day);

    // Switch to a different bag and restore both slots from the downloaded file.
    const settings=()=>townClick('[data-tool=settings]:visible');
    await settings();
    const [download]=await Promise.all([p.waitForEvent('download'),townClick('[data-act=exportSave]')]);
    const buffer=await fs.readFile(await download.path());
    const save=JSON.parse(buffer.toString());
    assert.deepEqual(save.school,await read(bags));
    assert.equal(save.state.day,original.day);
    await townClick('#book [data-tool=close]');
    await townClick('#town-studio');
    await click(frame.locator('#a-list button').first());
    await schoolClick('#a-town');
    await p.locator('#school-frame').waitFor({state:'hidden'});
    await yard('[data-bag]:not([data-bag="'+name+'"])');
    assert.equal((await read(bags)).selected,0);
    await settings();
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),townClick('[data-act=importSave]')]);
    await chooser.setFiles({name:'小满.json',mimeType:'application/json',buffer});
    await townClick('[data-act=confirmImport]');
    await yard('[data-bag="'+name+'"]');
    assert.deepEqual(await read(bags),save.school);

    if(!touch){
      // Cross the bridge and turn at the school road using the in-game keys.
      await townClick('#town-studio');
      await schoolClick('#a-go');
      await game.waitFor();
      const lesson=await (await p.locator('#school-frame').elementHandle()).contentFrame();
      await game.focus();
      await p.keyboard.down('ArrowRight');
      await lesson.waitForFunction(()=>JSON.parse(document.querySelector('#game').dataset.ride).x>41.6);
      await p.keyboard.up('ArrowRight');
      await p.keyboard.down('ArrowUp');
      await frame.locator('#a-arrival[open]').waitFor();
      await p.keyboard.up('ArrowUp');
      const memory=await frame.locator('#a-memory').innerText();
      for(const text of [name,'科学书','尺子','画纸','医疗包','空饭盒','空水壶'])assert.ok(memory.includes(text),memory);
      await shot('arrival');
      await schoolClick('#a-enter');
      await p.locator('#school-frame').waitFor({state:'hidden'});
      await p.locator('body[data-area=school]').waitFor();
      await yard('[data-bag="'+name+'"]');
      assert.equal((await read(town)).day,original.day);
    }
    assert.deepEqual(errors,[]);
    console.log('School gallery, custom drawing, packing extras, zipper, reload, pace, riding, mission return and backup restore OK.',touch?'touch':'desktop');
  }catch(error){
    await shot('error');
    console.error(errors,await p.locator('body').innerText({timeout:2000}).then(s=>s.slice(0,500)).catch(()=>''));
    throw error;
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
