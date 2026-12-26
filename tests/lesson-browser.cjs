const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1';
const rooms=[['school','chinese','chinese'],['school','math','math'],['natureRoom','nature','science'],
  ['artRoom','art','sketch'],['musicRoom','music','exercise'],['library','library','book']];

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  try{
    const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1100,height:800},hasTouch:touch});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const tap=sel=>touch?p.locator(sel).first().tap():p.locator(sel).first().click();
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('xiaoman.courtyard.2d.v1')).life.notebook.subjects);
    const panel=room=>p.waitForSelector('#interact[data-object="'+room+'"]:visible');
    await p.goto(url);await tap('[data-tool=start]');
    await p.waitForSelector('#yard[data-character=blender]');
    await tap('[data-area=school]');await panel('school');
    if(touch){
      const c=await p.context().newCDPSession(p);
      const point=(type,x,y)=>c.send('Input.dispatchTouchEvent',{
        type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(x),y:Math.round(y)}]
      });
      async function drag(x,y,tx,ty){
        await point('touchStart',x,y);
        for(let j=1;j<=8;j++)await point('touchMove',x+(tx-x)*j/8,y+(ty-y)*j/8);
        await point('touchEnd');
      }
      await tap('[data-lesson=chinese]');
      const r=await p.locator('#lesson .ls-view').boundingBox();
      const bag=[r.x+r.width*.354,r.y+r.height*.525],desk=[r.x+r.width*.54,r.y+r.height*.56];
      await drag(...bag,...desk);
      await p.waitForSelector('#lesson-paper:visible');
      const a=await p.locator('#lesson-paper').boundingBox();
      await drag(a.x+a.width*.45,a.y+a.height*.53,a.x+a.width*.5,a.y+a.height*.86);
      await tap('[data-lesson-tool=eraser]');
      await drag(a.x+a.width*.38,a.y+a.height*.67,a.x+a.width*.59,a.y+a.height*.67);
      assert.deepEqual((await saved()).chinese.strokes.map(line=>line[1]),[0,6]);
      const arrow=await p.locator('[data-lesson-next]').boundingBox();
      await drag(arrow.x+18,arrow.y+18,arrow.x-126,arrow.y+18);
      assert.equal((await saved()).chinese.page,1);
      await drag(...desk,...bag);
      await p.waitForSelector('#lesson-paper',{state:'hidden'});
      await tap('[data-lesson-exit]');
      await tap('[data-tidy=pencil]');await tap('[data-tidy=eraser]');
      await p.waitForSelector('#stage #yard');
      console.log('Touch drag from bag, write, erase, put away and exit OK.');
    }else{
      for(const [room,subject,book] of rooms){
        if(room!=='school'){await tap('[data-visit='+room+']');await panel(room);}
        await tap('[data-lesson='+subject+']');
        const item='[data-lesson-item='+book+']';
        await tap(item);
        for(let i=0;i<3;i++){
          await tap('[data-lesson-color="2"]');
          await p.locator('#lesson-paper').focus();
          await p.keyboard.press('Space');await p.keyboard.press('ArrowRight');await p.keyboard.press('Space');
          if(subject==='music'){
            for(const note of [0,1,3,4])await tap('[data-note="'+note+'"]');
          }else await tap('[data-answer="0"]');
          if(i<2)await tap('[data-lesson-next]');
        }
        if(subject==='chinese'){
          await tap('[data-class-view]');
          await tap('[data-lesson-item=sketch]');
          await p.locator('#lesson-paper').focus();
          await p.keyboard.press('Space');await p.keyboard.press('ArrowDown');await p.keyboard.press('Space');
          const sheet=await saved();
          assert.equal(sheet.sketch.strokes.length,1);
          assert.equal(sheet.chinese.strokes.length,3);
          await tap('[data-surface]');
          assert.match(await p.locator('.ls-pages b').textContent(),/日/);
          await tap('[data-lesson-item=sketch]');
          await tap('[data-class-view]');
        }
        const work=(await saved())[subject];
        assert.equal(work.page,2);
        assert.ok(work.stars>0);
        for(let i=0;i<3;i++)assert.ok(work.strokes.some(([page,color])=>page===i&&color===2));
        await tap(item);
        assert.equal(await p.locator('#lesson-paper').isVisible(),false);
        await tap('[data-lesson-exit]');
        await tap('[data-tidy=pens]');
        await p.waitForSelector('#stage #yard');
      }
      console.log('All six classes, keyboard writing, page changes and classroom exits OK.');
    }
    const before=await saved();
    await p.reload();await p.waitForSelector('#yard[data-character=blender]');
    assert.deepEqual(await saved(),before);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
