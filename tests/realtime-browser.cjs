// UI acceptance of the bundled town. Only the test browser changes its clock.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const file=name=>pathToFileURL(path.resolve(__dirname,'../release/'+name+'.html')).href;
const mobile=process.env.TOUCH_TOWN==='1';
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const p=await b.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1360,height:840}});
  const key='xiaoman.courtyard.2d.v1',errors=[],requests=[];
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const click=sel=>mobile?p.tap(sel):p.click(sel);
  const shot=async name=>{
    if(!process.env.SCREENSHOT_DIR)return;
    await p.waitForTimeout(500);
    await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,(mobile?'phone-':'town-')+name+'.jpg'),quality:94});
  };
  const tab=async name=>{
    if(!await p.locator('#time-room').isVisible())await click('#clock');
    await click('[data-time-tab='+name+']');
  };
  const farm=async()=>{
    const action=id=>click('#interact [data-world-action="'+id+'"]');
    const pick=id=>click('#interact [data-v-action="'+id+'"]');
    const visit=id=>click('#routes [data-visit="'+id+'"]');
    const close=()=>click('#interact [data-world-close]');
    await click('[data-area=fields]');await visit('market');
    await pick('add:radishSeed');await pick('checkout');
    await action('plant-route:radishSeed');
    for(let i=0;i<3;i++)await click('[data-sow-mark="'+i+'"]');
    assert.equal((await read()).plots[0].watered,false);
    await action('walk:can');await action('equip:can');await action('walk:bed0');
    const pour=p.locator('[data-water-hold]');
    await pour.focus();await p.keyboard.down('Space');
    try{await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).plots[0]?.watered,key)}
    finally{await p.keyboard.up('Space')}
    let s=await read();
    assert.equal(s.plots[0].due-s.time.now,86400000);
    await shot('garden');await close();await click('[data-area=coop]');await visit('coop');
    await action('feed');
    s=await read();assert.equal(s.time.egg-s.time.now,86400000);
    await action('adopt:chick');await shot('chick');
    await action('walk:pasture');await action('foster:sheep');await action('care:sheep');
    assert.equal((await read()).farm.sheep.growth,0);await close();
    console.log('买萝卜种子、逐坑播种、提壶浇水、喂鸡、认养小鸡和照看羊通过');
  };
  const at=async (day,h,m,s=0)=>{
    await p.clock.setFixedTime(new Date(2026,11,day,h,m,s));
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  };
  p.setDefaultTimeout(14000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
  await p.route(/^https?:/,async route=>{
    requests.push(route.request().url());
    if(!requests.at(-1).startsWith('https://api.open-meteo.com/'))return route.abort();
    await route.fulfill({json:{current:{time:new Date(2026,11,28,8,30).getTime()/1000,temperature_2m:13.4,weather_code:63}}});
  });
  const start=async name=>{
    await p.goto(file(name));await click('[data-tool=start]');
    await p.waitForSelector('#yard[data-character=blender]');await click('[data-pace=run]');
  };
  try{
    await at(28,8,30);
    await start('小满的生活小镇');
    assert.equal(await p.getAttribute('#small-hour','transform'),'rotate(255)');
    assert.equal(await p.getAttribute('#small-minute','transform'),'rotate(3060)');
    await p.waitForSelector('#yard[data-weather=snow]');
    await click('#clock');
    const frame=p.frameLocator('#time-room iframe');
    await frame.locator('#practice').click();await shot('learn');
    assert.equal((await read()).life.minute,510);
    await tab('past');
    for(const choice of ['番茄','2 元','先洗手'])await p.getByRole('button',{name:choice,exact:true}).click();
    assert.equal((await read()).coins,8);
    await tab('day');await shot('journal');
    await click('#season-dress');
    assert.equal((await read()).life.outfit.design.scarf.id,'knit');
    await tab('day');
    for(let i=1;i<=3;i++){
      if(i>1)await tab('day');
      await click('.wait-list button:first-child');
      await p.waitForSelector('#yard[data-snowman="'+i+'"]');
      assert.equal((await read()).time.snowman,i);
    }
    await tab('day');await p.getByRole('button',{name:'扫门前的雪'}).click();
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).time.swept===1,key);
    await p.waitForTimeout(4380);
    await shot('snow');
    console.log('练习钟、早市、走去堆雪人和扫雪通过');
    await farm();
    assert.equal(requests.length,0);
    await tab('settings');
    await p.getByRole('button',{name:'上海',exact:true}).click();
    await p.waitForSelector('#yard[data-weather=rain]');
    assert.ok((await read()).time.synced);
    assert.equal(requests.length,1);
    assert.ok((await read()).plots[6].watered);
    await shot('city');
    await p.getByRole('button',{name:'用小镇天气'}).click();
    await p.fill('#bedtime','20:00');await click('#set-hours');
    await click('#leave-time');await at(28,19,59);await p.waitForSelector('#yard[data-daylight=night]');
    await shot('evening');
    await at(28,20,0);
    await p.waitForSelector('#leave-time:disabled');await shot('sleep');
    await p.keyboard.press('Escape');assert.ok(await p.isVisible('#time-room'));
    await p.reload();await p.waitForSelector('#time-room[open]');
    assert.equal((await read()).time.bed,1200);
    await at(29,0,5);assert.equal((await read()).day,1);
    await at(29,6,29);assert.equal((await read()).day,1);
    await at(29,6,30);await p.waitForSelector('#time-room',{state:'hidden'});
    const morning=await read();
    assert.equal(morning.day,2);assert.equal(morning.plots[6].growth,1);
    assert.equal(morning.time.snow,undefined);
    await at(29,8,30);assert.equal((await read()).plots[6].growth,2);
    const before=await read();
    assert.equal(before.plots[0].growth,1);
    assert.equal(before.farm.sheep.growth,1);
    assert.equal(before.eggs,2);
    assert.equal(before.animals.chickAge,1);
    console.log('主动选城市才联网，雨水、夜间保存、凌晨不换日、起床和收成通过');
    await start('本地试玩/小满的四季生活');
    for(const [n,season] of ['spring','summer','autumn','winter'].entries()){
      await tab('settings');await click('[data-demo-weather="'+n+'"]');
      await p.waitForSelector('#yard[data-season='+season+']');
      if(!n)await click('[data-tool=villa]');await p.waitForTimeout(650);
      await shot(season);
    }
    await at(29,22,15);assert.equal(await p.isVisible('#time-room'),false);
    await p.goto(file('小满的生活小镇'));
    await p.waitForSelector('#leave-time:disabled');
    assert.equal((await read()).coins,before.coins);
    assert.equal((await read()).day,before.day);
    assert.deepEqual(errors,[]);
    console.log(mobile?'手机端':'桌面端','四季和独立试玩隔离通过');
  }catch(e){
    console.log(errors,await p.innerText('#world-guide'),await p.locator('#yard').first().evaluate(n=>({...n.dataset})));
    await shot('error');throw e;
  }finally{await b.close()}
})();
