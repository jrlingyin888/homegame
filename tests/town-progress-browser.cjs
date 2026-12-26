// Exercise real file uploads, the downloaded backup, and Web Audio in the bundled game.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const townControls=require('./town-controls.cjs');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const mobile=process.env.TOUCH_TOWN==='1';
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:820},
    hasTouch:mobile,offline:!process.env.TOWN_URL});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.addInitScript(flat=>{
    if(flat){
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(id,...args){return id.includes('webgl')?null:get.call(this,id,...args);};
    }
    window.tracks=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop)window.tracks.push(this);
      return start.apply(this,args);
    };
  },mobile);
  const click=townControls(page,mobile);
  const tool=name=>click('[data-tool="'+name+'"]');
  const act=name=>click('[data-act="'+name+'"]');
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const area=id=>click('button[data-area="'+id+'"]');
  const panel=id=>page.waitForSelector('#interact[data-object="'+id+'"]:visible');
  const visit=async id=>{await click('[data-visit="'+id+'"]');await panel(id);};
  const close=()=>click('#interact [data-world-close]');
  const step=id=>click('#book [data-water-step="'+id+'"]');
  const closeBook=()=>click('#book [data-tool=close]');
  const waterStatus=async(kettle,flask,cup,glasses)=>{
    const l=(await read()).life;
    assert.deepEqual([l.kettle,l.flask,l.cup,l.glasses],[kettle,flask,cup,glasses]);
  };
  const eatRice=async()=>{
    await area('home');await visit('kitchen');
    await click('#interact [data-world-action="meal:plainRice"]');
    const pick=action=>click('#interact [data-v-action="'+action+'"]');
    await pick('cook:plainRice');
    for(let i=0;i<3;i++){await pick('take');await pick('use');}
    await click('#interact [data-world-action="walk:table"]');await panel('table');
    assert.equal((await read()).life.portions.plainRice,2);
    assert.equal(await page.locator('[data-v-action="taste:porridge:1"]').count(),0);
    if((await read()).life.clean<=60)await pick('clean');
    await pick('taste:plainRice:1');
    const {life}=await read();
    assert.equal(life.portions.plainRice,1);
    assert.ok(life.full>=18&&life.clean>60);
    await close();
  };
  const upload=async data=>{
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),act('importSave')]);
    await chooser.setFiles({name:'小满.json',mimeType:'application/json',buffer:Buffer.from(data)});
  };
  const shot=async label=>{
    if(process.env.SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,label+'.png')});
  };
  try{
    await page.goto(url);
    await tool('start');
    if(!mobile)await click('button[data-pace=run]');
    assert.equal(await page.locator('#music-toggle').getAttribute('aria-pressed'),'true');
    await page.waitForFunction(()=>tracks.length===1&&tracks[0].context.state==='running');
    assert.ok(await page.evaluate(()=>tracks[0].buffer.duration>30&&tracks[0].buffer.getChannelData(0).some(n=>Math.abs(n)>.005)));
    await click('#music-toggle');
    await page.waitForFunction(()=>tracks[0].context.state==='suspended');
    await page.reload();await tool('settings');
    assert.equal(await page.evaluate(()=>tracks.length),0);
    await act('music');
    await page.waitForFunction(()=>tracks.length===1&&tracks[0].context.state==='running');
    await shot('settings');
    console.log('Default music, audible loop, pause, saved mute setting and resume OK.');

    const before=await read();
    const [download]=await Promise.all([page.waitForEvent('download'),act('exportSave')]);
    const raw=await fs.readFile(await download.path(),'utf8');
    assert.deepEqual(JSON.parse(raw).state,before);
    await upload('{"version":3}');
    await page.getByText(/无法导入/).first().waitFor();
    assert.deepEqual(await read(),before);
    const data=JSON.parse(raw);
    // A v1 backup from before kettles and rice existed, with three low needs.
    for(const field of ['kettle','flask','cup'])delete data.state.life[field];
    delete data.state.life.portions.plainRice;
    delete data.state.meals.plainRice;
    data.state.coins=39;
    Object.assign(data.state.life,{full:5,water:6,energy:4,clean:30});
    await upload(JSON.stringify(data));
    await page.waitForSelector('[data-act="confirmImport"]');
    assert.equal((await read()).coins,before.coins);
    await shot('import');await click('#book [data-tool="settings"]');
    assert.deepEqual(await read(),before);
    await upload(JSON.stringify(data));await act('confirmImport');
    await page.waitForSelector('#care[open]');
    assert.equal((await read()).coins,39);
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#care').isVisible());
    await shot('care');
    assert.equal(await page.locator('#care-actions [data-act]').count(),1);
    await click('#care [data-act="pause"]');
    assert.equal(await page.locator('#care').isVisible(),false);
    await waterStatus(0,0,false,0);
    assert.equal((await read()).life.portions.plainRice,0);
    await click('[data-need=water]');
    await click('#book [data-tool=goBoil]');await panel('kitchen');
    await click('#interact [data-tool=boilWater]');
    await step('fillKettle');await waterStatus(1,0,false,0);
    await step('boil');await waterStatus(2,0,false,0);
    await step('fillFlask');await waterStatus(0,4,false,0);
    await step('pour');await waterStatus(0,3,true,0);
    await shot('water');await page.reload();
    await waterStatus(0,3,true,0);
    await click('[data-need=water]');await step('drink');await closeBook();
    await waterStatus(0,3,false,1);
    assert.ok((await read()).life.water>=26);
    await eatRice();
    await area('street');
    await click('[data-need=water]');await step('pour');await step('drink');await closeBook();
    await waterStatus(0,2,false,2);
    assert.equal(await page.locator('body').getAttribute('data-area'),'street');
    console.log('Old kitchen save, rest, boiling, flask, cup reload, rice and drinking on a walk OK.');

    // A normal clock tick crosses both limits without taking the controls away.
    const thirsty=JSON.parse(raw);
    Object.assign(thirsty.state.life,{minute:475,water:26,full:18,flask:1});
    await tool('settings');await upload(JSON.stringify(thirsty));await act('confirmImport');
    await page.waitForSelector('[data-need=water].need-low');
    assert.ok(await page.locator('[data-need=full].need-low').isVisible());
    assert.equal(await page.locator('dialog[open]').count(),0);
    await area('street');await click('[data-need=water]');
    await step('pour');await step('drink');await waterStatus(0,0,false,1);
    assert.equal(await page.locator('[data-water-step]').count(),0);
    await click('#book [data-tool=goBoil]');await panel('kitchen');
    await click('#interact [data-tool=boilWater]');
    for(const action of ['fillKettle','boil','fillFlask'])await step(action);
    await closeBook();await waterStatus(0,4,false,1);
    console.log('No hunger or thirst dialog on the clock tick. Last cup and mandatory refill OK.');

    const soon=JSON.parse(raw);
    Object.assign(soon.state.life,{energy:25,minute:455});
    await tool('settings');await upload(JSON.stringify(soon));await act('confirmImport');
    await page.waitForSelector('#care[open]');
    assert.equal((await read()).life.minute,460);
    assert.match(await page.locator('#care-copy').innerText(),/休息/);
    await click('#care [data-tool="settings"]');await upload(raw);await act('confirmImport');
    assert.equal(await page.locator('#care').isVisible(),false);
    assert.equal((await read()).coins,before.coins);
    assert.equal((await read()).life.glasses,0);
    assert.equal(await page.locator('#music-toggle').getAttribute('aria-pressed'),'true');
    console.log('File download, invalid file, cancel, import, mandatory care, reload and recovery OK.');
    const choose=(id,n)=>click('[data-v-action="outing:'+id+':'+n+'"]');
    await eatRice();
    await area('school');await page.waitForSelector('#interact[data-object="school"]:visible');
    await shot('school');
    await choose('math',0);
    assert.equal((await read()).life.outings.math,undefined);
    assert.match(await page.locator('#world-copy').innerText(),/往后数/);
    await choose('math',1);await choose('nature',1);
    await close();await visit('chalk');await choose('drawing',2);
    await close();await visit('bench');await choose('reading',0);
    await close();await area('street');await shot('street');
    await visit('neighborHome');await choose('visit',1);await shot('visit');
    await close();await area('home');await visit('home');await choose('host',0);
    await shot('host');
    const completed={math:1,nature:1,drawing:2,reading:0,visit:1,host:0};
    assert.deepEqual((await read()).life.outings,completed);
    await page.reload();
    assert.deepEqual((await read()).life.outings,completed);
    await tool('today');await shot('activities');
    assert.match(await page.locator('#book-body').innerText(),/✓ .*学校/);
    await click('#book [data-tool="close"]');
    for(const width of [320,390,820,840,1024,1090,1280]){
      await page.setViewportSize({width,height:820});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow at '+width);
    }
    console.log('Lessons, drawing, reading, visiting, hosting and persisted daily completion OK.');
    assert.deepEqual(errors,[]);
  }catch(error){
    console.error(errors,await page.locator('body').innerText().catch(()=>''));
    await shot('progress-failure');
    throw error;
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
