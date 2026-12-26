// Exercise real file uploads, the downloaded backup, and Web Audio in the bundled game.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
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
  const click=sel=>mobile?page.tap(sel):page.click(sel);
  const tool=name=>click('[data-tool="'+name+'"]');
  const act=name=>click('[data-act="'+name+'"]');
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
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
    if(!mobile)await click('[data-pace=run]');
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
    await click('#care [data-act="wash"]');
    await click('#care [data-act="eat:porridge"]');
    await page.reload();
    await click('#care [data-act="drink"]');await click('#care [data-act="pause"]');
    assert.equal(await page.locator('#care').isVisible(),false);
    assert.equal((await read()).life.glasses,1);
    const soon=JSON.parse(raw);
    Object.assign(soon.state.life,{full:18,minute:455});
    await tool('settings');await upload(JSON.stringify(soon));await act('confirmImport');
    await page.waitForSelector('#care[open]');
    assert.equal((await read()).life.minute,460);
    assert.match(await page.locator('#care-copy').innerText(),/吃饭/);
    await click('#care [data-tool="settings"]');await upload(raw);await act('confirmImport');
    assert.equal(await page.locator('#care').isVisible(),false);
    assert.equal((await read()).coins,before.coins);
    assert.equal((await read()).life.glasses,0);
    assert.equal(await page.locator('#music-toggle').getAttribute('aria-pressed'),'true');
    console.log('File download, invalid file, cancel, import, mandatory care, reload and recovery OK.');
    const area=id=>click('button[data-area="'+id+'"]');
    const visit=async id=>{
      await click('[data-visit="'+id+'"]');
      await page.waitForSelector('#interact[data-object="'+id+'"]:visible');
    };
    const choose=(id,n)=>click('[data-v-action="outing:'+id+':'+n+'"]');
    const close=()=>click('[data-world-close]');
    await area('home');await visit('table');
    await click('[data-v-action="taste:porridge:1"]');await close();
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
