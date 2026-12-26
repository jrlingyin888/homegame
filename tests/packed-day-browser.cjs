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
  async function motion(action,frame=.52){
   if(flat){assert.equal(await p.locator('#routine[open]').count(),0);return;}
   const screen=p.locator('#routine[open] #yard[data-routine="'+action+'"]');
   await screen.waitFor({timeout:4500});
   const b=await screen.boundingBox();
   if(touch){
     await finger('touchStart',b.x+b.width*.25,b.y+b.height*.6);
     await finger('touchMove',b.x+b.width*frame,b.y+b.height*.54);
   }else{
     await p.mouse.move(b.x+b.width*.25,b.y+b.height*.60);
     await p.mouse.down();await p.mouse.move(b.x+b.width*frame,b.y+b.height*.54,{steps:2});
   }
   await p.waitForTimeout(130);
   assert.ok(Math.abs(Number(await screen.getAttribute('data-phase'))-frame)<.05,action);
   if(shots)await p.screenshot({path:path.join(shots,'routine-'+action+'.jpg'),quality:88});
   if(touch)await finger('touchEnd');else await p.mouse.up();
   await p.waitForSelector('#routine[open]',{state:'hidden'});
   assert.equal(await p.locator('#stage #yard[data-character=blender]').count(),1);
  }
  await p.goto(url,{timeout:60000});await click('[data-tool=start]');
  if(!flat){await p.waitForSelector('#yard[data-character=blender]');await click('[data-pace=run]')}
  await visit('kitchen');await click('[data-tool=boilWater]');
  for(const id of ['fillKettle','boil','fillFlask']){await step(id);await motion(id)}
  await close();await visit('kitchen');await click('[data-world-action="meal:plainRice"]');
  await pick('cook:plainRice');
  for(const name of ['washFood','stir','serveFood']){await pick('take');await pick('use');await motion(name)}
  await click('[data-world-action="walk:table"]');await panel('table');
  await lunch('packMeal:plainRice');await motion('packMeal');
  const packed=await read();
  assert.deepEqual(packed.lunchBox,['plainRice']);assert.equal(packed.portions.plainRice,1);
  assert.equal(packed.flask,4);
  if(shots)await p.screenshot({path:path.join(shots,'bento-'+(flat?'flat':'desk')+'.jpg')});
  // Visiting school alone must not send the contents of the kitchen along.
  await click('[data-area=school]');await panel('school');
  assert.equal(await p.locator('[data-lunch-action^="eatBox:"]').count(),0);
  await click('[data-need=water]');
  assert.equal(await p.locator('[data-water-step=pour]').count(),0);
  await click('#book [data-tool=goPack]');await panel('table');
  assert.equal((await read()).flask,4);
  await lunch('schoolBag:both');
  await p.reload();
  assert.ok((await read()).packedWater&&(await read()).packedLunch);
  await click('[data-area=school]');await panel('school');
  await lunch('eatBox:plainRice');await motion('eatBox',.63);
  await click('[data-need=water]');await step('pour');await motion('pour');
  await step('drink');await motion('drink',.6);await close();
  const done=await read();
  assert.equal(done.eaten,1);assert.equal(done.glasses,1);assert.equal(done.flask,3);
  assert.deepEqual(done.lunchBox,[]);assert.ok(!done.packedLunch&&done.packedWater);
  assert.equal(done.portions.plainRice,1);
  assert.equal(await p.locator('body').getAttribute('data-area'),'school');
  assert.deepEqual(errors,[]);
  console.log('Packed food and water, saved, ate and drank at school without double consumption.',flat?'touch picture':touch?'touch WebGL':'WebGL');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
