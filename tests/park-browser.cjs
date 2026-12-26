// Run against the downloadable file or a deployed version via TOWN_URL.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1';
const key='xiaoman.courtyard.2d.v1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  try{
    const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:790},
      isMobile:touch,hasTouch:touch,offline:!process.env.TOWN_URL});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const tap=sel=>touch?p.locator(sel).tap():p.locator(sel).click();
    const park=id=>tap('#park [data-pk="'+id+'"]');
    const enter=()=>tap('#districts [data-tool=park]');
    const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).life.notebook,key);
    const shot=async name=>{
      if(!process.env.SCREENSHOT_DIR)return;
      await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'park-'+(touch?'mobile-':'')+name+'.jpg')});
    };
    p.setDefaultTimeout(15000);
    await p.goto(url,{timeout:60000});await tap('[data-tool=start]');
    await p.waitForSelector('#yard[data-character=blender]');
    await enter();await p.waitForSelector('#park[open] #yard');
    await shot('walk');
    assert.deepEqual(await p.evaluate(()=>ParkRides.list.concat(FunFair.list).map(r=>r.id)),
      require('../school/notebook.js').facilities);
    assert.match(await p.locator('#park [data-pk=board]').textContent(),/摩天轮/);
    const before=await p.getAttribute('#park','data-position');
    const c=await p.context().newCDPSession(p);
    const point=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    if(touch){
      const b=await p.locator('.pk-joystick').boundingBox();
      await point('touchStart',b.x+b.width*.5,b.y+b.height*.5);
      await point('touchMove',b.x+b.width*.88,b.y+b.height*.5);
    }else await p.keyboard.down('ArrowRight');
    await p.waitForFunction(b=>document.querySelector('#park').dataset.position!==b,before);
    if(touch){
      const b=await p.locator('.pk-joystick').boundingBox();
      await point('touchMove',b.x+b.width*1.32,b.y+b.height*.5);
      await p.waitForSelector('.pk-joystick.sprint');
      await point('touchMove',b.x+b.width*.8,b.y+b.height*.5);
      await p.waitForSelector('.pk-joystick:not(.sprint)');
      await point('touchEnd');
    }else await p.keyboard.up('ArrowRight');
    await park('friend');
    assert.match(await p.locator('[data-pk=friend]').textContent(),/乐乐/);
    for(let i=5;i>=0;i--){
      await tap('#park [data-zone="'+i+'"]');
      await p.waitForSelector('#park[data-zone="'+i+'"]');
    }
    await park('board');
    await p.waitForSelector('#park[data-ride=wheel]');
    await shot('wheel');
    await park('view');await p.waitForSelector('#park[data-view=close]');await shot('mates');
    for(let i=1;i<=3;i++){
      const control=p.locator('#park .pk-panel .goal');
      if(touch){
        const b=await control.boundingBox();
        await point('touchStart',b.x+b.width*.5,b.y+b.height*.5);
      }else await p.keyboard.down(['ArrowLeft','Space','ArrowRight'][i-1]);
      await p.waitForSelector('#park[data-stars="'+i+'"]');
      if(touch)await point('touchEnd');else await p.keyboard.up(['ArrowLeft','Space','ArrowRight'][i-1]);
    }
    assert.deepEqual((await read()).rides,['wheel']);
    await park('passport');await shot('map');
    assert.equal(await p.locator('#park button[data-ride]').count(),42);
    for(const id of ['coaster','swan','balloon','kart','frog']){
      await tap('#park button[data-ride="'+id+'"]');
      await p.waitForSelector('#park[data-ride="'+id+'"]');
      await park('view');await park('passport');
    }
    await tap('#park button[data-ride=fish]');
    await p.waitForSelector('#fair-game[open][data-booth=fish]');await shot('fish');
    await p.keyboard.press('Escape');
    await p.locator('#fair-game').waitFor({state:'hidden'});
    assert.equal(await p.locator('#park[open]').count(),1);
    await park('fair');
    assert.equal(await p.locator('#fair-game [data-booth]').count(),6);
    await tap('#fair-close');await park('exit');
    await p.waitForSelector('#stage #yard');
    await tap('[data-tool=settings]:visible');
    const [file]=await Promise.all([p.waitForEvent('download'),tap('[data-act=exportSave]')]);
    const saved=JSON.parse(await fs.readFile(await file.path(),'utf8'));
    assert.deepEqual(saved.state.life.notebook.rides,['wheel']);
    await p.reload();await p.waitForSelector('#yard[data-character=blender]');
    await enter();assert.match(await p.locator('[data-pk=passport]').textContent(),/1\/42/);
    await park('exit');
    await tap('[data-area=school]');await tap('[data-lesson=chinese]');
    await p.waitForSelector('#lesson[open] #yard');
    await tap('[data-lesson-exit]');await p.waitForSelector('#stage #yard');
    assert.deepEqual(errors,[]);
    console.log('Park walking, six zones, companion rides, controls, passport, fair, export, reload and return to class OK',touch?'touch':'desktop');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
