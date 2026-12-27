// Exercise the same trip on the downloadable school build or TOWN_URL.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--enable-gpu','--ignore-gpu-blocklist']});
  try{
    const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:790},
      hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
    p.setDefaultTimeout(16000);
    const errors=[];
    p.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
    const press=s=>touch?p.tap(s):p.click(s);
    const mall=cmd=>press('#mall [data-mall="'+cmd+'"]');
    const boutique=cmd=>press('#boutique[open] [data-shop="'+cmd+'"]');
    const open=()=>press('#districts [data-tool=mall]');
    const position=()=>p.getAttribute('#mall','data-position');
    const shot=async label=>{
      if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
        'mall-'+(touch?'mobile-':'')+label+'.png')});
    };
    await p.goto(url,{timeout:60000});await press('[data-tool=start]');
    await p.waitForSelector('#yard[data-character=blender]');
    await open();await p.waitForSelector('#mall[data-ready="3d"][data-position]');
    const start=await position();
    await shot('entrance');
    if(touch){
      const b=await p.locator('#mall .ml-stick').boundingBox();
      const client=await p.context().newCDPSession(p);
      const move=(type,ratio)=>client.send('Input.dispatchTouchEvent',{type,
        touchPoints:ratio?[{x:b.x+b.width*ratio,y:b.y+b.height*.5}]:[]});
      await move('touchStart',.5);await move('touchMove',.9);
      await p.waitForFunction(s=>document.querySelector('#mall').dataset.position!==s,start);
      await move('touchEnd');
    }else{
      await p.keyboard.down('ArrowRight');
      await p.waitForFunction(s=>document.querySelector('#mall').dataset.position!==s,start);
      await p.keyboard.up('ArrowRight');
    }
    assert.ok(parseFloat(await position())>parseFloat(start));
    await mall('enter');await press('[data-mall-lift="3"]');
    await p.waitForSelector('#mall[data-floor="3"]');
    await press('[data-mall-floor="2"]');await p.waitForSelector('#mall[data-floor="2"]');
    await press('[data-mall-store="bags"]');
    await p.waitForSelector('#boutique[open] [data-product=bamboo]');
    const atDoor=await position();await p.waitForTimeout(180);
    assert.equal(await position(),atDoor);
    await shot('shop');
    await boutique('close');
    await mall('guide');await shot('guide');
    assert.equal(await p.locator('#mall [data-mall-shop]').count(),12);
    await press('#mall [data-mall-shop=toys]');
    await p.waitForSelector('#boutique[open] [data-product=bear]');
    await boutique('close');await p.waitForSelector('#mall[data-floor="3"]');
    await p.waitForFunction(()=>parseFloat(document.querySelector('#mall').dataset.position)<-13);
    await shot('toys');
    await mall('enter');await p.waitForSelector('#boutique[open] [data-product=bear]');await boutique('close');
    await mall('work');await p.waitForSelector('#boutique[open] .job-list');await boutique('close');
    await mall('home');await p.waitForSelector('#boutique[open] .room-places');await boutique('close');
    await mall('exit');await p.waitForSelector('#mall',{state:'detached'});
    await open();await p.waitForSelector('#mall[data-ready="3d"]');
    // Force only the mall canvas to lose its context and verify the map stays usable.
    await p.evaluate(()=>document.querySelector('#mall canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await p.waitForSelector('#mall[data-ready="picture"]');await shot('map');
    await press('#mall [data-mall-shop=mart]');
    await p.waitForSelector('#boutique[open] [data-product=granny]');
    await boutique('close');await mall('exit');
    assert.deepEqual(errors,[]);console.log('云朵百货通过行走、进店、导览、楼层、任务、布置与无 WebGL 测试',touch?'手机':'桌面');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
