// Exercise the actual packaged demo. Projection is used to locate meshes;
// a real mouse/touch event still goes through Three.js and the walk queue.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const mobile=process.env.TOUCH_TOWN==='1';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1180,height:768}});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(19500);
 const press=s=>mobile?p.tap(s):p.click(s);
 const shot=async label=>{if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,label+'.jpg'),quality:92})};
 const hh=cmd=>press('[data-hh="'+cmd+'"]'),tool=cmd=>press('#routes [data-tool="'+cmd+'"]');
 const floor=async n=>{await press('#stage [data-level="'+n+'"]');await p.waitForSelector('#yard[data-floor="'+n+'"]');await p.waitForTimeout(250)};
 const at=async id=>{
   const a=await p.evaluate(id=>{
     const v=testYard.project(id),r=document.querySelector('#yard').getBoundingClientRect();
     if(!v)return;
     const x=v.x*r.width+r.left,y=v.y*r.height+r.top;
     return [x,y,document.elementFromPoint(x,y).tagName];
   },id);
   assert.ok(a&&a[2]==='CANVAS',id+' is out of sight '+a);
   if(mobile)await p.touchscreen.tap(a[0],a[1]);else await p.mouse.click(a[0],a[1]);
   await p.waitForTimeout(90);
   assert.equal(await p.getAttribute('#yard','data-target'),id);
 };
 try{
  await p.addInitScript(()=>{
    let create;
    Object.defineProperty(window,'makeYard',{get:()=>create,set:f=>{create=(...args)=>(window.testYard=f(...args))}});
  });
  await p.clock.setFixedTime(new Date(2026,4,12,8,0));
  await p.goto(pathToFileURL(path.resolve(__dirname,'../release/本地试玩/小满搬新家.html')).href);
  await press('[data-tool=start]');await p.waitForSelector('#yard[data-character=blender]');await press('[data-pace=run]');
  let visits=0;
  for(const key of (process.env.HOUSES||'start,mint,peach,sky').split(',')){
    await p.clock.setFixedTime(new Date(2026,4,12,8,++visits));
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    if(key!=='start'){
      await tool('houses');await hh('ask:'+key);await hh('buy:'+key);
    }
    await p.waitForSelector('#yard[data-house="'+key+'"]');
    await tool('villa');await p.waitForTimeout(300);await shot(key+'-gate');
    await at('frontDoor');await p.waitForSelector('#yard[data-motion=idle][data-target=frontDoor]');await shot(key+'-hall');
    console.log(key,'inside');
    await floor(2);
    const bed=key==='start'?'double':'bedroom';
    if(mobile&&key==='start')await press('[data-tool=zoomOut]');
    await at(bed);
    await p.waitForSelector('#yard[data-motion=lying][data-character-motion=LieIdle]');
    await p.waitForSelector('#interact [data-world-action=pause]');await shot(key+'-rest');
    await press('#interact [data-world-action=pause]');
    await p.waitForSelector('#interact [data-world-action=pause]:disabled');
    assert.doesNotMatch(await p.innerText('#interact'),/半小时|睡一晚/);
    await press('#interact [data-world-close]');
    console.log(key,'rested');
    if(key!=='start'){
      await at('washstand');
      await p.waitForSelector('.home-note[data-kind=sink]:visible');
      await shot(key+'-wash');await floor(3);
      await tool('walk-secretRoom');
      await p.waitForSelector('#house-tour[open][data-inside=true]');
      await p.waitForTimeout(470);await shot(key+'-secret');
      // Cover tapping the 3D flower beds as well as the touch shortcut.
      const water=async right=>{
        if(mobile)return press('[data-tour=enter]');
        const rect=await p.locator('#house-tour #yard').boundingBox();
        await p.mouse.click(rect.x+rect.width*(right ? .62 : .377),rect.y+rect.height*.62);
      };
      if(key==='mint')await water(false);
      else await press('[data-tour=enter]');
      await p.waitForSelector('#house-tour[data-action]');
      await p.waitForTimeout(945);await shot(key+'-using');
      await p.waitForSelector('#house-tour:not([data-action])');
      if(key==='mint'){
        assert.equal(await p.getAttribute('#house-tour','data-watered'),'1');
        await water(true);
        await p.waitForSelector('#house-tour[data-watered="3"]:not([data-action])');await shot(key+'-flowers');
      }
      await press('[data-tour=close]');console.log(key,'special room');
    }
    await floor(1);
  }
  assert.deepEqual(errors,[]);
 }catch(error){
  await shot('failed');
  console.error(await p.locator('#yard').evaluate(el=>({...el.dataset})));
  throw error;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
