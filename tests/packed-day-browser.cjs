// Start with empty vessels, cook a meal, carry the actual servings and finish them on campus.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const touch=!!Number(process.env.TOUCH_TOWN)||process.env.TOUCH_TOWN==='3d';
const flat=process.env.TOUCH_TOWN==='1',shots=process.env.SCREENSHOT_DIR;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
   args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 try{
  const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1100,height:800},isMobile:touch,hasTouch:touch,offline:!process.env.TOWN_URL});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(flat)await p.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(id,...args){return id.includes('webgl')?null:get.call(this,id,...args)};
  });
  p.setDefaultTimeout(20000);
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('xiaoman.courtyard.2d.v1')).life);
  const cdp=await p.context().newCDPSession(p);
  const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const click=sel=>touch?p.locator(sel).first().tap():p.locator(sel).first().click();
  const panel=id=>p.waitForSelector('#interact[data-object="'+id+'"]:visible');
  const visit=async id=>{await click('[data-visit="'+id+'"]');await panel(id)};
  const step=id=>click('[data-water-step="'+id+'"]');
  const lunch=id=>click('[data-lunch-action="'+id+'"]');
  const pick=id=>click('[data-v-action="'+id+'"]');
  const close=()=>click('#book [data-tool=close]');
  const routine=p.locator('#routine[open]');
  const grab=id=>routine.locator('[data-grab="'+id+'"]').first();
  const shot=async label=>{if(shots)await p.screenshot({path:path.join(shots,'routine-'+label+'.jpg'),quality:90})};
  const center=async el=>{
   await el.waitFor({timeout:6000});
   const r=await el.boundingBox();
   return [r.x+r.width/2,r.y+r.height/2];
  };
  const down=async (x,y)=>{if(touch)await finger('touchStart',x,y);else {await p.mouse.move(x,y);await p.mouse.down()}};
  const drag=(x,y)=>touch?finger('touchMove',x,y):p.mouse.move(x,y);
  const up=()=>touch?finger('touchEnd'):p.mouse.up();
  const waitClose=async()=>{
    await routine.waitFor({state:'hidden',timeout:7500});
    assert.equal(await p.locator('#stage #yard[data-character=blender]').count(),1);
  };
  async function motion(action,desk=false){
   if(flat){assert.equal(await routine.count(),0);return}
   const handle=grab(action);
   await handle.waitFor();await shot(action+'-ready');
   const [x,y]=await center(handle);
   const before=await read();
   await down(x,y);
   if(['washFood','stir','fry'].includes(action)){
     const r=Math.min(p.viewportSize().width,p.viewportSize().height)*.066;
     for(let i=0;i<35;i++){
       await drag(x+r*Math.sin(i*.34),y+r*.83*Math.cos(i*.34));
       if(i===7)await shot(action);
       if((await handle.count())===0)break;
     }
   }else if(action!=='boil'){
     const [a,b]=await center(p.locator('#routine .landing'));
     if(action==='pour'||action==='fillFlask'){
       await drag(x,b);await p.waitForTimeout(270);
       assert.equal(await p.locator('#yard').getAttribute('data-flow'),'0.000');
       assert.equal((await read()).flask,before.flask);
     }
     for(let i=1;i<=9;i++)await drag(x+(a-x)*i/9,y+(b-y)*i/9);
   }
   if(!['washFood','stir','fry'].includes(action)){
     await p.waitForTimeout(action==='boil'?830:160);
     await shot(action);
   }
   if(action==='pour'||action==='fillFlask'){
     assert.ok(Number(await p.locator('#yard').getAttribute('data-flow'))>.01,action);
     assert.equal((await read()).flask,before.flask);
   }
   if(desk||action==='fry')await handle.waitFor({state:'hidden',timeout:5500});
   else await waitClose();
   await up();
  }
  p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,240))});
  try{
  await p.clock.setFixedTime(new Date(2026,5,8,9,0));
  await p.goto(url,{timeout:60000});await click('[data-tool=start]');
  if(!flat){await p.waitForSelector('#yard[data-character=blender]');await click('[data-pace=run]')}
  const tomato=!!process.env.STIR_FRY&&!flat;
  const meal=tomato?'tomatoEgg':'plainRice';
  if(tomato){
    await click('[data-area=fields]');await visit('bed8');
    for(let i=0;i<3;i++)await pick('pick:'+i);
    await click('[data-world-close]');await visit('coop');
    await click('[data-world-action=collect]');
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem('xiaoman.courtyard.2d.v1')).bag.egg===1);
    await click('[data-area=home]');
  }
  await visit('kitchen');await click('[data-tool=boilWater]');
  if(!flat){
    await step('fillKettle');
    await grab('fillKettle').waitFor();
    await down(45,190);await drag(220,190);await up();
    await p.waitForTimeout(1700);
    assert.equal((await read()).kettle,0);
    await click('#routine .leave');await waitClose();
  }
  for(const id of ['fillKettle','boil','fillFlask']){await step(id);await motion(id)}
  await close();await visit('kitchen');
  if(!tomato)await click('[data-world-action="meal:plainRice"]');
  await pick('cook:'+meal);
  for(const name of ['washFood','stir','serveFood']){
    if(name==='serveFood'){
      await p.waitForSelector('[data-hot-count]');
      assert.equal((await read()).portions[meal],0);
      await shot('simmer');
      await p.clock.setFixedTime(new Date(2026,5,8,9,0,tomato?15:25));
    }
    await pick('take');await pick('use');
    if(tomato&&name==='serveFood'){
      await motion('fry');
      assert.equal((await read()).portions[meal],0);
    }
    await motion(name);
  }
  await click('[data-world-action="walk:table"]');await panel('table');
  await lunch('packMeal:'+meal);await motion('packMeal');
  const packed=await read();
  assert.deepEqual(packed.lunchBox,[meal]);assert.equal(packed.portions[meal],1);
  assert.equal(packed.flask,4);
  if(shots)await p.screenshot({path:path.join(shots,'bento-'+(flat?'flat':'desk')+'.jpg')});
  // Visiting school alone must not send the contents of the kitchen along.
  await click('[data-area=school]');await panel('school');
  assert.equal(await p.locator('[data-lunch-action^="eatBox:"]').count(),0);
  await click('[data-need=water]');
  assert.equal(await p.locator('[data-water-step=pour]:visible').count(),0);
  if(flat)await click('#book [data-tool=goPack]');
  else{
    await routine.waitFor();await shot('empty');
    assert.equal(await routine.locator('[data-grab]').count(),0);
    await click('#routine .leave');await click('[data-area=home]');await visit('table');
  }
  await panel('table');
  assert.equal((await read()).flask,4);
  await lunch('schoolBag:both');
  await p.reload();
  assert.ok((await read()).packedWater&&(await read()).packedLunch);
  await click('[data-area=school]');await panel('school');
  if(flat){
    await lunch('eatBox:plainRice');await click('[data-need=water]');
    await step('pour');await step('drink');await close();
  }else{
    await click('[data-tool=desk]');
    for(const action of ['setLunch','setWater'])await motion(action,true);
    if((await read()).clean<=60)await click('#routine .wash');
    for(const action of ['eatBox','pour','drink'])await motion(action,true);
    await p.waitForTimeout(610);await shot('desk-end');
    await click('#routine .leave');await waitClose();
  }
  const done=await read();
  assert.equal(done.eaten,1);assert.equal(done.glasses,1);assert.equal(done.flask,3);
  assert.deepEqual(done.lunchBox,[]);assert.ok(!done.packedLunch&&done.packedWater);
  assert.equal(done.portions[meal],1);
  assert.equal(await p.locator('body').getAttribute('data-area'),'school');
  assert.deepEqual(errors,[]);
  console.log('Packed food and water, saved, ate and drank at school without double consumption.',flat?'touch picture':touch?'touch WebGL':'WebGL');
  }catch(error){
    await shot('failure');
    console.log(await p.locator('#yard').evaluate(c=>({...c.dataset})),errors);throw error;
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
