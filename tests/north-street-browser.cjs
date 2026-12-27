// Exercise the two new doors in the town renderer, map, and picture mode.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1360,height:840},
    isMobile:touch,hasTouch:touch,offline:!process.env.TOWN_URL});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    let factory;
    Object.defineProperty(window,'makeYard',{get:()=>factory,set:create=>{
      factory=(...args)=>(window.testScene=create(...args));
    }});
  });
  const shot=async name=>{
    if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,(touch?'mobile-':'')+'north-'+name+'.png')});
  };
  const press=q=>touch?p.tap(q):p.click(q);
  const see=q=>p.waitForSelector(q+':visible');
  const pos=()=>p.locator('#yard').evaluate(el=>el.dataset.position.split(',').map(Number));
  const mall='#mall[open][data-ready="3d"]';
  const enterMap=()=>press('#districts [data-tool=locations]');
  const exit=async id=>{
    await press(id==='mall'?'#mall [data-mall=exit]':'#park [data-pk=exit]');
    await see('#stage #yard[data-target="'+id+'Gate"][data-motion=idle][data-bike=parked]');
    assert.equal(await p.getAttribute('body','data-area'),'market');
    const [x,z]=await pos();
    assert.ok(z < -16.8&&z > -18.2&&(id==='mall'?x<10:x>12),'back outside the door');
  };
  async function tapModel(id){
    const {x,y}=await p.evaluate(id=>{
      const point=testScene.project(id),r=document.querySelector('#yard').getBoundingClientRect();
      return {x:r.left+point.x*r.width,y:r.top+point.y*r.height};
    },id);
    if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
    await see('#yard[data-target="'+id+'"][data-motion=walking]');
  }
  async function signs(){
    const signs=p.locator('[data-landmark]:visible');
    await see('[data-landmark=parkGate]');
    assert.equal(await signs.count(),2);
    const a=await signs.nth(0).boundingBox(),b=await signs.nth(1).boundingBox();
    assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'two distinct tappable signs');
  }
  p.setDefaultTimeout(24000);
  try{
    await p.goto(url,{timeout:60000});await press('[data-tool=start]');
    await see('#yard[data-character=blender][data-bike=parked]');
    await press('[data-pace=run]');await press('[data-tool=resetView]');
    await signs();await shot('panorama');
    await tapModel('mallGate');
    assert.ok((await pos())[1]>-10,'walk from the house without teleporting');
    await see(mall);await exit('mall');await shot('mall-door');
    await p.keyboard.down('ArrowDown');
    await p.waitForFunction(()=>Number(document.getElementById('yard').dataset.position.split(',')[1])>-15.6);
    await p.keyboard.up('ArrowDown');await p.keyboard.down('ArrowUp');
    try{await see(mall);}finally{await p.keyboard.up('ArrowUp');}
    await exit('mall');
    await press('#routes [data-tool=showNorth]');await see('#yard[data-view=north]');
    await signs();await shot('street');
    await tapModel('parkGate');await see('#park[open]');await exit('park');await shot('park-door');
    await press('#town-ride');await see('#yard[data-bike=riding]');
    await p.keyboard.down('ArrowUp');
    try{await see('#park[open]');}finally{await p.keyboard.up('ArrowUp');}
    await exit('park');
    await press('button[data-area=home]');await press('[data-level="2"]');
    await enterMap();await shot('atlas');await press('#book [data-tool=walk-mallGate]');
    await see(mall);await exit('mall');await see('#yard[data-floor="1"]');
    await press('[data-tool=view]');
    assert.equal(await p.locator('#routes [data-tool=showNorth]').count(),0);
    await enterMap();
    await press('#book [data-tool=walk-parkGate]');
    await see('#fair-game[data-phase=menu]');await press('#fair-close');
    await enterMap();await press('#book [data-tool=walk-mallGate]');
    await see('#mall[data-ready=picture]');await press('#mall [data-mall=exit]');
    await press('[data-tool=view]');await press('#routes [data-tool=showNorth]');
    await press('[data-landmark=parkGate]');await see('#park[open]');await exit('park');
    assert.deepEqual(errors,[]);
    console.log('北街全景、建筑入口、步行、骑车、上下楼导航、画册入口通过',touch?'手机':'桌面');
  }catch(error){
    console.error(errors,await p.locator('#yard').evaluate(el=>({...el.dataset})).catch(()=>null));
    await shot('failure');throw error;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
