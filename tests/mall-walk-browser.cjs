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
    const inside=async id=>{
      await p.waitForFunction(id=>{
        const {store,position}=document.querySelector('#mall').dataset;
        return store===id&&Math.abs(+position.split(',')[1])>=9.95;
      },id);
      assert.equal(await p.locator('#boutique[open]').count(),0,'entering a shop must leave walking enabled');
    };
    const point=async (x,y)=>{
      const {width,height}=p.viewportSize();
      if(touch)await p.touchscreen.tap(x*width,y*height);
      else await p.mouse.click(x*width,y*height);
    };
    await press('[data-mall-store="bags"]');await inside('bags');
    await shot('shop');
    await press('[data-mall-item=bamboo]');
    await p.waitForSelector('#boutique[open] [data-product=bamboo]');
    assert.equal(await p.locator('#boutique [data-product]').count(),1);
    const atCounter=await position();await p.waitForTimeout(180);
    assert.equal(await position(),atCounter);
    await boutique('close');
    await mall('guide');await shot('guide');
    assert.equal(await p.locator('#mall [data-mall-shop]').count(),12);
    await press('#mall [data-mall-shop=toys]');await inside('toys');
    await p.waitForSelector('#mall[data-floor="3"]');
    assert.equal(await p.locator('#mall [data-mall-item]').count(),5);
    await shot('toys');
    // Tap the actual lavender bunny at the rear of the shop.
    await point(.5,touch ? .40 : .36);
    await p.waitForSelector('#boutique[open] [data-product=lilac]');
    assert.ok(+((await position()).split(',')[1])<-12);
    await boutique('close');
    await mall('enter');await p.waitForSelector('#boutique[open] [data-product=lilac]');await boutique('close');
    await mall('out');
    await p.waitForFunction(()=>!document.querySelector('#mall').dataset.store);
    // Tapping a storefront in the world walks through the door, never into a menu.
    await press('[data-mall-floor="1"]');
    await p.waitForFunction(()=>document.querySelector('#mall').dataset.position.startsWith('0.00,'));
    await point(.5,touch ? .30 : .185);await inside('mart');
    const initial=await position();
    await p.keyboard.down('KeyW');
    await p.waitForFunction(z=>+document.querySelector('#mall').dataset.position.split(',')[1]<z-1.2,+initial.split(',')[1]);
    await p.keyboard.up('KeyW');
    assert.equal(await p.locator('#boutique[open]').count(),0);
    await p.keyboard.down('KeyS');
    await p.waitForFunction(()=>+document.querySelector('#mall').dataset.position.split(',')[1]>-4);
    await p.keyboard.up('KeyS');
    assert.equal(await p.getAttribute('#mall','data-store'),null);
    // Rotate by about a quarter-turn. Forward should now cross the hall along X.
    const {width,height}=p.viewportSize(),x=width*.45,y=height*.63,drag=Math.min(width,900)*.42;
    if(touch){
      const client=await p.context().newCDPSession(p);
      const swipe=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
      await swipe('touchStart',x+drag);await swipe('touchMove',x);await swipe('touchEnd');
    }else{
      await p.mouse.move(x+drag,y);await p.mouse.down();await p.mouse.move(x,y,{steps:4});await p.mouse.up();
    }
    const beforeTurn=parseFloat(await position());
    await p.keyboard.down('KeyW');
    await p.waitForFunction(x=>parseFloat(document.querySelector('#mall').dataset.position)<x-.65,beforeTurn);
    await p.keyboard.up('KeyW');
    await mall('work');await p.waitForSelector('#boutique[open] .job-list');await boutique('close');
    await mall('home');await p.waitForSelector('#boutique[open][data-page=furnish]');await boutique('close');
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
