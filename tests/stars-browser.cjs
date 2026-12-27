// Run from Node with PLAYWRIGHT_MODULE and CHROME_BIN as in the release browser tests.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const {ids}=require('../school/stars.js');
const resources=file=>path.resolve(__dirname,'..',file);

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    assert.equal(new Set(ids).size,12);
    for(const touch of [false,true]){
      const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
        hasTouch:touch,isMobile:touch,offline:true});
      p.setDefaultTimeout(4500);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><body>');
      await p.addStyleTag({path:resources('game.css')});
      await p.addStyleTag({path:resources('school/stars.css')});
      await p.addScriptTag({path:resources('school/stars.js')});
      const shoot=async label=>{
        if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
          'stars-'+(touch?'mobile':'desktop')+'-'+label+'.png')});
      };
      const click=sel=>touch?p.locator(sel).tap():p.locator(sel).click();
      const ready=label=>p.waitForSelector('#st-record[aria-disabled=false]:text-is("'+label+'")');
      await p.evaluate(()=>{
        window.logged=[];window.closedCount=0;window.permitted=false;
        window.begin=day=>XiaomanStars.open({day,found:logged,onFind(id){
          if(!permitted)return false;logged.push(id);return true;
        },onClose(){closedCount++}});
        begin(1);
      });
      assert.deepEqual(errors,[]);
      await ready('对准');
      await shoot('initial');
      assert.equal(await p.locator('[data-star]').count(),12);
      assert.equal(await p.locator('#st-count').innerText(),'0 / 12');
      const center=await p.locator('#st-sky').boundingBox(),x=center.x+center.width/2,y=center.y+center.height/2;
      if(touch){
        const cdp=await p.context().newCDPSession(p);
        const finger=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
        await finger('touchStart',[[x-20,y],[x+20,y]]);
        await finger('touchMove',[[x-55,y],[x+55,y]]);
        await finger('touchEnd',[]);
      }else{
        await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-100,y+25);await p.mouse.up();
        await p.mouse.wheel(0,-400);
      }
      await p.waitForFunction(()=>parseFloat(document.querySelector('#st-power').value)>5);
      await click('[data-star=moon]');
      await ready('对准');
      const r=Math.min(center.width,center.height)/2-13;
      // Directly touching the Moon should focus it without pressing an assistance button.
      if(touch)await p.touchscreen.tap(x-r*.275,y+r*.14);
      else await p.mouse.click(x-r*.275,y+r*.14);
      await ready('记入手记');
      assert.deepEqual(await p.evaluate(()=>window.logged),[]);
      for(const id of touch?ids.slice(0,2):ids){
        await click('[data-star="'+id+'"]');
        await ready('对准');
        if(!touch&&id==='moon'){
          await p.mouse.move(x-r*.275,y+r*.14);await p.mouse.down();
          await p.mouse.move(x,y,{steps:4});await p.mouse.up();
        }else await click('#st-aim');
        await ready('放大观察');
        await click('#st-record');
        await ready('记入手记');
        await shoot(id);
        if(id==='orion'){
          await p.mouse.click(x-r*.02,y);
          await p.waitForSelector('#st-inspect:has-text("数字越小越亮")');
          await click('#st-lines');
          assert.equal(await p.locator('#st-lines').getAttribute('aria-pressed'),'false');
          await click('#st-lines');
        }
        if(id==='moon'){
          await click('#st-record');
          await p.waitForSelector('#st-status:has-text("没能保存")');
          assert.equal(await p.locator('#st-count').innerText(),'0 / 12');
          await p.evaluate(()=>window.permitted=true);
        }
        await click('#st-record');
        await p.waitForSelector('[data-star="'+id+'"].st-logged');
        await ready('看下一处');
      }
      const expected=touch?ids.slice(0,2):ids;
      assert.deepEqual(await p.evaluate(()=>window.logged),expected);
      if(touch){
        await p.setViewportSize({width:844,height:390});await shoot('landscape');
        await click('#st-back');
      }else await p.keyboard.press('Escape');
      await p.waitForFunction(()=>closedCount===1);
      await p.evaluate(()=>begin(6));
      assert.equal(await p.locator('.st-logged').count(),expected.length);
      await click('#st-back');await p.waitForFunction(()=>closedCount===2);
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('Telescope '+(touch?'touch':'desktop')+' passed');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
